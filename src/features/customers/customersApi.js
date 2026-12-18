import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { actorName } from '@/features/orders/ordersApi';
import i18n from '@/i18n';
import { apiClient } from '@/services/api/apiClient';
import { toCsv } from './customerRules';

/**
 * Customers, on the admin API (people who handle customers):
 *   GET   /admin/customers?tab=&q=&sort=&page=
 *   GET   /admin/customers/export?tab=&q=&sort=    (owner only: CSV rows)
 *   GET   /admin/customers/:id
 *   POST  /admin/customers/:id/notes   { text }
 *   PUT   /admin/customers/:id/cod     { allowed, reason }
 *
 * Money (what someone has spent) only comes for people who may see sales
 * figures; for staff the backend leaves it out. Times arrive as ISO text and
 * are turned into ms, like the rest of the admin.
 */
const ms = (iso) => (iso ? Date.parse(iso) : null);
const t = (key) => i18n.t(key);

const toRow = (c) => ({
  ...c,
  joinedAt: ms(c.joinedAt),
  firstOrderAt: ms(c.firstOrderAt),
  lastOrderAt: ms(c.lastOrderAt),
});

const toNote = (n) => ({ ...n, at: ms(n.at), by: actorName(n.by, t) });

const toCustomer = (c) => ({
  ...c,
  joinedAt: ms(c.joinedAt),
  now: ms(c.now),
  notes: c.notes.map(toNote),
  codOff: c.codOff && { ...c.codOff, at: ms(c.codOff.at), by: actorName(c.codOff.by, t) },
  stats: {
    ...c.stats,
    firstOrderAt: ms(c.stats.firstOrderAt),
    lastOrderAt: ms(c.stats.lastOrderAt),
  },
  orders: c.orders.map((o) => ({ ...o, placedAt: ms(o.placedAt) })),
});

const params = ({ tab, q, sort, page }) => ({
  tab: tab || undefined,
  q: q || undefined,
  sort: sort || undefined,
  page: page || undefined,
});

export async function listCustomers(filters = {}) {
  const { data } = await apiClient.get('/admin/customers', { params: params(filters) });
  return { ...data, now: ms(data.now), items: data.items.map(toRow) };
}

/** The whole filtered list as a CSV file (Excel / Google Sheets). Owner only. */
export async function exportCustomers(filters = {}) {
  const { data } = await apiClient.get('/admin/customers/export', {
    params: params({ ...filters, page: undefined }),
  });
  return toCsv(data.rows);
}

export async function getCustomer(id) {
  const { data } = await apiClient.get(`/admin/customers/${encodeURIComponent(id)}`);
  return toCustomer(data);
}

export async function addCustomerNote(id, text) {
  const { data } = await apiClient.post(`/admin/customers/${encodeURIComponent(id)}/notes`, {
    text: text.trim(),
  });
  return toNote(data);
}

/** Turn cash on delivery off (with a reason) or back on. Checkout reads this. */
export async function setCod(id, { allowed, reason }) {
  const { data } = await apiClient.put(`/admin/customers/${encodeURIComponent(id)}/cod`, {
    allowed,
    reason: allowed ? undefined : reason,
  });
  return data;
}

/* ---------- React Query hooks ---------- */

export const customerKeys = {
  all: ['customers'],
  list: (filters) => ['customers', 'list', filters],
  detail: (id) => ['customers', 'detail', id],
};

export const useCustomers = (filters) =>
  useQuery({
    queryKey: customerKeys.list(filters),
    queryFn: () => listCustomers(filters),
    placeholderData: keepPreviousData,
  });

export const useCustomer = (id) =>
  useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => getCustomer(id),
    retry: (count, error) => error?.status !== 404 && count < 2,
  });

function useCustomerMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.all });
      // Order pages show the customer's cash-on-delivery status too.
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export const useAddCustomerNote = () =>
  useCustomerMutation(({ id, text }) => addCustomerNote(id, text));
export const useSetCod = () => useCustomerMutation(({ id, ...body }) => setCod(id, body));
export const useExportCustomers = () => useMutation({ mutationFn: exportCustomers });
