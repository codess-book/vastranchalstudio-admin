import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * Returns, on the admin API (people with the returns permission):
 *   GET   /admin/returns?status=&q=&page=
 *   GET   /admin/returns/:number
 *   POST  /admin/returns/:number/approve        the courier will collect it
 *   POST  /admin/returns/:number/picked-up      the piece is at the studio
 *   POST  /admin/returns/:number/complete       { restock, reference? }
 *   POST  /admin/returns/:number/reject         { reason, message }
 *
 * One return is one order line; its id is the return's own number
 * ("R2612174831"). Completing an online return sends the refund through
 * Razorpay by itself; a Cash on Delivery one is paid by the team to the
 * shopper's UPI ID, and its UPI reference is saved. Times arrive as ISO
 * text and are turned into ms, like the rest of the admin.
 */
const ms = (iso) => (iso ? Date.parse(iso) : null);

const toSummary = (r) => ({ ...r, createdAt: ms(r.createdAt), waitingSince: ms(r.waitingSince) });

const toReturn = (r) => ({
  ...r,
  createdAt: ms(r.createdAt),
  history: r.history.map((h) => ({ ...h, at: ms(h.at) })),
  refund: r.refund && { ...r.refund, at: ms(r.refund.at) },
  order: r.order && {
    ...r.order,
    placedAt: ms(r.order.placedAt),
    deliveredAt: ms(r.order.deliveredAt),
  },
});

export async function listReturns({ status = 'requested', q = '', page = 1 } = {}) {
  const { data } = await apiClient.get('/admin/returns', {
    params: { status: status || undefined, q: q || undefined, page },
  });
  return { ...data, items: data.items.map(toSummary) };
}

export async function getReturn(id) {
  const { data } = await apiClient.get(`/admin/returns/${encodeURIComponent(id)}`);
  return toReturn(data);
}

const post = (id, action, body) =>
  apiClient
    .post(`/admin/returns/${encodeURIComponent(id)}/${action}`, body)
    .then(({ data }) => toReturn(data));

export const approveReturn = (id) => post(id, 'approve');
export const markPickedUp = (id) => post(id, 'picked-up');
/** The piece passed the check: restock it (optional) and send the money back. */
export const completeReturn = (id, { restock = true, reference }) =>
  post(id, 'complete', { restock, reference: reference?.trim() || undefined });
/** Razorpay refused the refund: the team sent it by UPI / bank; its transaction number. */
export const refundedOutside = (id, reference) => post(id, 'refunded-outside', { reference });
export const rejectReturn = (id, { reason, message = '' }) =>
  post(id, 'reject', { reason, message: message.trim() });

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
    // An online refund finishes a little later (Razorpay tells us): keep looking.
    refetchInterval: (query) =>
      query.state.data?.status === 'completed' &&
      query.state.data.refund &&
      query.state.data.refund.status !== 'processed'
        ? 30_000
        : false,
  });

function useReturnMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => queryClient.setQueryData(returnKeys.detail(data.id), data),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: returnKeys.all });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export const useApproveReturn = () => useReturnMutation((id) => approveReturn(id));
export const useMarkPickedUp = () => useReturnMutation((id) => markPickedUp(id));
export const useCompleteReturn = () =>
  useReturnMutation(({ id, ...body }) => completeReturn(id, body));
export const useReturnRefundedOutside = () =>
  useReturnMutation(({ id, reference }) => refundedOutside(id, reference));
export const useRejectReturn = () => useReturnMutation(({ id, ...body }) => rejectReturn(id, body));
