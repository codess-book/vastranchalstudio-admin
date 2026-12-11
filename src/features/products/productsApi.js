import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { categoryLabel, LOW_STOCK } from '@/config/catalog';
import { env } from '@/config/env';
import { getDb, updateDb } from '@/demo/db';
import { ApiError, paginate, wait } from '@/demo/http';

export { ApiError };

/**
 * Products. Mirrors the backend:
 *   GET    /admin/products?q=&category=&status=&stock=
 *   GET    /admin/products/:id
 *   POST   /admin/products          PUT /admin/products/:id
 *   PATCH  /admin/products/:id/status
 *   POST   /admin/products/:id/duplicate
 *   DELETE /admin/products/:id
 */
export const PRODUCT_STATUS = {
  active: { label: 'Live', help: 'Shoppers can see and buy it.' },
  draft: { label: 'Draft', help: 'Only your team sees it. Finish it, then make it live.' },
  hidden: {
    label: 'Hidden',
    help: 'Taken off the website. Orders already placed are not affected.',
  },
};

/** The product's page on the customer website. */
export const storefrontLink = (slug) => `${env.storefrontUrl}/products/${slug}`;

/** "Plum Silk Saree!" -> "plum-silk-saree" */
export const slugify = (text) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

export function stockSummary(product) {
  const total = product.sizes.reduce((sum, s) => sum + s.stock, 0);
  const out = product.sizes.filter((s) => s.stock === 0).map((s) => s.size);
  const low = product.sizes.filter((s) => s.stock > 0 && s.stock <= LOW_STOCK).map((s) => s.size);
  return { total, out, low, allOut: total === 0 };
}

function soldSince(db, productId, since) {
  let units = 0;
  for (const order of db.orders) {
    if (order.placedAt < since || order.status === 'cancelled') continue;
    for (const item of order.items) if (item.productId === productId) units += item.quantity;
  }
  return units;
}

export async function listProducts({
  q = '',
  category = '',
  status = '',
  stock = '',
  page = 1,
} = {}) {
  await wait();
  const db = getDb();
  const monthAgo = Date.now() - 30 * 86_400_000;
  const all = db.products.map((product) => {
    const summary = stockSummary(product);
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      categoryLabel: categoryLabel(product.category),
      image: product.images[0]?.url ?? null,
      price: product.price,
      mrp: product.mrp,
      status: product.status,
      sizes: product.sizes,
      stock: summary,
      sold30: soldSince(db, product.id, monthAgo),
      updatedAt: product.updatedAt,
    };
  });

  const needle = q.trim().toLowerCase();
  const matchesSearch = (p) =>
    !needle || p.name.toLowerCase().includes(needle) || p.slug.includes(needle);
  const matchesStock = (p) =>
    !stock ||
    (stock === 'low' && p.stock.low.length > 0) ||
    (stock === 'out' && p.stock.out.length > 0);
  const base = all.filter((p) => matchesSearch(p) && (!category || p.category === category));

  // Counts for the status tabs ignore the status filter itself.
  const counts = {
    all: base.length,
    active: base.filter((p) => p.status === 'active').length,
    draft: base.filter((p) => p.status === 'draft').length,
    hidden: base.filter((p) => p.status === 'hidden').length,
  };

  return {
    ...paginate(
      base
        .filter((p) => (!status || p.status === status) && matchesStock(p))
        .sort((a, b) => b.updatedAt - a.updatedAt),
      page,
    ),
    counts,
    total: db.products.length,
  };
}

export async function getProduct(id) {
  await wait(150);
  const db = getDb();
  const product = db.products.find((p) => p.id === id);
  if (!product) throw new ApiError(404, 'This product doesn’t exist any more.');
  return {
    ...product,
    orderCount: db.orders.filter((o) => o.items.some((i) => i.productId === id)).length,
    waiting: db.stockAlerts.filter((a) => a.productId === id && !a.notifiedAt),
  };
}

const EDITABLE = [
  'name',
  'slug',
  'category',
  'status',
  'images',
  'price',
  'mrp',
  'sizes',
  'colors',
  'badge',
  'bestseller',
  'description',
  'specs',
];

