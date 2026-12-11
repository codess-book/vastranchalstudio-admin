import { createPersistentStore } from '@/lib/createPersistentStore';
import { SEED_PRODUCTS } from './catalog';
import { refundFor } from '@/features/returns/returnStatus';
import { createRandom } from './random';

/**
 * DEMO DATABASE for the admin until the backend is connected: about four
 * months of orders, customers, products (with stock per size), returns and
 * stock alerts.
 *
 * - Generated from a fixed seed, so every visit shows the same store.
 * - Saved in localStorage, so changes made in the admin stick.
 * - Times are plain numbers (ms). Each new day the whole history slides
 *   forward to today, so "today" always has activity.
 *
 * Every feature reads it through its own *Api.js module, which mimics the
 * real endpoint; swapping to the backend touches only those modules.
 */
const VERSION = 5;
const DAY = 86_400_000;
const HOUR = 3_600_000;
const HISTORY_DAYS = 120;

export const SHIPPING_FEE = 79;
export const FREE_SHIPPING_MIN = 999;

const FIRST = [
  'Ananya',
  'Priya',
  'Sneha',
  'Kavya',
  'Riya',
  'Isha',
  'Pooja',
  'Neha',
  'Aditi',
  'Meera',
  'Tanvi',
  'Shruti',
  'Divya',
  'Nisha',
  'Simran',
  'Ritika',
  'Aishwarya',
  'Swati',
  'Payal',
  'Komal',
  'Shreya',
  'Jyoti',
  'Megha',
  'Sakshi',
  'Anjali',
  'Harleen',
  'Fatima',
  'Lakshmi',
  'Deepa',
  'Rashmi',
];
const LAST = [
  'Sharma',
  'Verma',
  'Patel',
  'Iyer',
  'Reddy',
  'Gupta',
  'Singh',
  'Nair',
  'Joshi',
  'Mehta',
  'Chouhan',
  'Kapoor',
  'Agarwal',
  'Rao',
  'Das',
  'Kulkarni',
  'Banerjee',
  'Malhotra',
  'Khan',
  'Pillai',
];
const PLACES = [
  ['Indore', 'Madhya Pradesh', '452001', 14],
  ['Bhopal', 'Madhya Pradesh', '462001', 6],
  ['Mumbai', 'Maharashtra', '400050', 12],
  ['Pune', 'Maharashtra', '411001', 8],
  ['Delhi', 'Delhi', '110017', 11],
  ['Jaipur', 'Rajasthan', '302001', 7],
  ['Ahmedabad', 'Gujarat', '380009', 6],
  ['Bengaluru', 'Karnataka', '560034', 9],
  ['Hyderabad', 'Telangana', '500034', 7],
  ['Chennai', 'Tamil Nadu', '600017', 5],
  ['Kolkata', 'West Bengal', '700019', 5],
  ['Lucknow', 'Uttar Pradesh', '226001', 5],
  ['Chandigarh', 'Chandigarh', '160017', 3],
  ['Kochi', 'Kerala', '682016', 2],
];
const STREETS = [
  'MG Road',
  'Park Street',
  'Civil Lines',
  'Model Town',
  'Vijay Nagar',
  'Banjara Hills',
  'Koregaon Park',
  'Indiranagar',
  'Salt Lake',
  'Malviya Nagar',
];
const COURIERS = ['Delhivery', 'Blue Dart', 'Xpressbees', 'DTDC'];
const CANCEL_REASONS = [
  'Ordered by mistake',
  'Found a better price',
  'Delivery is too slow',
  'Changed my mind',
];
const RETURN_REASONS = ['size-small', 'size-large', 'colour', 'damaged', 'not-as-shown'];

