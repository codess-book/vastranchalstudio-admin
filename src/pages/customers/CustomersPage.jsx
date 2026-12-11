import { Download, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
import {
  CUSTOMER_SORTS,
  CUSTOMER_TABS,
  NEW_WITHIN_DAYS,
  QUIET_AFTER_DAYS,
} from '@/features/customers/customerRules';
import { useCustomers, useExportCustomers } from '@/features/customers/customersApi';
import { useSettings } from '@/features/settings/settingsApi';
import { cn } from '@/utils/cn';
import { formatDate, formatPrice, timeAgo } from '@/utils/format';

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
  const { t } = useTranslation('customers');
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

  const tabs = CUSTOMER_TABS.filter((x) => money || !x.money).map((x) => ({
    id: x.id,
    label: t(`tabs.${x.id || 'all'}`),
  }));
  const sorts = CUSTOMER_SORTS.filter((s) => money || !s.money);
  const tab = data?.tab ?? filters.tab;
  // The top-spend amount is a store setting (Settings → Customers).
  const help =
    tab === 'top'
      ? settings && t('help.top', { amount: formatPrice(settings.customers.topSpend) })
      : tab && t(`help.${tab}`, { days: tab === 'new' ? NEW_WITHIN_DAYS : QUIET_AFTER_DAYS });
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
          toast.success(t('downloaded'));
        },
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          mayExport && (
            <Button variant="outline" onClick={runExport} loading={exporter.isPending}>
              <Download className="size-4" /> {t('download')}
            </Button>
          )
        }
      />

      <QueueTabs
        label={t('tabsLabel')}
        tabs={tabs}
        value={tab}
        onChange={(id) => setFilter('tab', id)}
        counts={data?.counts}
      />
      {help && <p className="-mt-1 mb-4 text-xs text-muted">{help}</p>}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox
          value={filters.q}
          onChange={(q) => setFilter('q', q)}
          placeholder={t('search.placeholder')}
          label={t('search.label')}
        />
        <Select
          aria-label={t('sortLabel')}
          value={data?.sort ?? filters.sort}
          onChange={(e) => setFilter('sort', e.target.value)}
          className="sm:w-60"
        >
          {sorts.map((s) => (
            <option key={s.id} value={s.id}>
              {t(`sorts.${s.id}`)}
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
            title={
              filters.q ? t('empty.search') : t(`empty.${tab || 'all'}`, { days: NEW_WITHIN_DAYS })
            }
            description={filters.q ? t('empty.searchHelp') : t('empty.help')}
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
                <th className="px-5 py-2.5 font-medium">{t('table.customer')}</th>
                <th className="px-3 py-2.5 font-medium">{t('table.phone')}</th>
                <th className="px-3 py-2.5 font-medium">{t('table.city')}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t('table.orders')}</th>
                {money && (
                  <th className="px-3 py-2.5 text-right font-medium">{t('table.spent')}</th>
                )}
                <th className="px-3 py-2.5 font-medium">{t('table.lastOrder')}</th>
                <th className="px-5 py-2.5 font-medium">{t('table.joined')}</th>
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
                  <td className="px-3 py-3 text-ink tabular-nums">{`+91 ${c.phone}`}</td>
                  <td className="px-3 py-3 text-muted">{c.city}</td>
                  <td className="px-3 py-3 text-right text-ink tabular-nums">
                    {c.orders}
                    {c.returns > 0 && (
                      <span className="block text-xs text-muted">
                        {t('returnsCount', { count: c.returns })}
                      </span>
                    )}
                  </td>
                  {money && (
                    <td className="px-3 py-3 text-right font-medium text-ink tabular-nums">
                      {formatPrice(c.spent)}
                    </td>
                  )}
                  <td className="px-3 py-3 text-muted">
                    {c.lastOrderAt ? timeAgo(c.lastOrderAt, data.now) : t('notYet')}
                  </td>
                  <td className="px-5 py-3 text-muted">{formatDate(c.joinedAt)}</td>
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
                        {`+91 ${c.phone} · ${c.city}`}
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
                      {t('ordersCount', { count: c.orders })}
                      {c.lastOrderAt &&
                        ` · ${t('lastOrder', { when: timeAgo(c.lastOrderAt, data.now) })}`}
                    </span>
                    <CustomerTags customer={c} showMoney={money} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination pagination={data.pagination} onPageChange={setPage} noun="customers" />
        </div>
      )}
    </>
  );
}
