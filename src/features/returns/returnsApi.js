import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getDb, updateDb } from '@/demo/db';
import { loadSettings } from '@/features/settings/settingsApi';
import { actor, paginate, wait, fail } from '@/demo/http';
import { refundFor, REJECT_REASONS, RETURN_TABS } from './returnStatus';

/**
 * Returns and exchanges. Mirrors the backend:
 *   GET   /admin/returns?status=&q=
 *   GET   /admin/returns/:id
 *   POST  /admin/returns/:id/approve        (books the pickup with Shiprocket)
 *   POST  /admin/returns/:id/picked-up
 *   POST  /admin/returns/:id/complete       { restock, reference? | courier?, trackingId? }
 *   POST  /admin/returns/:id/reject         { reason, message }
 *
 * A return lives on its order (order.returnRequest); its id is the
 * return's own number, like "R2612114506".
 */
const DAY = 86_400_000;

/**
 * Returns are not online yet: shoppers ask on WhatsApp and the team handles
 * them by hand (the shop's RETURNS_ONLINE is false too). Until the returns
 * API exists the page shows that, never the demo returns.
 * TODO(returns): the real /admin/returns API, then turn this on.
 */
export const RETURNS_ONLINE = false;
const NONE = {
  items: [],
  counts: {},
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 1 },
};

function find(db, id) {
  const order = db.orders.find((o) => o.returnRequest?.id === id);
  if (!order) throw fail(404, 'RETURN_NOT_FOUND');
  return order;
}

const imageFor = (db, productId) =>
  db.products.find((p) => p.id === productId)?.images[0]?.url ?? null;

function summary(db, order) {
  const r = order.returnRequest;
  const item = r.items[0];
  return {
    id: r.id,
    status: r.status,
    createdAt: r.createdAt,
    waitingSince: r.history.at(-1).at,
    orderId: order.id,
    orderNumber: order.number,
    customer: order.customer.name,
    phone: order.customer.phone,
    item: { ...item, image: imageFor(db, item.productId) },
    action: item.action,
    refundAmount: r.refundAmount,
    paymentMethod: order.paymentMethod,
  };
}

export async function listReturns({ status = 'requested', q = '', page = 1 } = {}) {
  if (!RETURNS_ONLINE) return NONE;
  await wait();
  const db = getDb();
  const needle = q.trim().toLowerCase();
  const base = db.orders.filter(
    (o) =>
      o.returnRequest &&
      (!needle ||
        o.returnRequest.id.toLowerCase().includes(needle) ||
        o.number.toLowerCase().includes(needle) ||
        o.customer.name.toLowerCase().includes(needle)),
  );
  const counts = Object.fromEntries(
    RETURN_TABS.map((tab) => [
      tab.id || 'all',
      tab.id ? base.filter((o) => o.returnRequest.status === tab.id).length : base.length,
    ]),
  );
  const queue = ['requested', 'pickup_scheduled', 'picked_up'].includes(status);
  const sorted = base
    .filter((o) => !status || o.returnRequest.status === status)
    .sort((a, b) =>
      queue
        ? a.returnRequest.createdAt - b.returnRequest.createdAt
        : b.returnRequest.createdAt - a.returnRequest.createdAt,
    );
  const { items, pagination } = paginate(sorted, page);
  return { items: items.map((o) => summary(db, o)), counts, pagination };
}

export async function getReturn(id) {
  if (!RETURNS_ONLINE) throw fail(404, 'RETURN_NOT_FOUND');
  await wait(150);
  const db = getDb();
  const order = find(db, id);
  const r = order.returnRequest;
  const deliveredAt = order.history.find((h) => h.status === 'delivered')?.at ?? null;
  const product = db.products.find((p) => p.id === r.items[0].productId);
  const settings = await loadSettings();
  return {
    ...r,
    // The return window and store name, for the decision and the WhatsApp message.
    returnDays: settings.returns.returnDays,
    storeName: settings.store.name,
    items: r.items.map((i) => ({ ...i, image: imageFor(db, i.productId) })),
    order: {
      id: order.id,
      number: order.number,
      placedAt: order.placedAt,
      deliveredAt,
      daysAfterDelivery: deliveredAt ? Math.floor((r.createdAt - deliveredAt) / DAY) : null,
      paymentMethod: order.paymentMethod,
      total: order.total,
      coupon: order.coupon,
      customerId: order.customerId,
      customer: order.customer,
      address: order.address,
    },
    // Stock of the size they want instead, for exchanges.
    exchangeStock:
      r.items[0].exchangeSize && product
        ? (product.sizes.find((s) => s.size === r.items[0].exchangeSize)?.stock ?? 0)
        : null,
  };
}

