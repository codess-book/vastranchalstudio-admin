import { Plus, TicketPercent } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { SearchBox } from '@/components/ui/SearchBox';
import { Skeleton } from '@/components/ui/Skeleton';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';
import { CouponStatePill as StatePill } from '@/components/coupons/CouponBits';
import { COUPON_TABS, couponDates, useCoupons } from '@/features/coupons/couponsApi';
import { usePageParam } from '@/lib/usePageParam';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/format';

const usedText = (c, t) =>
  c.usageLimit ? t('usedOf', { used: c.used, limit: c.usageLimit }) : String(c.used);

export default function CouponsPage() {
  const { t } = useTranslation('coupons');
  const dateRange = (c) => couponDates(c, t);
  const { user } = useAdminAuth();
  const money = can(user, P.REPORTS);
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const filters = { tab: params.get('tab') ?? '', q: params.get('q') ?? '', page };
  const { data, isPending, isFetching, isPlaceholderData } = useCoupons(filters);
  const items = data?.items ?? [];

  const setFilter = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('page');
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === 'q' },
    );

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button as={Link} to="/coupons/new" variant="gold" size="sm">
            <Plus className="size-4" /> {t('add')}
          </Button>
        }
      />
      <QueueTabs
        label={t('tabsLabel')}
        tabs={COUPON_TABS.map((tab) => ({ id: tab.id, label: t(`tabs.${tab.id || 'all'}`) }))}
        value={filters.tab}
        onChange={(id) => setFilter('tab', id)}
        counts={data?.counts}
      />
      <div className="mb-5">
        <SearchBox
          value={filters.q}
          onChange={(q) => setFilter('q', q)}
          placeholder={t('search.placeholder')}
          label={t('search.label')}
        />
      </div>

      {isPending ? (
        <Skeleton className="h-72" />
      ) : items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<TicketPercent />}
            title={filters.q ? t('empty.search') : t(`empty.${filters.tab || 'all'}`)}
            description={t('empty.text')}
            action={
              <Button as={Link} to="/coupons/new" variant="outline">
                {t('add')}
              </Button>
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
          <table className="hidden w-full text-sm lg:table">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="px-5 py-2.5 font-medium">{t('cols.code')}</th>
                <th className="px-3 py-2.5 font-medium">{t('cols.offer')}</th>
                <th className="px-3 py-2.5 font-medium">{t('cols.dates')}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t('cols.used')}</th>
                {money && <th className="px-3 py-2.5 text-right font-medium">{t('cols.sales')}</th>}
                <th className="px-5 py-2.5 font-medium">{t('cols.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((c) => (
                <tr key={c.id} className="relative hover:bg-cream/50">
                  <td className="px-5 py-3">
                    <Link
                      to={`/coupons/${c.id}`}
                      className="font-mono font-semibold tracking-wider text-ink after:absolute after:inset-0 hover:text-gold-dark"
                    >
                      {c.code}
                    </Link>
                    {c.showInBag && <span className="block text-xs text-muted">{t('inBag')}</span>}
                  </td>
                  <td className="px-3 py-3">
                    <span className="block text-ink">{c.title}</span>
                    <span className="block text-xs text-muted">{c.detail}</span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-muted">{dateRange(c)}</td>
                  <td className="px-3 py-3 text-right text-ink tabular-nums">{usedText(c, t)}</td>
                  {money && (
                    <td className="px-3 py-3 text-right text-ink tabular-nums">
                      {formatPrice(c.sales)}
                    </td>
                  )}
                  <td className="px-5 py-3">
                    <StatePill state={c.state} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-line lg:hidden">
            {items.map((c) => (
              <li key={c.id}>
                <Link to={`/coupons/${c.id}`} className="block p-4 hover:bg-cream/50">
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-mono font-semibold tracking-wider text-ink">
                      {c.code}
                    </span>
                    <StatePill state={c.state} />
                  </span>
                  <span className="mt-1 block text-sm text-ink">{c.title}</span>
                  <span className="block text-xs text-muted">{c.detail}</span>
                  <span className="mt-2 block text-xs text-muted">
                    {`${dateRange(c)} · ${t('used', { text: usedText(c, t) })}`}
                    {money && c.used > 0 && ` · ${t('inSales', { amount: formatPrice(c.sales) })}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination pagination={data.pagination} onPageChange={setPage} noun="coupons" />
        </div>
      )}
    </>
  );
}
