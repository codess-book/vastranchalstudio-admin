import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * Categories, from the API:
 *   GET    /admin/categories            (anyone on the team: names show everywhere)
 *   GET    /admin/categories/:id
 *   POST   /admin/categories            (new)
 *   PUT    /admin/categories/:id        (edit; the web address can't change)
 *   POST   /admin/categories/:id/move   { by: -1 | 1 }
 *   DELETE /admin/categories/:id        (only when no product uses it)
 *
 * The storefront menu, the moving category names and "Shop by category"
 * on the home page are all built from this list, in this order.
 * Category: { id (its web address), label, group, sizeSet, description,
 *   cover, visible, onHome, sizeChart, products: { all, live } }
 */
export const GROUPS = ['Ethnic', 'Western', 'Bags'];
/** "Shop by category" on the home page has room for six arches. */
export const HOME_LIMIT = 8;

export async function listCategories() {
  const { data } = await apiClient.get('/admin/categories');
  return data;
}

export async function getCategory(id) {
  const { data } = await apiClient.get(`/admin/categories/${encodeURIComponent(id)}`);
  return data;
}

/** What the API takes: the form's fields, without the read-only ones. */
const body = (input) => ({
  label: input.label,
  group: input.group,
  sizeSet: input.sizeSet,
  description: input.description ?? '',
  cover: input.cover ?? null,
  visible: Boolean(input.visible),
  onHome: Boolean(input.onHome),
  sizeChart: input.sizeChart ?? { note: '', tables: [] },
});

/** Saves a category. id null makes a new one, placed last in its group. */
export async function saveCategory(id, input) {
  const { data } = id
    ? await apiClient.put(`/admin/categories/${encodeURIComponent(id)}`, body(input))
    : await apiClient.post('/admin/categories', { ...body(input), id: input.id ?? '' });
  return { id: data.id };
}

/** Moves a category one place up (-1) or down (1) within its group. */
export async function moveCategory(id, by) {
  await apiClient.post(`/admin/categories/${encodeURIComponent(id)}/move`, { by });
}

export async function deleteCategory(id) {
  await apiClient.delete(`/admin/categories/${encodeURIComponent(id)}`);
}

/* ---------- React Query hooks ---------- */

export const categoryKeys = {
  all: ['categories'],
  list: () => ['categories', 'list'],
  detail: (id) => ['categories', 'detail', id],
};

export const useCategories = () =>
  useQuery({ queryKey: categoryKeys.list(), queryFn: listCategories });

export const useCategory = (id) =>
  useQuery({ queryKey: categoryKeys.detail(id), queryFn: () => getCategory(id), enabled: !!id });

function useCategoryMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      // Product lists show category names.
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export const useSaveCategory = () =>
  useCategoryMutation(({ isNew, ...body }) => saveCategory(isNew ? null : body.id, body));
export const useMoveCategory = () => useCategoryMutation(({ id, by }) => moveCategory(id, by));
export const useDeleteCategory = () => useCategoryMutation((id) => deleteCategory(id));