/** Creates (id null) or updates a product. Returns the saved product and any restocked sizes. */
export async function saveProduct(id, input) {
  await wait(400);
  const db = getDb();
  const data = Object.fromEntries(EDITABLE.map((key) => [key, input[key]]));
  data.slug = slugify(data.slug || data.name);
  if (db.products.some((p) => p.slug === data.slug && p.id !== id)) {
    throw new ApiError(409, 'Another product already uses this web address.', 'slug');
  }

  const now = Date.now();
  const existing = id ? db.products.find((p) => p.id === id) : null;
  if (id && !existing) throw new ApiError(404, 'This product doesn’t exist any more.');

  const saved = existing
    ? { ...existing, ...data, updatedAt: now }
    : {
        ...data,
        id: `p${now.toString(36)}`,
        createdAt: now,
        updatedAt: now,
      };

  // Sizes that were sold out and now have stock, with shoppers waiting.
  const restocked = existing
    ? db.stockAlerts.filter((alert) => {
        if (alert.productId !== saved.id || alert.notifiedAt) return false;
        const before = existing.sizes.find((s) => s.size === alert.size)?.stock ?? 0;
        const after = saved.sizes.find((s) => s.size === alert.size)?.stock ?? 0;
        return before === 0 && after > 0;
      })
    : [];

  updateDb((current) => ({
    ...current,
    products: existing
      ? current.products.map((p) => (p.id === id ? saved : p))
      : [saved, ...current.products],
  }));
  return { product: saved, restocked };
}

export async function setProductStatus(id, status) {
  await wait(200);
  updateDb((db) => ({
    ...db,
    products: db.products.map((p) => (p.id === id ? { ...p, status, updatedAt: Date.now() } : p)),
  }));
}

export async function duplicateProduct(id) {
  await wait(300);
  const db = getDb();
  const source = db.products.find((p) => p.id === id);
  if (!source) throw new ApiError(404, 'This product doesn’t exist any more.');
  let slug = `${source.slug}-copy`;
  for (let n = 2; db.products.some((p) => p.slug === slug); n += 1)
    slug = `${source.slug}-copy-${n}`;
  const now = Date.now();
  const copy = {
    ...structuredClone(source),
    id: `p${now.toString(36)}`,
    name: `${source.name} (copy)`,
    slug,
    status: 'draft',
    sizes: source.sizes.map((s) => ({ ...s, stock: 0 })),
    createdAt: now,
    updatedAt: now,
  };
  updateDb((current) => ({ ...current, products: [copy, ...current.products] }));
  return copy;
}

/** Only products that were never ordered can be deleted; others are hidden instead. */
export async function deleteProduct(id) {
  await wait(300);
  const db = getDb();
  if (db.orders.some((o) => o.items.some((i) => i.productId === id))) {
    throw new ApiError(
      409,
      'This product is in past orders, so it can’t be deleted. Hide it instead.',
    );
  }
  updateDb((current) => ({
    ...current,
    products: current.products.filter((p) => p.id !== id),
    stockAlerts: current.stockAlerts.filter((a) => a.productId !== id),
  }));
}

/* ---------- React Query hooks ---------- */

export const productKeys = {
  all: ['products'],
  list: (filters) => ['products', 'list', filters],
  detail: (id) => ['products', 'detail', id],
};

export const useProducts = (filters) =>
  useQuery({
    queryKey: productKeys.list(filters),
    queryFn: () => listProducts(filters),
    placeholderData: keepPreviousData,
  });

export const useProduct = (id) =>
  useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => getProduct(id),
    enabled: Boolean(id),
    retry: (count, error) => error?.status !== 404 && count < 2,
  });

function useProductMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export const useSaveProduct = () => useProductMutation(({ id, data }) => saveProduct(id, data));
export const useSetProductStatus = () =>
  useProductMutation(({ id, status }) => setProductStatus(id, status));
export const useDuplicateProduct = () => useProductMutation((id) => duplicateProduct(id));
export const useDeleteProduct = () => useProductMutation((id) => deleteProduct(id));

/**
 * Every live product, lightly: for pickers (banner links, reel tags).
 *   GET /admin/products/options
 */
export async function listProductOptions() {
  await wait(150);
  return getDb()
    .products.filter((p) => p.status === 'active')
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: categoryLabel(p.category),
      image: p.images[0]?.url ?? null,
      price: p.price,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const useProductOptions = () =>
  useQuery({ queryKey: ['products', 'options'], queryFn: listProductOptions });
