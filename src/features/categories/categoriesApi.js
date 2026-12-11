import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SIZE_SETS } from '@/config/catalog';
import { updateContent, getContent } from '@/demo/content';
import { getDb } from '@/demo/db';
import { ApiError, wait } from '@/demo/http';
import { slugify } from '@/features/products/productsApi';

/**
 * Categories. Mirrors the backend:
 *   GET    /admin/categories
 *   GET    /admin/categories/:id
 *   POST   /admin/categories            (new)
 *   PUT    /admin/categories/:id        (edit; the web address can't change)
 *   POST   /admin/categories/:id/move   { by: -1 | 1 }
 *   DELETE /admin/categories/:id        (only when no product uses it)
 *
 * The storefront menu, the moving category names and "Shop by category"
 * on the home page are all built from this list, in this order.
 */
export const GROUPS = ['Ethnic', 'Western'];
/** "Shop by category" on the home page has room for six arches. */
export const HOME_LIMIT = 6;

const productCounts = () => {
  const counts = new Map();
  for (const p of getDb().products) {
    const c = counts.get(p.category) ?? { all: 0, live: 0 };
    c.all += 1;
    if (p.status === 'active') c.live += 1;
    counts.set(p.category, c);
  }
  return counts;
};

const withCounts = (category, counts) => ({
  ...category,
  products: counts.get(category.id) ?? { all: 0, live: 0 },
});

export async function listCategories() {
  await wait(200);
  const counts = productCounts();
  return getContent().categories.map((c) => withCounts(c, counts));
}

export async function getCategory(id) {
  await wait(150);
  const category = getContent().categories.find((c) => c.id === id);
  if (!category) throw new ApiError(404, 'This category doesn’t exist.');
  return withCounts(category, productCounts());
}

function check(body, categories, id) {
  const label = body.label?.trim();
  if (!label) throw new ApiError(422, 'Give the category a name.', 'label');
  if (label.length > 40) throw new ApiError(422, 'Keep the name under 40 letters.', 'label');
  if (categories.some((c) => c.id !== id && c.label.toLowerCase() === label.toLowerCase())) {
    throw new ApiError(409, `There’s already a category called “${label}”.`, 'label');
  }
  if (!GROUPS.includes(body.group)) throw new ApiError(422, 'Choose Ethnic or Western.', 'group');
  if (!SIZE_SETS[body.sizeSet]) throw new ApiError(422, 'Choose the usual sizes.', 'sizeSet');
  const onHome = categories.filter((c) => c.onHome && c.id !== id).length;
  if (body.onHome && body.visible && onHome >= HOME_LIMIT) {
    throw new ApiError(
      409,
      `The home page has room for ${HOME_LIMIT} categories, and ${HOME_LIMIT} are already there. Take one off first.`,
      'onHome',
    );
  }
  if (body.onHome && !body.cover) {
    throw new ApiError(422, 'Add a cover photo to show it on the home page.', 'cover');
  }
  return label;
}

const clean = (body, label) => ({
  label,
  group: body.group,
  sizeSet: body.sizeSet,
  description: body.description?.trim() ?? '',
  cover: body.cover ?? null,
  visible: Boolean(body.visible),
  // A hidden category can't be on the home page.
  onHome: Boolean(body.onHome && body.visible),
  sizeChart: cleanChart(body.sizeChart),
});

/** Measurements become numbers; empty or unreadable boxes stay empty. Blank rows are dropped. */
function cleanChart(chart) {
  if (!chart) return { note: '', tables: [] };
  const number = (v) => {
    const n = Number(String(v).trim());
    return String(v).trim() === '' || Number.isNaN(n) ? '' : n;
  };
  return {
    note: chart.note?.trim() ?? '',
    tables: (chart.tables ?? []).map((t) => ({
      title: t.title.trim() || 'Size chart',
      columns: t.columns.map((c) => c.trim()),
      rows: t.rows
        .filter((row) => String(row[0]).trim())
        .map(([size, ...cells]) => [String(size).trim(), ...cells.map(number)]),
    })),
  };
}

/** Saves a category. id null makes a new one, placed last in its group. */
export async function saveCategory(id, body) {
  await wait(400);
  const { categories } = getContent();
  const label = check(body, categories, id);
  if (id) {
    if (!categories.some((c) => c.id === id)) {
      throw new ApiError(404, 'This category doesn’t exist.');
    }
    updateContent((c) => ({
      ...c,
      categories: c.categories.map((cat) =>
        cat.id === id ? { ...cat, ...clean(body, label) } : cat,
      ),
    }));
    return { id };
  }

  const slug = slugify(body.id || label);
  if (!slug) throw new ApiError(422, 'Choose a web address.', 'id');
  if (categories.some((c) => c.id === slug)) {
    throw new ApiError(409, `The address /collections/${slug} is already used.`, 'id');
  }
  const created = { id: slug, ...clean(body, label) };
  updateContent((c) => {
    // After the last category of the same group, so the menu stays grouped.
    const lastOfGroup = c.categories.findLastIndex((cat) => cat.group === created.group);
    const next = [...c.categories];
    next.splice(lastOfGroup + 1, 0, created);
    return { ...c, categories: next };
  });
  return { id: slug };
}

/** Moves a category one place up (-1) or down (1) within its group. */
export async function moveCategory(id, by) {
  await wait(150);
  updateContent((c) => {
    const list = [...c.categories];
    const from = list.findIndex((cat) => cat.id === id);
    if (from < 0) return c;
    // The neighbour in the same group, skipping the other group.
    let to = from + by;
    while (list[to] && list[to].group !== list[from].group) to += by;
    if (!list[to]) return c;
    [list[from], list[to]] = [list[to], list[from]];
    return { ...c, categories: list };
  });
}

export async function deleteCategory(id) {
  await wait(300);
  const count = productCounts().get(id)?.all ?? 0;
  if (count > 0) {
    throw new ApiError(
      409,
      `${count} ${count === 1 ? 'product is' : 'products are'} in this category. Move them to another category first, or hide the category instead.`,
    );
  }
  updateContent((c) => ({ ...c, categories: c.categories.filter((cat) => cat.id !== id) }));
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
