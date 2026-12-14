import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { categoryLabel } from '@/config/catalog';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { getDb, updateDb } from '@/demo/db';
import { actor, paginate, wait, fail } from '@/demo/http';
import { sessionStore } from '@/features/auth/session';
import { loadSettings } from '@/features/settings/settingsApi';
import {
  COD_OFF_REASONS,
  CUSTOMER_SORTS,
  CUSTOMER_TABS,
  NEW_WITHIN_DAYS,
  QUIET_AFTER_DAYS,
  toCsv,
} from './customerRules';

/**
 * Customers. Mirrors the backend:
 *   GET   /admin/customers?tab=&q=&sort=&page=
 *   GET   /admin/customers/export?tab=&q=&sort=    (owner only, CSV)
 *   GET   /admin/customers/:id
 *   POST  /admin/customers/:id/notes   { text }
 *   PUT   /admin/customers/:id/cod     { allowed, reason }
 *
 * Money (what someone has spent) only goes to people who may see sales
 * figures; for staff the backend leaves it out, and so does this.
 */
const DAY = 86_400_000;

const currentUser = () => sessionStore.get().user;
const seesMoney = () => can(currentUser(), P.REPORTS);

/** One customer's history in numbers. Cancelled orders and refunds don't count as spent. */
export function summarize(orders) {
  const kept = orders.filter((o) => o.status !== 'cancelled');
  const refunded = orders.reduce(
    (sum, o) => sum + (o.returnRequest?.refund ? o.returnRequest.refundAmount : 0),
    0,
  );
  const placed = orders.map((o) => o.placedAt);
  return {
    orders: kept.length,
    cancelled: orders.length - kept.length,
    returns: orders.filter((o) => o.returnRequest && o.returnRequest.status !== 'rejected').length,
    spent: kept.reduce((sum, o) => sum + o.total, 0) - refunded,
    firstOrderAt: placed.length ? Math.min(...placed) : null,
    lastOrderAt: placed.length ? Math.max(...placed) : null,
  };
}

const ordersByCustomer = (db) => {
  const map = new Map();
  for (const order of db.orders) {
    if (!map.has(order.customerId)) map.set(order.customerId, []);
    map.get(order.customerId).push(order);
  }
  return map;
};

// "Top" customers spend at least this much (Settings → Customers); read before each request.
let topSpend = 30_000;
const readRules = async () => {
  topSpend = (await loadSettings()).customers.topSpend;
};

const tagsFor = (customer, stats, now) => ({
  isNew: customer.createdAt >= now - NEW_WITHIN_DAYS * DAY,
  isRepeat: stats.orders >= 2,
  isTop: stats.spent >= topSpend,
  isQuiet: stats.lastOrderAt !== null && stats.lastOrderAt < now - QUIET_AFTER_DAYS * DAY,
});

const IN_TAB = {
  '': () => true,
  new: (c) => c.isNew,
  repeat: (c) => c.isRepeat,
  top: (c) => c.isTop,
  quiet: (c) => c.isQuiet,
};

const SORTERS = {
  recent: (a, b) => (b.lastOrderAt ?? 0) - (a.lastOrderAt ?? 0),
  joined: (a, b) => b.joinedAt - a.joinedAt,
  orders: (a, b) => b.orders - a.orders || (b.lastOrderAt ?? 0) - (a.lastOrderAt ?? 0),
  spent: (a, b) => b.spent - a.spent,
};

const matchesSearch = (c, needle) => {
  if (!needle) return true;
  const digits = needle.replace(/\D/g, '');
  return (
    c.name.toLowerCase().includes(needle) ||
    c.email.toLowerCase().includes(needle) ||
    (digits.length >= 4 && c.phone.includes(digits))
  );
};

/** Every customer as a row, filtered and sorted, plus how many are in each tab. */
function rows({ tab = '', q = '', sort = 'recent' } = {}) {
  const db = getDb();
  const now = Date.now();
  const money = seesMoney();
  // Staff can't pick the money tab or sort, even by editing the address bar.
  const allowed = (list, id) => list.some((x) => x.id === id && (money || !x.money));
  const safeTab = allowed(CUSTOMER_TABS, tab) ? tab : '';
  const safeSort = allowed(CUSTOMER_SORTS, sort) ? sort : 'recent';

  const history = ordersByCustomer(db);
  const all = db.customers.map((customer) => {
    const stats = summarize(history.get(customer.id) ?? []);
    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      city: customer.address.city,
      state: customer.address.state,
      joinedAt: customer.createdAt,
      codOff: Boolean(customer.codOff),
      ...stats,
      ...tagsFor(customer, stats, now),
    };
  });

  const needle = q.trim().toLowerCase();
  const searched = all.filter((c) => matchesSearch(c, needle));
  const counts = Object.fromEntries(
    CUSTOMER_TABS.filter((t) => money || !t.money).map((t) => [
      t.id || 'all',
      searched.filter(IN_TAB[t.id]).length,
    ]),
  );
  const items = searched.filter(IN_TAB[safeTab]).sort(SORTERS[safeSort]);
  const strip = ({ spent, ...rest }) => (money ? { ...rest, spent } : rest);
  return { items: items.map(strip), counts, tab: safeTab, sort: safeSort, now };
}

