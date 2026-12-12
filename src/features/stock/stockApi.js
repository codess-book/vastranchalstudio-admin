import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * Restocking: shoppers waiting for sold-out sizes, sizes running low and
 * sizes sold out. From the API:
 *   GET  /admin/stock?tab=waiting|low|out&page=
 *   PUT  /admin/products/:id/stock { size, stock }
 *   POST /admin/stock-alerts/notify { productId, size }
 * Shoppers ask to be told from the store's product page (coming with the
 * store). Telling them will send a WhatsApp message once WhatsApp is
 * connected; for now it marks them as told.
 */
/** Words in stock:tabs.<id>. */
export const STOCK_TABS = [{ id: 'waiting' }, { id: 'low' }, { id: 'out' }];

const ms = (iso) => (iso ? Date.parse(iso) : null);

export async function listStock({ tab = 'waiting', page = 1 } = {}) {
  const { data } = await apiClient.get('/admin/stock', { params: { tab, page } });
  return {
    ...data,
    items: data.items.map((r) => ({ ...r, lastAt: ms(r.lastAt) })),
    recent: data.recent.map((a) => ({ ...a, notifiedAt: ms(a.notifiedAt) })),
  };
}

/** Sets one size's stock. Returns how many shoppers are waiting for it, if it just came back. */
export async function setSizeStock({ productId, size, stock }) {
  const { data } = await apiClient.put(`/admin/products/${productId}/stock`, {
    size,
    stock: stock === '' ? Number.NaN : Number(stock),
  });
  return data;
}

/** Tells everyone waiting for a size that it's back. */
export async function notifyWaiting({ productId, size }) {
  const { data } = await apiClient.post('/admin/stock-alerts/notify', { productId, size });
  return data;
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