/** Moves a return to its next status, if it's still where the screen thinks it is. */
function change(id, from, update) {
  let result;
  updateDb((db) => {
    const order = find(db, id);
    const r = order.returnRequest;
    if (r.status !== from) {
      throw fail(409, 'RETURN_ALREADY_UPDATED');
    }
    const next = update(r, db);
    result = next;
    let products = db.products;
    if (next.stockChanges) {
      products = db.products.map((p) => ({
        ...p,
        sizes: p.sizes.map((s) => {
          const delta = next.stockChanges.get(`${p.id}|${s.size}`);
          return delta ? { ...s, stock: Math.max(0, s.stock + delta) } : s;
        }),
      }));
      delete next.stockChanges;
    }
    return {
      ...db,
      products,
      orders: db.orders.map((o) => (o.id === order.id ? { ...o, returnRequest: next } : o)),
    };
  });
  return result;
}

const step = (r, status, extra = {}) => ({
  ...r,
  ...extra,
  status,
  history: [...r.history, { status, at: Date.now(), by: actor() }],
});

export async function approveReturn(id) {
  await wait(400);
  return change(id, 'requested', (r) => step(r, 'pickup_scheduled'));
}

export async function markPickedUp(id) {
  await wait(300);
  return change(id, 'pickup_scheduled', (r) => step(r, 'picked_up'));
}

/**
 * Item checked and fine: refund it, or send the new size.
 * restock: put the returned piece back on sale.
 */
export async function completeReturn(id, { restock = true, reference = '', courier, trackingId }) {
  await wait(450);
  return change(id, 'picked_up', (r) => {
    const item = r.items[0];
    const stockChanges = new Map();
    if (restock) stockChanges.set(`${item.productId}|${item.size}`, item.quantity);
    if (item.action === 'exchange') {
      if (!courier || !trackingId?.trim()) {
        throw fail(422, 'TRACKING_REQUIRED', { field: 'trackingId' });
      }
      stockChanges.set(`${item.productId}|${item.exchangeSize}`, -item.quantity);
      return {
        ...step(r, 'completed', {
          exchangeShipment: { courier, trackingId: trackingId.trim() },
        }),
        stockChanges,
      };
    }
    if (r.refundTo !== 'original' && !reference.trim()) {
      throw fail(422, 'UTR_REQUIRED', { field: 'reference' });
    }
    return {
      ...step(r, 'completed', {
        refund: {
          reference: reference.trim() || `rfnd_${Math.random().toString(36).slice(2, 16)}`,
          at: Date.now(),
        },
      }),
      stockChanges,
    };
  });
}

/** Exchange size sold out: give the money back instead. */
export async function switchToRefund(id) {
  await wait(250);
  let result;
  updateDb((db) => {
    const order = find(db, id);
    const r = order.returnRequest;
    if (r.items[0].action !== 'exchange') return db;
    result = {
      ...r,
      items: r.items.map((i) => ({ ...i, action: 'return', exchangeSize: null })),
      refundAmount: refundFor(order, r.items[0]),
      refundTo: order.paymentMethod === 'cod' ? 'ask' : 'original',
    };
    return {
      ...db,
      orders: db.orders.map((o) => (o.id === order.id ? { ...o, returnRequest: result } : o)),
    };
  });
  return result;
}

export async function rejectReturn(id, { reason, message = '' }) {
  await wait(350);
  const db = getDb();
  const from = find(db, id).returnRequest.status;
  if (!['requested', 'picked_up'].includes(from)) {
    throw fail(409, 'RETURN_CANT_REJECT');
  }
  if (!Object.hasOwn(REJECT_REASONS, reason))
    throw fail(422, 'REASON_REQUIRED', { field: 'reason' });
  return change(id, from, (r) =>
    step(r, 'rejected', { rejectReason: reason, rejectMessage: message.trim() }),
  );
}

/* ---------- React Query hooks ---------- */

export const returnKeys = {
  all: ['returns'],
  list: (filters) => ['returns', 'list', filters],
  detail: (id) => ['returns', 'detail', id],
};

export const useReturns = (filters) =>
  useQuery({
    queryKey: returnKeys.list(filters),
    queryFn: () => listReturns(filters),
    placeholderData: keepPreviousData,
  });

export const useReturn = (id) =>
  useQuery({
    queryKey: returnKeys.detail(id),
    queryFn: () => getReturn(id),
    retry: (count, error) => error?.status !== 404 && count < 2,
  });

function useReturnMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: returnKeys.all });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export const useApproveReturn = () => useReturnMutation((id) => approveReturn(id));
export const useMarkPickedUp = () => useReturnMutation((id) => markPickedUp(id));
export const useCompleteReturn = () =>
  useReturnMutation(({ id, ...body }) => completeReturn(id, body));
export const useSwitchToRefund = () => useReturnMutation((id) => switchToRefund(id));
export const useRejectReturn = () => useReturnMutation(({ id, ...body }) => rejectReturn(id, body));