export async function listCustomers(filters) {
  await Promise.all([wait(), readRules()]);
  const result = rows(filters);
  return { ...result, ...paginate(result.items, filters?.page) };
}

/** The same list as a CSV file. Owner only: it's everyone's phone number in one place. */
export async function exportCustomers(filters) {
  await Promise.all([wait(400), readRules()]);
  if (!can(currentUser(), P.CUSTOMERS_EXPORT)) {
    throw fail(403, 'CUSTOMERS_EXPORT_OWNER_ONLY');
  }
  const { items } = rows(filters);
  const date = (ms) => (ms ? new Date(ms).toISOString().slice(0, 10) : '');
  return toCsv([
    [
      'Name',
      'Phone (India)',
      'Email',
      'City',
      'State',
      'Orders',
      'Spent (₹)',
      'Last order',
      'Joined',
    ],
    ...items.map((c) => [
      c.name,
      c.phone,
      c.email,
      c.city,
      c.state,
      c.orders,
      c.spent,
      date(c.lastOrderAt),
      date(c.joinedAt),
    ]),
  ]);
}

/** The n most common values, most common first: [{ value, count }]. */
const mostCommon = (values, n) =>
  [...values.reduce((map, v) => map.set(v, (map.get(v) ?? 0) + 1), new Map())]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([value, count]) => ({ value, count }));

export async function getCustomer(id) {
  await Promise.all([wait(150), readRules()]);
  const db = getDb();
  const customer = db.customers.find((c) => c.id === id);
  if (!customer) throw fail(404, 'CUSTOMER_NOT_FOUND');
  const now = Date.now();
  const orders = db.orders
    .filter((o) => o.customerId === id)
    .sort((a, b) => b.placedAt - a.placedAt);
  const stats = summarize(orders);
  const money = seesMoney();
  const products = new Map(db.products.map((p) => [p.id, p]));

  // What they buy, so support can suggest a size or a new arrival.
  const pieces = orders
    .filter((o) => o.status !== 'cancelled')
    .flatMap((o) => o.items.flatMap((item) => Array(item.quantity).fill(item)));
  const sizes = mostCommon(
    pieces.map((p) => p.size).filter((size) => size !== 'Free Size'),
    2,
  );
  const categories = mostCommon(
    pieces.map((p) => categoryLabel(products.get(p.productId)?.category)),
    3,
  );

  // Every address they've used, most used first.
  const addresses = mostCommon(
    orders.map((o) =>
      JSON.stringify({
        line: o.address.line,
        city: o.address.city,
        state: o.address.state,
        pincode: o.address.pincode,
      }),
    ),
    5,
  ).map(({ value, count }) => ({ ...JSON.parse(value), count }));

  const { spent, ...rest } = stats;
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    joinedAt: customer.createdAt,
    notes: customer.notes ?? [],
    codOff: customer.codOff ?? null,
    stats: money
      ? { ...rest, spent, average: stats.orders ? Math.round(spent / stats.orders) : 0 }
      : rest,
    ...tagsFor(customer, stats, now),
    sizes,
    categories,
    addresses: addresses.length ? addresses : [{ ...customer.address, count: 0 }],
    orders: orders.map((o) => ({
      id: o.id,
      number: o.number,
      placedAt: o.placedAt,
      status: o.status,
      total: o.total,
      paymentMethod: o.paymentMethod,
      units: o.items.reduce((sum, i) => sum + i.quantity, 0),
      image: products.get(o.items[0]?.productId)?.images[0]?.url ?? null,
      return: o.returnRequest && { id: o.returnRequest.id, status: o.returnRequest.status },
    })),
    now,
  };
}

const updateCustomer = (id, change) => {
  let found = false;
  updateDb((db) => ({
    ...db,
    customers: db.customers.map((c) => {
      if (c.id !== id) return c;
      found = true;
      return { ...c, ...change(c) };
    }),
  }));
  if (!found) throw fail(404, 'CUSTOMER_NOT_FOUND');
};

export async function addCustomerNote(id, text) {
  await wait(200);
  const note = { text: text.trim(), at: Date.now(), by: actor() };
  if (!note.text) throw fail(422, 'NOTE_EMPTY', { field: 'text' });
  updateCustomer(id, (c) => ({ notes: [...(c.notes ?? []), note] }));
  return note;
}

/** Turn cash on delivery off (with a reason) or back on. Checkout reads this. */
export async function setCod(id, { allowed, reason }) {
  await wait(250);
  if (!allowed && !COD_OFF_REASONS.includes(reason))
    throw fail(422, 'REASON_REQUIRED', { field: 'reason' });
  updateCustomer(id, () => ({
    codOff: allowed ? null : { reason, by: actor(), at: Date.now() },
  }));
  return { allowed };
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
  useQuery({ queryKey: customerKeys.detail(id), queryFn: () => getCustomer(id) });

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
