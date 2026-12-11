import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LOW_STOCK } from '@/config/catalog';
import { demoTime, getDb, updateDb } from '@/demo/db';
import { actor, ApiError, paginate, wait } from '@/demo/http';

/**
 * Restocking: shoppers waiting for sold-out sizes, sizes running low and
 * sizes sold out. Mirrors the backend:
 *   GET  /admin/stock?tab=waiting|low|out&page=
 *   PUT  /admin/products/:id/stock { size, stock }
 *   POST /admin/stock-alerts/notify { productId, size }
 * Notifying sends each waiting shopper a WhatsApp message with a link to
 * the product (the backend uses an approved WhatsApp template).
 */
export const STOCK_TABS = [
  { id: 'waiting', label: 'Shoppers waiting' },
  { id: 'low', label: 'Running low' },
  { id: 'out', label: 'Sold out' },
];

const SALES_DAYS = 30;

/** Pieces sold per product and size in the last 30 days (cancelled orders don't count). */
function recentSales(db) {
  const since = Date.now() - SALES_DAYS * demoTime.DAY;
  const map = new Map();
  for (const o of db.orders) {
    if (o.placedAt < since || o.status === 'cancelled') continue;
    for (const item of o.items) {
      const key = `${item.productId}|${item.size}`;
      map.set(key, (map.get(key) ?? 0) + item.quantity);
    }
  }
  return map;
}

export async function listStock({ tab = 'waiting', page = 1 } = {}) {
  await wait(200);
  const db = getDb();
  const sold = recentSales(db);
  const products = new Map(db.products.map((p) => [p.id, p]));
  const row = (p, size, extra = {}) => ({
    productId: p.id,
    name: p.name,
    image: p.images[0]?.url ?? null,
    live: p.status === 'active',
    size,
    stock: p.sizes.find((s) => s.size === size)?.stock ?? 0,
    sold30: sold.get(`${p.id}|${size}`) ?? 0,
    ...extra,
  });

  const open = db.stockAlerts.filter((a) => !a.notifiedAt && products.has(a.productId));
  const waitingFor = new Map(open.map((a) => [`${a.productId}|${a.size}`, a.waiting]));

  const waiting = open
    .map((a) => row(products.get(a.productId), a.size, { waiting: a.waiting, lastAt: a.lastAt }))
    // Back in stock first (ready to tell them), then the most wanted.
    .sort((a, b) => (b.stock > 0) - (a.stock > 0) || b.waiting - a.waiting);

  const sizes = db.products
    .filter((p) => p.status === 'active')
    .flatMap((p) =>
      p.sizes.map((s) => row(p, s.size, { waiting: waitingFor.get(`${p.id}|${s.size}`) ?? 0 })),
    );
  const low = sizes
    .filter((r) => r.stock > 0 && r.stock <= LOW_STOCK)
    .sort((a, b) => b.sold30 - a.sold30 || a.stock - b.stock);
  const out = sizes
    .filter((r) => r.stock === 0)
    .sort((a, b) => b.waiting - a.waiting || b.sold30 - a.sold30);

  const recent = db.stockAlerts
    .filter(
      (a) =>
        a.notifiedAt && a.notifiedAt > Date.now() - 30 * demoTime.DAY && products.has(a.productId),
    )
    .sort((a, b) => b.notifiedAt - a.notifiedAt)
    .slice(0, 8)
    .map((a) => ({
      ...a,
      name: products.get(a.productId).name,
    }));

  const lists = { waiting, low, out };
  const safeTab = lists[tab] ? tab : 'waiting';
  return {
    ...paginate(lists[safeTab], page),
    tab: safeTab,
    counts: { waiting: waiting.length, low: low.length, out: out.length },
    shoppersWaiting: waiting.reduce((n, r) => n + r.waiting, 0),
    recent,
    lowStock: LOW_STOCK,
    salesDays: SALES_DAYS,
  };
}

/** Sets one size's stock. Returns how many shoppers are waiting for it, if it just came back. */
export async function setSizeStock({ productId, size, stock }) {
  await wait(300);
  const n = Number(stock);
  if (stock === '' || !Number.isInteger(n) || n < 0 || n > 9999) {
    throw new ApiError(422, 'Enter how many pieces you have, as a whole number.', 'stock');
  }
  const db = getDb();
  const product = db.products.find((p) => p.id === productId);
  const entry = product?.sizes.find((s) => s.size === size);
  if (!entry) throw new ApiError(404, 'This product or size doesn’t exist any more.');
  const alert = db.stockAlerts.find(
    (a) => a.productId === productId && a.size === size && !a.notifiedAt,
  );
  updateDb((current) => ({
    ...current,
    products: current.products.map((p) =>
      p.id === productId
        ? {
            ...p,
            sizes: p.sizes.map((s) => (s.size === size ? { ...s, stock: n } : s)),
            updatedAt: Date.now(),
          }
        : p,
    ),
  }));
  return { waiting: entry.stock === 0 && n > 0 && alert ? alert.waiting : 0 };
}

/** Tells everyone waiting for a size that it's back. */
export async function notifyWaiting({ productId, size }) {
  await wait(500);
  const db = getDb();
  const alert = db.stockAlerts.find(
    (a) => a.productId === productId && a.size === size && !a.notifiedAt,
  );
  if (!alert) throw new ApiError(404, 'No one is waiting for this size now.');
  const stock =
    db.products.find((p) => p.id === productId)?.sizes.find((s) => s.size === size)?.stock ?? 0;
  if (stock === 0) {
    throw new ApiError(
      409,
      'Add stock for this size first, so shoppers can buy it when they get the message.',
    );
  }
  updateDb((current) => ({
    ...current,
    stockAlerts: current.stockAlerts.map((a) =>
      a === alert || (a.productId === productId && a.size === size && !a.notifiedAt)
        ? { ...a, notifiedAt: Date.now(), notifiedBy: actor() }
        : a,
    ),
  }));
  return { notified: alert.waiting };
}

/* ---------- React Query hooks ---------- */

export const stockKeys = { all: ['stock'], list: (filters) => ['stock', 'list', filters] };

export const useStock = (filters) =>
  useQuery({
    queryKey: stockKeys.list(filters),
    queryFn: () => listStock(filters),
    placeholderData: keepPreviousData,
  });

function useStockMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stockKeys.all });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export const useSetSizeStock = () => useStockMutation(setSizeStock);
export const useNotifyWaiting = () => useStockMutation(notifyWaiting);