const startOfDay = (ms) => {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

/** How busy each day is: weekends, a festive peak and the wedding season. */
function dayFactor(daysAgo, weekday) {
  let factor = weekday === 0 || weekday === 6 ? 1.35 : 1;
  if (daysAgo >= 38 && daysAgo <= 52) factor *= 1.9; // festive sale
  if (daysAgo <= 12) factor *= 1.25; // wedding season
  return factor;
}

function seed(now) {
  const rnd = createRandom();
  const today = startOfDay(now);

  const customers = Array.from({ length: 150 }, (_, i) => {
    const [city, state, pincode] = rnd.weighted(PLACES.map((place) => [place, place[3]]));
    const first = rnd.pick(FIRST);
    const last = rnd.pick(LAST);
    return {
      id: `c${1001 + i}`,
      name: `${first} ${last}`,
      phone: `9${rnd.int(100000000, 999999999)}`,
      email: `${first}.${last}${rnd.int(1, 99)}@example.com`.toLowerCase(),
      address: {
        line: `${rnd.int(4, 220)}, ${rnd.pick(STREETS)}`,
        city,
        state,
        pincode,
      },
      // A third already shopped before the history starts.
      createdAt: rnd.chance(0.33) ? today - rnd.int(HISTORY_DAYS + 10, 500) * DAY : null,
    };
  });

  // Cheaper pieces sell more often; a few favourites sell a lot.
  const favourites = new Set([
    'kanjivaram-silk-saree-plum',
    'block-print-kurta-set-ivory',
    'tie-dye-chiffon-saree',
    'printed-co-ord-set-aqua',
  ]);
  // Waiting to go live: a draft that has never sold.
  const DRAFTS = new Set(['purple-zari-silk-saree']);
  const productWeights = SEED_PRODUCTS.filter((product) => !DRAFTS.has(product.slug)).map(
    (product) => [
      product,
      (favourites.has(product.slug) ? 2.4 : 1) * (8000 / (product.price + 1500)),
    ],
  );

  const orders = [];
  let sequence = 0;

  for (let daysAgo = HISTORY_DAYS - 1; daysAgo >= 0; daysAgo -= 1) {
    const dayStart = today - daysAgo * DAY;
    const weekday = new Date(dayStart).getDay();
    let count = Math.round(3.4 * dayFactor(daysAgo, weekday) * (0.55 + rnd.next() * 0.9));
    if (daysAgo === 0)
      count = Math.max(2, Math.round(count * Math.min(1, (now - dayStart) / DAY) * 1.4));

    for (let n = 0; n < count; n += 1) {
      const hour = rnd.weighted([
        [9, 1],
        [11, 2],
        [13, 3],
        [15, 2],
        [18, 3],
        [20, 4],
        [22, 3],
      ]);
      let placedAt = dayStart + hour * HOUR + rnd.int(0, 119) * 60_000;
      if (placedAt >= now) placedAt = now - rnd.int(5, 180) * 60_000;
      if (placedAt < dayStart) continue;

      // Earlier customers come back; new ones join as time goes on.
      const poolSize = Math.max(
        25,
        Math.round(customers.length * (1 - daysAgo / (HISTORY_DAYS * 1.15))),
      );
      const customer = customers[rnd.int(0, poolSize - 1)];
      if (!customer.createdAt || customer.createdAt > placedAt) customer.createdAt = placedAt;

      const lineCount = rnd.weighted([
        [1, 70],
        [2, 24],
        [3, 6],
      ]);
      const items = [];
      for (let l = 0; l < lineCount; l += 1) {
        const product = rnd.weighted(productWeights);
        if (items.some((item) => item.slug === product.slug)) continue;
        const quantity = rnd.weighted([
          [1, 90],
          [2, 10],
        ]);
        items.push({
          productId: `p${2001 + SEED_PRODUCTS.indexOf(product)}`,
          slug: product.slug,
          name: product.name,
          size: rnd.pick(product.sizes),
          quantity,
          price: product.price,
          mrp: product.mrp,
        });
      }

      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const coupon = rnd.chance(0.12) ? 'WELCOME10' : null;
      const discount = coupon ? Math.min(300, Math.round(subtotal * 0.1)) : 0;
      const shipping = subtotal - discount >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
      const paymentMethod = rnd.weighted([
        ['cod', 45],
        ['upi', 40],
        ['card', 15],
      ]);

      // The full journey, then cut at "now".
      // Most of today's last few hours of orders still wait for someone to confirm them.
      const waiting = now - placedAt < 10 * HOUR && rnd.chance(0.75);
      const confirmAt = waiting
        ? Number.POSITIVE_INFINITY
        : placedAt + (rnd.chance(0.6) ? rnd.int(20, 90) * 60_000 : rnd.int(2, 14) * HOUR);
      const packAt = confirmAt + rnd.int(4, 22) * HOUR;
      const shipAt = packAt + rnd.int(5, 20) * HOUR;
      const outAt = shipAt + rnd.int(40, 90) * HOUR;
      const deliverAt = outAt + rnd.int(4, 9) * HOUR;
      const journey = [
        ['placed', placedAt],
        ['confirmed', confirmAt],
        ['packed', packAt],
        ['shipped', shipAt],
        ['out_for_delivery', outAt],
        ['delivered', deliverAt],
      ];
      const courierName = rnd.pick(COURIERS);
      const STAFF = ['Neha (Owner)', 'Rohit (Manager)', 'Aman (Staff)'];
      const actor = (status) =>
        status === 'placed'
          ? 'Customer'
          : ['shipped', 'out_for_delivery', 'delivered'].includes(status)
            ? courierName
            : rnd.pick(STAFF);
      let history = journey
        .filter(([, at]) => at <= now)
        .map(([status, at]) => ({ status, at, by: actor(status) }));

      const order = {
        id: `o${100000 + orders.length}`,
        number: `VS${new Date(placedAt).toISOString().slice(2, 10).replaceAll('-', '')}${String(4000 + (sequence += 1)).slice(-4)}`,
        customerId: customer.id,
        customer: { name: customer.name, phone: customer.phone, email: customer.email },
        address: { name: customer.name, phone: customer.phone, ...customer.address },
        items,
        subtotal,
        discount,
        coupon,
        shipping,
        total: subtotal - discount + shipping,
        paymentMethod,
        placedAt,
        paymentRef:
          paymentMethod === 'cod' ? null : `pay_${rnd.int(10 ** 13, 10 ** 14 - 1).toString(36)}`,
        courier: null,
        cancel: null,
        notes: [],
        returnRequest: null,
      };

      // About 5% are cancelled before they ship.
      const cancelAt = placedAt + rnd.int(1, 20) * HOUR;
      if (rnd.chance(0.05) && cancelAt < shipAt && cancelAt <= now) {
        const at = cancelAt;
        const byCustomer = rnd.chance(0.75);
        history = [
          ...history.filter((h) => h.at < at),
          { status: 'cancelled', at, by: byCustomer ? 'Customer' : 'Neha (Owner)' },
        ];
        order.cancel = {
          by: byCustomer ? 'customer' : 'store',
          reason: byCustomer ? rnd.pick(CANCEL_REASONS) : 'Out of stock',
          restocked: true,
        };
      }

      order.history = history;
      order.status = history[history.length - 1].status;
      if (history.some((h) => h.status === 'shipped')) {
        order.courier = {
          name: courierName,
          trackingId: String(rnd.int(1000_0000_0000, 9999_9999_9999)),
        };
      }
      order.paymentStatus =
        order.status === 'cancelled'
          ? paymentMethod === 'cod'
            ? 'not_charged'
            : 'refunded'
          : paymentMethod === 'cod' && order.status !== 'delivered'
            ? 'pending'
            : 'paid';

      // About 7% of delivered orders come back.
      if (order.status === 'delivered' && rnd.chance(0.07)) {
        const createdAt = Math.min(now - HOUR, deliverAt + rnd.int(6, 110) * HOUR);
        const age = now - createdAt;
        const item = items[0];
        const seedProduct = SEED_PRODUCTS.find((p) => p.slug === item.slug);
        const otherSizes = seedProduct.sizes.filter((s) => s !== item.size);
        const exchange = otherSizes.length > 0 && rnd.chance(0.35);
        const reason = exchange ? rnd.pick(['size-small', 'size-large']) : rnd.pick(RETURN_REASONS);
        // Too small: one size up. Too large: one size down.
        const at = seedProduct.sizes.indexOf(item.size);
        const exchangeTo =
          seedProduct.sizes[reason === 'size-small' ? at + 1 : at - 1] ?? otherSizes[0];
        const status =
          age < 20 * HOUR
            ? 'requested'
            : age < 2 * DAY
              ? 'pickup_scheduled'
              : age < 4 * DAY
                ? 'picked_up'
                : rnd.chance(0.12)
                  ? 'rejected'
                  : 'completed';
        const steps = ['requested', 'pickup_scheduled', 'picked_up', 'completed'];
        const reached =
          status === 'rejected'
            ? ['requested', 'rejected']
            : steps.slice(0, steps.indexOf(status) + 1);
        const rHistory = reached.map((s, i) => ({
          status: s,
          at: Math.min(now - 30 * 60_000, createdAt + i * rnd.int(14, 30) * HOUR),
          by: s === 'requested' ? 'Customer' : s === 'picked_up' ? courierName : rnd.pick(STAFF),
        }));
        order.returnRequest = {
          id: `R${order.number.slice(2)}`,
          createdAt,
          status,
          history: rHistory,
          items: [
            {
              productId: item.productId,
              slug: item.slug,
              name: item.name,
              size: item.size,
              price: item.price,
              quantity: 1,
              reason,
              note:
                reason === 'damaged'
                  ? 'A few sequins came off near the hem.'
                  : reason === 'colour'
                    ? 'The colour is darker than in the photos.'
                    : '',
              action: exchange ? 'exchange' : 'return',
              exchangeSize: exchange ? exchangeTo : null,
            },
          ],
          refundAmount: exchange ? 0 : refundFor(order, item, 1),
          // COD orders are refunded to the UPI ID the customer gives.
          refundTo: exchange
            ? null
            : paymentMethod === 'cod'
              ? `${customer.name.split(' ')[0].toLowerCase()}@okaxis`
              : 'original',
          refund:
            status === 'completed' && !exchange
              ? { reference: `UTR${rnd.int(10 ** 9, 10 ** 10 - 1)}`, at: rHistory.at(-1).at }
              : null,
          exchangeShipment:
            status === 'completed' && exchange
              ? {
                  courier: courierName,
                  trackingId: String(rnd.int(1000_0000_0000, 9999_9999_9999)),
                }
              : null,
          rejectReason:
            status === 'rejected' ? 'Tags were removed and the piece has been worn.' : null,
        };
      }

      orders.push(order);
    }
  }

  // Stock per size: most in stock, some running low, a few sold out.
  const stockAlerts = [];
  const products = SEED_PRODUCTS.map((seedProduct, i) => {
    const { daysAgo, sizes, ...product } = seedProduct;
    const createdAt = now - daysAgo * DAY - rnd.int(1, 20) * HOUR;
    return {
      id: `p${2001 + i}`,
      ...product,
      status: DRAFTS.has(product.slug) ? 'draft' : 'active',
      sizes: sizes.map((size) => ({ size, stock: 0 })),
      createdAt,
      updatedAt: createdAt,
    };
  });
  for (const product of products) {
    for (const entry of product.sizes) {
      const { size } = entry;
      const level = rnd.weighted([
        ['out', 9],
        ['low', 14],
        ['ok', 77],
      ]);
      const units = level === 'out' ? 0 : level === 'low' ? rnd.int(1, 2) : rnd.int(3, 18);
      entry.stock = units;
      if (units === 0 && product.status === 'active') {
        stockAlerts.push({
          productId: product.id,
          slug: product.slug,
          size,
          waiting: rnd.int(1, 9),
          lastAt: now - rnd.int(1, 120) * HOUR,
        });
      }
    }
  }

  return {
    version: VERSION,
    day: today,
    orders,
    customers: customers.filter((c) => c.createdAt),
    products,
    stockAlerts,
  };
}

/** Slides every time forward by whole days, so the demo stays "live". */
function rebase(db, today) {
  const shift = today - db.day;
  if (shift <= 0) return db;
  const move = (ms) => (typeof ms === 'number' ? ms + shift : ms);
  return {
    ...db,
    day: today,
    orders: db.orders.map((order) => ({
      ...order,
      placedAt: move(order.placedAt),
      history: order.history.map((h) => ({ ...h, at: move(h.at) })),
      returnRequest: order.returnRequest && {
        ...order.returnRequest,
        createdAt: move(order.returnRequest.createdAt),
      },
    })),
    customers: db.customers.map((c) => ({ ...c, createdAt: move(c.createdAt) })),
    products: db.products.map((p) => ({
      ...p,
      createdAt: move(p.createdAt),
      updatedAt: move(p.updatedAt),
    })),
    stockAlerts: db.stockAlerts.map((a) => ({ ...a, lastAt: move(a.lastAt) })),
  };
}

const store = createPersistentStore('vsa:demo-db', null);

/** The demo database, seeded on first use and kept current. */
export function getDb() {
  const now = Date.now();
  let db = store.get();
  if (!db || db.version !== VERSION) {
    db = seed(now);
    store.set(db);
  } else if (db.day < startOfDay(now)) {
    db = rebase(db, startOfDay(now));
    store.set(db);
  }
  return db;
}

/** Saves a change: updateDb((db) => ({ ...db, products })). */
export function updateDb(updater) {
  store.set(updater(getDb()));
}

export const demoTime = { DAY, HOUR, startOfDay };
