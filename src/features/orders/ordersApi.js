import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getDb, updateDb } from '@/demo/db';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { actor, ApiError, paginate, wait } from '@/demo/http';
import { sessionStore } from '@/features/auth/session';
import { summarize } from '@/features/customers/customersApi';
import { COD_CALL_ABOVE } from '@/features/dashboard/dashboardApi';
import { canCancel, nextStatus, ORDER_STATUS, ORDER_TABS } from './orderStatus';

/**
 * Orders. Mirrors the backend:
 *   GET   /admin/orders?status=&q=&payment=&days=&page=
 *   GET   /admin/orders/:id
 *   POST  /admin/orders/:id/status     { to, courier?, trackingId? }
 *   POST  /admin/orders/status         { ids, to }      (several at once)
 *   POST  /admin/orders/:id/cancel     { reason, restock }
 *   POST  /admin/orders/:id/notes      { text }
 *
 * With the backend, "shipped" is booked through Shiprocket (courier and
 * tracking come back from it) and later steps arrive by webhook.
 */
const DAY = 86_400_000;

const imageFor = (db) => {
  const byId = new Map(db.products.map((p) => [p.id, p]));
  return (productId) => byId.get(productId)?.images[0]?.url ?? null;
};

const matchesSearch = (order, needle) => {
  if (!needle) return true;
  const digits = needle.replace(/\D/g, '');
  return (
    order.number.toLowerCase().includes(needle) ||
    order.customer.name.toLowerCase().includes(needle) ||
    order.coupon?.toLowerCase() === needle ||
    (digits.length >= 4 && order.customer.phone.includes(digits))
  );
};

export async function listOrders({
  status = 'placed',
  q = '',
  payment = '',
  days = '',
  page = 1,
} = {}) {
  await wait();
  const db = getDb();
  const image = imageFor(db);
  const now = Date.now();
  const needle = q.trim().toLowerCase();

  const base = db.orders.filter(
    (o) =>
      matchesSearch(o, needle) &&
      (!payment || (payment === 'cod' ? o.paymentMethod === 'cod' : o.paymentMethod !== 'cod')) &&
      (!days || o.placedAt >= now - Number(days) * DAY),
  );

  const counts = Object.fromEntries(
    ORDER_TABS.map((tab) => [
      tab.id || 'all',
      tab.statuses ? base.filter((o) => tab.statuses.includes(o.status)).length : base.length,
    ]),
  );

  const tab = ORDER_TABS.find((t) => t.id === status) ?? ORDER_TABS.at(-1);
  // Work queues show the oldest first (it has waited longest); the rest, newest first.
  const oldestFirst = ['placed', 'confirmed', 'packed'].includes(tab.id);
  const { items: rows, pagination } = paginate(
    base
      .filter((o) => !tab.statuses || tab.statuses.includes(o.status))
      .sort((a, b) => (oldestFirst ? a.placedAt - b.placedAt : b.placedAt - a.placedAt)),
    page,
  );
  const items = rows.map((o) => ({
    id: o.id,
    number: o.number,
    placedAt: o.placedAt,
    waitingSince: o.history.at(-1).at,
    customer: o.customer.name,
    phone: o.customer.phone,
    city: o.address.city,
    items: o.items.map((i) => ({ ...i, image: image(i.productId) })),
    units: o.items.reduce((sum, i) => sum + i.quantity, 0),
    total: o.total,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    status: o.status,
    bigCod: o.paymentMethod === 'cod' && o.total >= COD_CALL_ABOVE,
    returnStatus: o.returnRequest?.status ?? null,
  }));

  return { items, counts, pagination, now };
}

export async function getOrder(id) {
  await wait(150);
  const db = getDb();
  const order = db.orders.find((o) => o.id === id);
  if (!order) throw new ApiError(404, 'This order doesn’t exist.');
  const image = imageFor(db);
  const customer = db.customers.find((c) => c.id === order.customerId);
  const stats = summarize(db.orders.filter((o) => o.customerId === order.customerId));
  return {
    ...order,
    items: order.items.map((i) => ({ ...i, image: image(i.productId) })),
    customerStats: {
      orders: stats.orders,
      returns: stats.returns,
      // Sales figures only for people who may see them.
      ...(can(sessionStore.get().user, P.REPORTS) && { spent: stats.spent }),
      codOff: customer?.codOff ?? null,
    },
  };
}

