import { useCallback } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/services/api/apiClient';
import { COD_CALL_ABOVE } from '@/features/dashboard/dashboardApi';

/**
 * Orders, against the API:
 *   GET   /admin/orders?status=&q=&payment=&days=&page=
 *   GET   /admin/orders/:id
 *   POST  /admin/orders/:id/status     { to, courier?, trackingId? }
 *   POST  /admin/orders/status         { ids, to }      (several at once)
 *   POST  /admin/orders/:id/cancel     { reason, note, restock }
 *   POST  /admin/orders/:id/notes      { text }
 *
 * The server checks every step (who may do it, which step comes next, two
 * people clicking at once) and emails the shopper; the screens only ask.
 * What a customer has spent comes only for people who may see sales.
 */

const ms = (iso) => (iso ? Date.parse(iso) : null);

/** UPI or card when the gateway said so; otherwise just "online". */
const methodOf = (method, channel) =>
  method === 'cod' ? 'cod' : ['upi', 'card'].includes(channel) ? channel : 'online';

/** The filter on the Orders page says "prepaid"; the API says "online". */
const paymentFilter = (payment) =>
  payment === 'prepaid' ? 'online' : payment === 'cod' ? 'cod' : undefined;

const listRow = (o) => ({
  ...o,
  placedAt: ms(o.placedAt),
  waitingSince: ms(o.waitingSince),
  paymentMethod: methodOf(o.paymentMethod, o.paymentChannel),
  bigCod: o.paymentMethod === 'cod' && o.total >= COD_CALL_ABOVE,
});

export async function listOrders({
  status = 'placed',
  q = '',
  payment = '',
  days = '',
  page = 1,
} = {}) {
  const method = paymentFilter(payment);
  const { data } = await apiClient.get('/admin/orders', {
    params: {
      status,
      page,
      ...(q.trim() && { q: q.trim() }),
      ...(method && { payment: method }),
      ...(days && { days }),
    },
  });
  return { ...data, items: data.items.map(listRow), now: ms(data.now) };
}

/**
 * One order with times as milliseconds and the address as one line.
 * People stay as { kind, name, role }; useOrder writes them in the admin
 * language ("Neha (Owner)").
 */
function toOrder(o) {
  const a = o.address ?? {};
  return {
    ...o,
    placedAt: ms(o.placedAt),
    paidAt: ms(o.paidAt),
    deliveredAt: ms(o.deliveredAt),
    paymentMethod: methodOf(o.paymentMethod, o.paymentChannel),
    customer: { ...o.customer, phone: o.customer?.phone || a.phone },
    address: { ...a, line: [a.line1, a.line2, a.landmark].filter(Boolean).join(', ') },
    // TODO(O5): link to the customer once the Customers page reads the API.
    customerId: null,
    cancel: o.cancel && { ...o.cancel, at: ms(o.cancel.at) },
    history: o.history.map((h) => ({ ...h, at: ms(h.at) })),
    notes: (o.notes ?? []).map((n) => ({ ...n, at: ms(n.at) })),
  };
}

export async function getOrder(id) {
  const { data } = await apiClient.get(`/admin/orders/${id}`);
  return toOrder(data);
}

export async function advanceOrder(id, { to, courier, trackingId }) {
  const body = { to, ...(to === 'shipped' && { courier, trackingId: trackingId?.trim() }) };
  const { data } = await apiClient.post(`/admin/orders/${id}/status`, body);
  return toOrder(data);
}

/** Moves several orders one step at once; any that already moved are skipped. */
export async function advanceOrders(ids, to) {
  const { data } = await apiClient.post('/admin/orders/status', { ids, to });
  return data;
}

export async function cancelOrder(id, { reason, note = '', restock = true }) {
  const { data } = await apiClient.post(`/admin/orders/${id}/cancel`, {
    reason,
    note: note.trim(),
    restock,
  });
  return toOrder(data);
}

/** Razorpay refused the refund: the team sent it by UPI / bank; its transaction number. */
export async function refundedOutside(id, reference) {
  const { data } = await apiClient.post(`/admin/orders/${id}/refunded-outside`, { reference });
  return toOrder(data);
}

export async function addOrderNote(id, text) {
  const { data } = await apiClient.post(`/admin/orders/${id}/notes`, { text: text.trim() });
  return data;
}

/* ---------- Names of the people in an order ---------- */

/** "Neha (Owner)", "Customer" or "System", in the admin language. */
export function actorName(by, t) {
  if (!by || by.kind === 'system') return t('orders:actors.system');
  if (by.kind === 'customer') return t('orders:actors.customer');
  const role = by.role ? t(`common:roles.${by.role}.label`) : '';
  return role ? `${by.name} (${role})` : by.name;
}

const withNames = (order, t) => ({
  ...order,
  history: order.history.map((h) => ({ ...h, by: actorName(h.by, t) })),
  notes: order.notes.map((n) => ({ ...n, by: actorName(n.by, t) })),
  cancel: order.cancel && { ...order.cancel, who: actorName(order.cancel.who, t) },
});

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

export function useOrder(id) {
  const { t, i18n } = useTranslation();
  // Names are written at display time, so they follow a language switch.
  const { language } = i18n;
  const select = useCallback((order) => withNames(order, t, language), [t, language]);
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => getOrder(id),
    select,
    retry: (count, error) => error?.status !== 404 && count < 2,
  });
}

function useOrderMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
    },
  });
}

export const useAdvanceOrder = () => useOrderMutation(({ id, ...body }) => advanceOrder(id, body));
export const useAdvanceOrders = () => useOrderMutation(({ ids, to }) => advanceOrders(ids, to));
export const useCancelOrder = () => useOrderMutation(({ id, ...body }) => cancelOrder(id, body));
export const useRefundedOutside = () =>
  useOrderMutation(({ id, reference }) => refundedOutside(id, reference));
export const useAddOrderNote = () => useOrderMutation(({ id, text }) => addOrderNote(id, text));
