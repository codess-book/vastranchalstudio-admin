import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';
import { formatPrice } from '@/utils/format';

/**
 * Discount codes, from the API:
 *   GET    /admin/coupons?tab=&q=&page=     GET /admin/coupons/:id
 *   POST   /admin/coupons                    PUT /admin/coupons/:id
 *   DELETE /admin/coupons/:id                (only if never used)
 * Checkout checks the same rules again when an order is placed.
 *
 * Coupon: { id, code, type: percent | flat | shipping, value, maxDiscount,
 *   minOrder, startsOn, endsOn, usageLimit, oncePerCustomer, firstOrderOnly,
 *   showInBag, active, createdAt, used, lastUsedAt, state: { id, live },
 *   sales?, discountGiven? (only for people who see sales) }
 * The server checks every rule; times of use count once orders exist.
 */
export const COUPON_TYPES = [
  { id: 'percent', label: 'Percent off', hint: 'Like 10% off the order.' },
  { id: 'flat', label: 'Rupees off', hint: 'Like ₹500 off the order.' },
  { id: 'shipping', label: 'Free delivery', hint: 'No delivery charge.' },
];

export const COUPON_TABS = [
  { id: '', label: 'All' },
  { id: 'live', label: 'Working now' },
  { id: 'scheduled', label: 'Starts later' },
  { id: 'ended', label: 'Ended or off' },
];

/** Today in India, as "2026-12-25": coupon dates are Indian calendar days, as on the server. */
const today = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
const shortDate = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** "From 1 Dec until 31 Dec", "Until 31 Dec", "Always". */
export function couponDates(c) {
  if (c.startsOn && c.endsOn) return `${shortDate(c.startsOn)} – ${shortDate(c.endsOn)}`;
  if (c.endsOn) return `Until ${shortDate(c.endsOn)}`;
  if (c.startsOn) return `From ${shortDate(c.startsOn)}`;
  return 'No end date';
}

/** Whether a code works today, and why not. */
export function couponState(c, used = 0, on = today()) {
  if (!c.active) return { id: 'off', live: false, label: 'Turned off' };
  if (c.startsOn && on < c.startsOn) return { id: 'scheduled', live: false, label: 'Starts later' };
  if (c.endsOn && on > c.endsOn) return { id: 'ended', live: false, label: 'Ended' };
  if (c.usageLimit && used >= c.usageLimit) return { id: 'used-up', live: false, label: 'Used up' };
  return { id: 'live', live: true, label: 'Working' };
}

/**
 * The words shoppers see in the bag, made from the rules so they can never
 * disagree: { title: "10% off", detail: "Up to ₹500 off on orders above ₹1,499." }
 */
export function describeCoupon(c) {
  const value = Number(c.value) || 0;
  const min = Number(c.minOrder) || 0;
  const title =
    c.type === 'shipping'
      ? 'Free delivery'
      : c.type === 'flat'
        ? `Flat ${formatPrice(value)} off`
        : `${value}% off`;
  const parts = [];
  if (c.type === 'percent' && c.maxDiscount)
    parts.push(`Up to ${formatPrice(Number(c.maxDiscount))} off`);
  parts.push(min ? `on orders above ${formatPrice(min)}` : 'on any order');
  let detail = parts.join(' ');
  detail = `${detail[0].toUpperCase()}${detail.slice(1)}.`;
  if (c.firstOrderOnly) detail += ' First order only.';
  if (c.endsOn) detail += ` Till ${shortDate(c.endsOn)}.`;
  return { title, detail };
}

const STATE_LABELS = {
  live: 'Working',
  scheduled: 'Starts later',
  ended: 'Ended',
  off: 'Turned off',
  'used-up': 'Used up',
};

/** A coupon from the API, with the shopper's words and a label for its state. */
const withWords = (c) => ({
  ...c,
  ...describeCoupon(c),
  state: { ...c.state, label: STATE_LABELS[c.state.id] },
});

export async function listCoupons({ tab = '', q = '', page = 1 } = {}) {
  const { data } = await apiClient.get('/admin/coupons', {
    params: { ...(tab && { tab }), ...(q && { q }), page },
  });
  return { ...data, items: data.items.map(withWords) };
}

export async function getCoupon(id) {
  const { data } = await apiClient.get(`/admin/coupons/${encodeURIComponent(id)}`);
  return withWords(data);
}

/** What the API takes: the form's rules, without the figures. */
const body = (c) => ({
  code: c.code ?? '',
  type: c.type,
  value: c.value ?? '',
  maxDiscount: c.maxDiscount ?? '',
  minOrder: c.minOrder ?? '',
  startsOn: c.startsOn || null,
  endsOn: c.endsOn || null,
  usageLimit: c.usageLimit ?? '',
  oncePerCustomer: Boolean(c.oncePerCustomer),
  firstOrderOnly: Boolean(c.firstOrderOnly),
  showInBag: Boolean(c.showInBag),
  active: Boolean(c.active),
});

export async function saveCoupon(id, input) {
  const { data } = id
    ? await apiClient.put(`/admin/coupons/${encodeURIComponent(id)}`, body(input))
    : await apiClient.post('/admin/coupons', body(input));
  return { id: data.id };
}

export async function deleteCoupon(id) {
  await apiClient.delete(`/admin/coupons/${encodeURIComponent(id)}`);
}

/* ---------- React Query hooks ---------- */

export const couponKeys = {
  all: ['coupons'],
  list: (filters) => ['coupons', 'list', filters],
  detail: (id) => ['coupons', 'detail', id],
};

export const useCoupons = (filters) =>
  useQuery({
    queryKey: couponKeys.list(filters),
    queryFn: () => listCoupons(filters),
    placeholderData: keepPreviousData,
  });

export const useCoupon = (id) =>
  useQuery({ queryKey: couponKeys.detail(id), queryFn: () => getCoupon(id), enabled: Boolean(id) });

function useCouponMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: couponKeys.all }),
  });
}

export const useSaveCoupon = () => useCouponMutation(({ id, ...body }) => saveCoupon(id, body));
export function useDeleteCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCoupon,
    // Don't refetch the deleted coupon (the page is leaving); just the lists.
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: couponKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: ['coupons', 'list'] });
    },
  });
}