function moveOrder(order, to, extra = {}) {
  if (nextStatus(order.status) !== to) {
    throw new ApiError(
      409,
      `This order is “${ORDER_STATUS[order.status].label}”, so it can’t be marked “${ORDER_STATUS[to].label}”. Someone may have just updated it; refresh to see.`,
    );
  }
  const at = Date.now();
  const updated = {
    ...order,
    status: to,
    history: [...order.history, { status: to, at, by: actor() }],
  };
  if (to === 'shipped') updated.courier = { name: extra.courier, trackingId: extra.trackingId };
  if (to === 'delivered' && order.paymentMethod === 'cod') updated.paymentStatus = 'paid';
  return updated;
}

export async function advanceOrder(id, { to, courier, trackingId }) {
  await wait(350);
  if (to === 'shipped' && (!courier || !trackingId?.trim())) {
    throw new ApiError(422, 'Choose the courier and enter the tracking number.', 'trackingId');
  }
  let result;
  updateDb((db) => ({
    ...db,
    orders: db.orders.map((o) => {
      if (o.id !== id) return o;
      result = moveOrder(o, to, { courier, trackingId: trackingId?.trim() });
      return result;
    }),
  }));
  if (!result) throw new ApiError(404, 'This order doesn’t exist.');
  return result;
}

/** Moves several orders one step at once; skips any that already moved. */
export async function advanceOrders(ids, to) {
  await wait(450);
  const wanted = new Set(ids);
  let done = 0;
  updateDb((db) => ({
    ...db,
    orders: db.orders.map((o) => {
      if (!wanted.has(o.id) || nextStatus(o.status) !== to) return o;
      done += 1;
      return moveOrder(o, to);
    }),
  }));
  return { done, skipped: ids.length - done };
}

export async function cancelOrder(id, { reason, note = '', restock = true }) {
  await wait(400);
  const db = getDb();
  const order = db.orders.find((o) => o.id === id);
  if (!order) throw new ApiError(404, 'This order doesn’t exist.');
  if (!canCancel(order.status)) {
    throw new ApiError(409, 'This order is already with the courier, so it can’t be cancelled.');
  }
  const at = Date.now();
  const cancelled = {
    ...order,
    status: 'cancelled',
    history: [...order.history, { status: 'cancelled', at, by: actor() }],
    cancel: { by: 'store', reason, note: note.trim(), restocked: restock },
    // Online payments go back automatically through Razorpay.
    paymentStatus: order.paymentMethod === 'cod' ? 'not_charged' : 'refunded',
  };

  // Put the pieces back on the shelf.
  const back = new Map();
  if (restock) {
    for (const item of order.items) {
      back.set(`${item.productId}|${item.size}`, item.quantity);
    }
  }
  updateDb((current) => ({
    ...current,
    orders: current.orders.map((o) => (o.id === id ? cancelled : o)),
    products: restock
      ? current.products.map((p) => ({
          ...p,
          sizes: p.sizes.map((s) => {
            const add = back.get(`${p.id}|${s.size}`);
            return add ? { ...s, stock: s.stock + add } : s;
          }),
        }))
      : current.products,
  }));
  return cancelled;
}

export async function addOrderNote(id, text) {
  await wait(200);
  const note = { text: text.trim(), at: Date.now(), by: actor() };
  if (!note.text) throw new ApiError(422, 'Write something first.', 'text');
  updateDb((db) => ({
    ...db,
    orders: db.orders.map((o) => (o.id === id ? { ...o, notes: [...(o.notes ?? []), note] } : o)),
  }));
  return note;
}

/* ---------- React Query hooks ---------- */

export const orderKeys = {
  all: ['orders'],
  list: (filters) => ['orders', 'list', filters],
  detail: (id) => ['orders', 'detail', id],
};

export const useOrders = (filters) =>
  useQuery({
    queryKey: orderKeys.list(filters),
    queryFn: () => listOrders(filters),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

export const useOrder = (id) =>
  useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => getOrder(id),
    retry: (count, error) => error?.status !== 404 && count < 2,
  });

function useOrderMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['returns'] });
    },
  });
}

export const useAdvanceOrder = () => useOrderMutation(({ id, ...body }) => advanceOrder(id, body));
export const useAdvanceOrders = () => useOrderMutation(({ ids, to }) => advanceOrders(ids, to));
export const useCancelOrder = () => useOrderMutation(({ id, ...body }) => cancelOrder(id, body));
export const useAddOrderNote = () => useOrderMutation(({ id, text }) => addOrderNote(id, text));
