import { createPersistentStore } from '@/lib/createPersistentStore';

/**
 * DEMO coupons, seeded with the storefront's demo codes (its
 * features/cart/coupons.js) plus an ended and an upcoming one. Kept apart
 * from the orders database so editing coupons never reseeds sales data.
 * Orders refer to a coupon by its code.
 */
const VERSION = 1;
const DAY = 86_400_000;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

const coupon = (code, rules) => ({
  id: `cp-${code.toLowerCase()}`,
  code,
  type: 'percent',
  value: 0,
  maxDiscount: null,
  minOrder: 0,
  startsOn: null,
  endsOn: null,
  usageLimit: null,
  oncePerCustomer: true,
  firstOrderOnly: false,
  showInBag: true,
  active: true,
  ...rules,
});

function seed() {
  const now = Date.now();
  return {
    version: VERSION,
    coupons: [
      coupon('WELCOME10', {
        value: 10,
        maxDiscount: 500,
        minOrder: 1499,
        firstOrderOnly: true,
        createdAt: now - 120 * DAY,
      }),
      coupon('FESTIVE500', {
        type: 'flat',
        value: 500,
        minOrder: 4999,
        startsOn: isoDay(now - 10 * DAY),
        endsOn: isoDay(now + 20 * DAY),
        usageLimit: 200,
        createdAt: now - 12 * DAY,
      }),
      coupon('FREESHIP', { type: 'shipping', createdAt: now - 60 * DAY }),
      coupon('MONSOON15', {
        value: 15,
        maxDiscount: 750,
        minOrder: 1999,
        startsOn: isoDay(now - 100 * DAY),
        endsOn: isoDay(now - 40 * DAY),
        showInBag: false,
        createdAt: now - 101 * DAY,
      }),
      coupon('WEDDING20', {
        value: 20,
        maxDiscount: 2000,
        minOrder: 9999,
        startsOn: isoDay(now + 15 * DAY),
        endsOn: isoDay(now + 75 * DAY),
        oncePerCustomer: true,
        createdAt: now - 2 * DAY,
      }),
    ],
  };
}

const store = createPersistentStore('vsa:demo-coupons', null);

export function getCoupons() {
  let data = store.get();
  if (!data || data.version !== VERSION) {
    data = seed();
    store.set(data);
  }
  return data.coupons;
}

export function setCoupons(updater) {
  const coupons = updater(getCoupons());
  store.set({ version: VERSION, coupons });
}
