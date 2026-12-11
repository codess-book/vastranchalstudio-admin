import { Download, Users } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { CustomerTags } from '@/components/customers/CustomerTags';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { usePageParam } from '@/lib/usePageParam';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { SearchBox } from '@/components/ui/SearchBox';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';
import { CUSTOMER_SORTS, CUSTOMER_TABS } from '@/features/customers/customerRules';
import { useCustomers, useExportCustomers } from '@/features/customers/customersApi';
import { useSettings } from '@/features/settings/settingsApi';
import { cn } from '@/utils/cn';
import { formatPrice, timeAgo } from '@/utils/format';

const shortDate = (ms) =>
  new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const EMPTY = {
  new: 'No one new in the last 30 days.',
  repeat: 'No repeat customers yet.',
  top: 'No top customers yet.',
  quiet: 'Everyone has ordered recently.',
};

function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  URL.revokeObjectURL(url);
}

function ListSkeleton() {
  return (
    <div className="space-y-px border border-line bg-white">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ml-auto h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function CustomersPage() {
  const { user } = useAdminAuth();
  const money = can(user, P.REPORTS);
  const mayExport = can(user, P.CUSTOMERS_EXPORT);
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const filters = {
    tab: params.get('tab') ?? '',
    q: params.get('q') ?? '',
    sort: params.get('sort') ?? 'recent',
    page,
  };
  const { data, isPending, isFetching, isPlaceholderData } = useCustomers(filters);
  const settings = useSettings().data;
  const exporter = useExportCustomers();

  const tabs = CUSTOMER_TABS.filter((t) => money || !t.money);
  const sorts = CUSTOMER_SORTS.filter((s) => money || !s.money);
  const tab = data?.tab ?? filters.tab;
  const activeTab = tabs.find((t) => t.id === tab);
  const items = data?.items ?? [];

  const setFilter = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('page');
        if (value && !(key === 'sort' && value === 'recent')) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === 'q' },
    );

  const runExport = () =>
    // The download is the whole filtered list, not just this page.
    exporter.mutate(
      { ...filters, page: undefined },
      {
        onSuccess: (csv) => {
          download(csv, `vastranchal-customers-${new Date().toISOString().slice(0, 10)}.csv`);
          toast.success('Customer list downloaded');
        },
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone who has an account or has ordered. Open someone to see their orders, sizes and notes."
        actions={
          mayExport && (
            <Button variant="outline" onClick={runExport} loading={exporter.isPending}>
              <Download className="size-4" /> Download list
            </Button>
          )
        }
      />

      <QueueTabs
        label="Customer group"
        tabs={tabs}
        value={tab}
        onChange={(id) => setFilter('tab', id)}
        counts={data?.counts}
      />
      {activeTab?.help && (typeof activeTab.help === 'string' || settings) && (
        <p className="-mt-1 mb-4 text-xs text-muted">
          {typeof activeTab.help === 'function' ? activeTab.help(settings) : activeTab.help}.
        </p>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox
          value={filters.q}
          onChange={(q) => setFilter('q', q)}
          placeholder="Name, phone or email"
          label="Search customers"
        />
        <Select
          aria-label="Sort"
          value={data?.sort ?? filters.sort}
          onChange={(e) => setFilter('sort', e.target.value)}
          className="sm:w-60"
        >
          {sorts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>

      {isPending ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<Users />}
            title={filters.q ? 'No one matches that search' : (EMPTY[tab] ?? 'No customers yet')}
            description={
              filters.q
                ? 'Check the spelling, or try the last 4 digits of their phone number.'
                : 'Customers show up here when they sign up or order on the website.'
            }
          />
        </div>
      ) : (
        <div
          className={cn(
            'border border-line bg-white shadow-card transition-opacity',
            isPlaceholderData && isFetching && 'opacity-60',
          )}
        >
          {/* Wide screens */}
          <table className="hidden w-full text-sm lg:table">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="px-5 py-2.5 font-medium">Customer</th>
                <th className="px-3 py-2.5 font-medium">Phone</th>
                <th className="px-3 py-2.5 font-medium">City</th>
                <th className="px-3 py-2.5 text-right font-medium">Orders</th>
                {money && <th className="px-3 py-2.5 text-right font-medium">Spent</th>}
                <th className="px-3 py-2.5 font-medium">Last order</th>
                <th className="px-5 py-2.5 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((c) => (
                <tr key={c.id} className="relative hover:bg-cream/50">
                  <td className="px-5 py-3">
                    <Link
                      to={`/customers/${c.id}`}
                      className="font-medium text-ink after:absolute after:inset-0 hover:text-gold-dark hover:underline"
                    >
                      {c.name}
                    </Link>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted">{c.email}</span>
                      <CustomerTags customer={c} showMoney={money} />
                    </span>
                  </td>
                  <td className="px-3 py-3 text-ink tabular-nums">+91 {c.phone}</td>
                  <td className="px-3 py-3 text-muted">{c.city}</td>
                  <td className="px-3 py-3 text-right text-ink tabular-nums">
                    {c.orders}
                    {c.returns > 0 && (
                      <span className="block text-xs text-muted">
                        {c.returns} {c.returns === 1 ? 'return' : 'returns'}
                      </span>
                    )}
                  </td>
                  {money && (
                    <td className="px-3 py-3 text-right font-medium text-ink tabular-nums">
                      {formatPrice(c.spent)}
                    </td>
                  )}
                  <td className="px-3 py-3 text-muted">
                    {c.lastOrderAt ? timeAgo(c.lastOrderAt, data.now) : 'Not yet'}
                  </td>
                  <td className="px-5 py-3 text-muted">{shortDate(c.joinedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phones and tablets */}
          <ul className="divide-y divide-line lg:hidden">
            {items.map((c) => (
              <li key={c.id}>
                <Link to={`/customers/${c.id}`} className="block p-4 hover:bg-cream/50">
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">{c.name}</span>
                      <span className="block text-xs text-muted">
                        +91 {c.phone} · {c.city}
                      </span>
                    </span>
                    {money && (
                      <span className="shrink-0 font-medium text-ink tabular-nums">
                        {formatPrice(c.spent)}
                      </span>
                    )}
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
                    <span>
                      {c.orders} {c.orders === 1 ? 'order' : 'orders'}
                      {c.lastOrderAt && ` · last ${timeAgo(c.lastOrderAt, data.now)}`}
                    </span>
                    <CustomerTags customer={c} showMoney={money} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination
            pagination={data.pagination}
            onPageChange={setPage}
            noun={['customer', 'customers']}
          />
        </div>
      )}
    </>
  );
}
