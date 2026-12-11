import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { getCoupons, setCoupons } from '@/demo/coupons';
import { getDb } from '@/demo/db';
import { ApiError, currentUser, paginate, wait } from '@/demo/http';
import { formatPrice } from '@/utils/format';

/**
 * Discount codes. Mirrors the backend:
 *   GET    /admin/coupons?tab=&q=&page=     GET /admin/coupons/:id
 *   POST   /admin/coupons                    PUT /admin/coupons/:id
 *   DELETE /admin/coupons/:id                (only if never used)
 * Checkout checks the same rules again when an order is placed.
 *
 * Coupon: { id, code, type: percent | flat | shipping, value, maxDiscount,
 *   minOrder, startsOn, endsOn, usageLimit, oncePerCustomer, firstOrderOnly,
 *   showInBag, active, createdAt }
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

const today = () => new Date().toISOString().slice(0, 10);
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

/** How many orders used each code, and what they brought in (cancelled ones don't count). */
function usage() {
  const map = new Map();
  for (const o of getDb().orders) {
    if (!o.coupon || o.status === 'cancelled') continue;
    const u = map.get(o.coupon) ?? { used: 0, sales: 0, discount: 0, lastUsedAt: 0 };
    u.used += 1;
    u.sales += o.total;
    u.discount += o.discount;
    u.lastUsedAt = Math.max(u.lastUsedAt, o.placedAt);
    map.set(o.coupon, u);
  }
  return map;
}

function withUsage(c, map, money) {
  const u = map.get(c.code) ?? { used: 0, sales: 0, discount: 0, lastUsedAt: null };
  return {
    ...c,
    ...describeCoupon(c),
    used: u.used,
    lastUsedAt: u.lastUsedAt || null,
    // Sales figures only for people who may see them.
    ...(money ? { sales: u.sales, discountGiven: u.discount } : {}),
    state: couponState(c, u.used),
  };
}

const TAB_STATES = { live: ['live'], scheduled: ['scheduled'], ended: ['ended', 'off', 'used-up'] };

export async function listCoupons({ tab = '', q = '', page = 1 } = {}) {
  await wait(200);
  const money = can(currentUser(), P.REPORTS);
  const map = usage();
  const all = getCoupons()
    .map((c) => withUsage(c, map, money))
    .sort((a, b) => b.createdAt - a.createdAt);
  const counts = { all: all.length };
  for (const [id, states] of Object.entries(TAB_STATES)) {
    counts[id] = all.filter((c) => states.includes(c.state.id)).length;
  }
  const query = q.trim().toUpperCase();
  const rows = all
    .filter((c) => !tab || TAB_STATES[tab]?.includes(c.state.id))
    .filter((c) => !query || c.code.includes(query));
  return { ...paginate(rows, page), counts };
}

export async function getCoupon(id) {
  await wait(150);
  const c = getCoupons().find((x) => x.id === id);
  if (!c) throw new ApiError(404, 'This coupon doesn’t exist.');
  return withUsage(c, usage(), can(currentUser(), P.REPORTS));
}

const fail = (field, message) => {
  throw new ApiError(422, message, field);
};

function whole(value, field, label, { min = 0, max = 10_00_000, required = true } = {}) {
  if (value === '' || value === null || value === undefined) {
    if (required) fail(field, `Enter ${label}.`);
    return null;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    fail(field, `Enter ${label} as a whole number from ${min.toLocaleString('en-IN')}.`);
  }
  return n;
}

function cleanCoupon(body, id) {
  const code = String(body.code ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
  if (!/^[A-Z0-9]{3,20}$/.test(code)) {
    fail('code', 'Use 3 to 20 letters and numbers, no spaces, like FESTIVE15.');
  }
  if (getCoupons().some((c) => c.code === code && c.id !== id)) {
    throw new ApiError(409, `${code} already exists. Choose another code.`, 'code');
  }
  if (!COUPON_TYPES.some((t) => t.id === body.type)) fail('type', 'Choose the kind of discount.');
  const minOrder = whole(body.minOrder, 'minOrder', 'the minimum order', { required: false }) ?? 0;
  let value = 0;
  let maxDiscount = null;
  if (body.type === 'percent') {
    value = whole(body.value, 'value', 'the percent', { min: 1, max: 90 });
    maxDiscount = whole(body.maxDiscount, 'maxDiscount', 'the largest discount', {
      min: 1,
      required: false,
    });
  } else if (body.type === 'flat') {
    value = whole(body.value, 'value', 'the rupees off', { min: 1, max: 1_00_000 });
    if (minOrder && value >= minOrder) {
      fail('value', 'The discount must be less than the minimum order, or orders would be free.');
    }
  }
  if (body.startsOn && body.endsOn && body.endsOn < body.startsOn) {
    fail('endsOn', 'The end date is before the start date.');
  }
  return {
    code,
    type: body.type,
    value,
    maxDiscount,
    minOrder,
    startsOn: body.startsOn || null,
    endsOn: body.endsOn || null,
    usageLimit: whole(body.usageLimit, 'usageLimit', 'the number of uses', {
      min: 1,
      required: false,
    }),
    oncePerCustomer: Boolean(body.oncePerCustomer),
    firstOrderOnly: Boolean(body.firstOrderOnly),
    showInBag: Boolean(body.showInBag),
    active: Boolean(body.active),
  };
}

export async function saveCoupon(id, body) {
  await wait(400);
  const list = getCoupons();
  const existing = id ? list.find((c) => c.id === id) : null;
  if (id && !existing) throw new ApiError(404, 'This coupon doesn’t exist.');
  const clean = cleanCoupon(body, id);
  // Orders store the code, so a used code can't be renamed.
  if (existing && existing.code !== clean.code && (usage().get(existing.code)?.used ?? 0) > 0) {
    throw new ApiError(
      409,
      `${existing.code} is already on orders, so its code can’t change. Make a new coupon instead.`,
      'code',
    );
  }
  const saved = existing
    ? { ...existing, ...clean }
    : { id: `cp-${Date.now().toString(36)}`, createdAt: Date.now(), ...clean };
  setCoupons((cs) => (existing ? cs.map((c) => (c.id === id ? saved : c)) : [saved, ...cs]));
  return { id: saved.id };
}

export async function deleteCoupon(id) {
  await wait(250);
  const c = getCoupons().find((x) => x.id === id);
  if (!c) throw new ApiError(404, 'This coupon doesn’t exist.');
  if ((usage().get(c.code)?.used ?? 0) > 0) {
    throw new ApiError(
      409,
      'This code is on orders, so it stays for your records. Turn it off instead.',
    );
  }
  setCoupons((cs) => cs.filter((x) => x.id !== id));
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
