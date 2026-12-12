import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LOW_STOCK } from '@/config/catalog';
import { env } from '@/config/env';
import { apiClient } from '@/services/api/apiClient';

/**
 * Products, from the API:
 *   GET    /admin/products?q=&category=&status=&stock=&page=
 *   GET    /admin/products/:id
 *   POST   /admin/products          PUT /admin/products/:id
 *   PATCH  /admin/products/:id/status
 *   POST   /admin/products/:id/duplicate
 *   DELETE /admin/products/:id
 *   GET    /admin/products/options  (live products, for pickers)
 * Times arrive as ISO text and are turned into ms, like the rest of the admin.
 */
/** Live, draft, hidden. Words in common:productStatus.<id>. */
export const PRODUCT_STATUSES = ['active', 'draft', 'hidden'];

/** The product's page on the customer website. */
export const storefrontLink = (slug) => `${env.storefrontUrl}/products/${slug}`;

/** "Plum Silk Saree!" -> "plum-silk-saree" (the backend uses the same rule). */
export const slugify = (text) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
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

const ms = (iso) => (iso ? Date.parse(iso) : null);
const withTimes = (p) => ({ ...p, createdAt: ms(p.createdAt), updatedAt: ms(p.updatedAt) });

export async function listProducts({
  q = '',
  category = '',
  status = '',
  stock = '',
  page = 1,
} = {}) {
  const { data } = await apiClient.get('/admin/products', {
    params: { q, category, status, stock, page },
  });
  return { ...data, items: data.items.map(withTimes) };
}

export async function getProduct(id) {
  const { data } = await apiClient.get(`/admin/products/${id}`);
  return withTimes(data);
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

/** Creates (id null) or updates a product. Returns { product, restocked: [{ size, waiting }] }. */
export async function saveProduct(id, input) {
  const body = Object.fromEntries(EDITABLE.map((key) => [key, input[key]]));
  body.images = (body.images ?? []).map(({ url, publicId, alt, width, height }) => ({
    url,
    publicId,
    alt: alt ?? '',
    width,
    height,
  }));
  const { data } = id
    ? await apiClient.put(`/admin/products/${id}`, body)
    : await apiClient.post('/admin/products', body);
  return { product: withTimes(data.product), restocked: data.restocked };
}

export async function setProductStatus(id, status) {
  await apiClient.patch(`/admin/products/${id}/status`, { status });
}

export async function duplicateProduct(id) {
  const { data } = await apiClient.post(`/admin/products/${id}/duplicate`);
  return withTimes(data);
}

/** Only products that were never ordered can be deleted; others are hidden instead. */
export async function deleteProduct(id) {
  await apiClient.delete(`/admin/products/${id}`);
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

/** Every live product, lightly: for pickers (banner links, reel tags). */
export async function listProductOptions() {
  const { data } = await apiClient.get('/admin/products/options');
  return data;
}

export const useProductOptions = () =>
  useQuery({ queryKey: ['products', 'options'], queryFn: listProductOptions });
