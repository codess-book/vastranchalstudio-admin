import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { categoryLabel, LOW_STOCK } from '@/config/catalog';
import { demoTime, getDb } from '@/demo/db';

/**
 * Dashboard numbers. Mirrors GET /admin/dashboard?range=7d on the backend,
 * which runs the same sums as Mongo aggregations.
 */
const { DAY, HOUR, startOfDay } = demoTime;

/** Big cash-on-delivery orders worth a quick confirmation call. */
export const COD_CALL_ABOVE = 5000;

export const RANGES = [
  { id: 'today', label: 'Today', compare: 'vs same time yesterday' },
  { id: '7d', label: '7 days', compare: 'vs previous 7 days' },
  { id: '30d', label: '30 days', compare: 'vs previous 30 days' },
  { id: '90d', label: '3 months', compare: 'vs previous 3 months' },
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The current period, the one before it, and how to slice it into columns. */
function periodFor(range, now) {
  const today = startOfDay(now);
  if (range === 'today') {
    return {
      start: today,
      end: now,
      prevStart: today - DAY,
      prevEnd: now - DAY,
      buckets: Array.from({ length: new Date(now).getHours() + 1 }, (_, h) => ({
        start: today + h * HOUR,
        end: today + (h + 1) * HOUR,
        label: hourLabel(h),
        full: `${hourLabel(h)} to ${hourLabel(h + 1)}`,
      })),
    };
  }
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 91;
  const step = range === '90d' ? 7 : 1;
  const start = today - (days - 1) * DAY;
  const buckets = [];
  for (let t = start; t <= today; t += step * DAY) {
    const end = Math.min(t + step * DAY, today + DAY);
    buckets.push({
      start: t,
      end,
      label: dayLabel(t, range === '7d'),
      full: step === 1 ? longDay(t) : `${dayLabel(t)} to ${dayLabel(Math.min(end - DAY, today))}`,
    });
  }
  return { start, end: now, prevStart: start - days * DAY, prevEnd: start, buckets };
}

function hourLabel(h) {
  const hour = h % 24;
  if (hour === 0) return '12am';
  if (hour === 12) return '12pm';
  return hour < 12 ? `${hour}am` : `${hour - 12}pm`;
}
const dayLabel = (ms, weekday = false) =>
  new Date(ms).toLocaleDateString(
    'en-IN',
    weekday ? { weekday: 'short' } : { day: 'numeric', month: 'short' },
  );
const longDay = (ms) =>
  new Date(ms).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

const counts = (order) => order.status !== 'cancelled';

function summarise(orders, customers, start, end) {
  const inRange = orders.filter((o) => o.placedAt >= start && o.placedAt < end && counts(o));
  const sales = inRange.reduce((sum, o) => sum + o.total, 0);
  return {
    sales,
    orders: inRange.length,
    average: inRange.length ? Math.round(sales / inRange.length) : 0,
    newCustomers: customers.filter((c) => c.createdAt >= start && c.createdAt < end).length,
    list: inRange,
  };
}

export async function fetchDashboard(range) {
  await wait(250);
  const now = Date.now();
  const db = getDb();
  const period = periodFor(range, now);
  const productById = new Map(db.products.map((p) => [p.id, p]));
  const current = summarise(db.orders, db.customers, period.start, period.end);
  const previous = summarise(db.orders, db.customers, period.prevStart, period.prevEnd);

  const series = period.buckets.map((bucket) => {
    const list = current.list.filter((o) => o.placedAt >= bucket.start && o.placedAt < bucket.end);
    return {
      label: bucket.label,
      full: bucket.full,
      sales: list.reduce((sum, o) => sum + o.total, 0),
      orders: list.length,
    };
  });

  // Best sellers, categories and payment mix for the period.
  const byProduct = new Map();
  const byCategory = new Map();
  const byPayment = new Map();
  for (const order of current.list) {
    byPayment.set(order.paymentMethod, (byPayment.get(order.paymentMethod) ?? 0) + 1);
    for (const item of order.items) {
      const product = productById.get(item.productId);
      const revenue = item.price * item.quantity;
      const row = byProduct.get(item.slug) ?? {
        slug: item.slug,
        id: item.productId,
        name: item.name,
        image: product?.images[0]?.url ?? null,
        units: 0,
        revenue: 0,
      };
      row.units += item.quantity;
      row.revenue += revenue;
      byProduct.set(item.slug, row);
      const label = product ? categoryLabel(product.category) : 'Other';
      byCategory.set(label, (byCategory.get(label) ?? 0) + revenue);
    }
  }
  const categoryTotal = [...byCategory.values()].reduce((a, b) => a + b, 0);

  // Work waiting for the team: not tied to the date range.
  const open = db.orders.filter(counts);
  const lowStock = [];
  // Shoppers already told the size is back no longer count as waiting.
  const waitingAlerts = db.stockAlerts.filter((a) => !a.notifiedAt);
  for (const product of db.products) {
    if (product.status !== 'active') continue;
    for (const { size, stock } of product.sizes) {
      if (stock > 0 && stock <= LOW_STOCK) lowStock.push({ id: product.id, size, stock });
    }
  }

  return {
    range,
    kpis: {
      sales: [current.sales, previous.sales],
      orders: [current.orders, previous.orders],
      average: [current.average, previous.average],
      newCustomers: [current.newCustomers, previous.newCustomers],
    },
    series,
    topProducts: [...byProduct.values()]
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
      .slice(0, 5),
    categories: [...byCategory.entries()]
      .map(([label, revenue]) => ({
        label,
        revenue,
        share: categoryTotal ? revenue / categoryTotal : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue),
    payments: [...byPayment.entries()]
      .map(([method, orders]) => ({ method, orders, share: orders / current.orders }))
      .sort((a, b) => b.orders - a.orders),
    attention: {
      toConfirm: open.filter((o) => o.status === 'placed').length,
      toPack: open.filter((o) => o.status === 'confirmed').length,
      toShip: open.filter((o) => o.status === 'packed').length,
      bigCod: open.filter(
        (o) => o.status === 'placed' && o.paymentMethod === 'cod' && o.total >= COD_CALL_ABOVE,
      ).length,
      returns: db.orders.filter((o) => o.returnRequest?.status === 'requested').length,
      lowStock: lowStock.length,
      wanted: waitingAlerts.reduce((sum, alert) => sum + alert.waiting, 0),
      wantedSizes: waitingAlerts.length,
    },
    recentOrders: [...db.orders]
      .sort((a, b) => b.placedAt - a.placedAt)
      .slice(0, 6)
      .map((o) => ({
        id: o.id,
        number: o.number,
        customer: o.customer.name,
        city: o.address.city,
        items: o.items.reduce((sum, item) => sum + item.quantity, 0),
        total: o.total,
        paymentMethod: o.paymentMethod,
        status: o.status,
        placedAt: o.placedAt,
      })),
    generatedAt: now,
  };
}

export function useDashboard(range) {
  return useQuery({
    queryKey: ['dashboard', range],
    queryFn: () => fetchDashboard(range),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}
