import { Plus, TicketPercent } from 'lucide-react';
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
import { COUPON_TABS, couponDates as dateRange, useCoupons } from '@/features/coupons/couponsApi';
import { usePageParam } from '@/lib/usePageParam';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/format';

const EMPTY = {
  live: 'No coupon works today.',
  scheduled: 'Nothing set to start later.',
  ended: 'No ended or turned-off coupons.',
};

const usedText = (c) => `${c.used}${c.usageLimit ? ` of ${c.usageLimit}` : ''}`;

export default function CouponsPage() {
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
        title="Coupons"
        description="Discount codes shoppers type in the bag. Turn on “Show in the bag” to list a code there so shoppers can tap it."
        actions={
          <Button as={Link} to="/coupons/new" variant="gold" size="sm">
            <Plus className="size-4" /> Add coupon
          </Button>
        }
      />
      <QueueTabs
        label="Coupon group"
        tabs={COUPON_TABS}
        value={filters.tab}
        onChange={(id) => setFilter('tab', id)}
        counts={data?.counts}
      />
      <div className="mb-5">
        <SearchBox
          value={filters.q}
          onChange={(q) => setFilter('q', q)}
          placeholder="Search a code"
          label="Search coupons"
        />
      </div>

      {isPending ? (
        <Skeleton className="h-72" />
      ) : items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<TicketPercent />}
            title={
              filters.q ? 'No code matches that search' : (EMPTY[filters.tab] ?? 'No coupons yet')
            }
            description="Make one for a festival, a first order or your Instagram followers."
            action={
              <Button as={Link} to="/coupons/new" variant="outline">
                Add coupon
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
                <th className="px-5 py-2.5 font-medium">Code</th>
                <th className="px-3 py-2.5 font-medium">Offer</th>
                <th className="px-3 py-2.5 font-medium">Dates</th>
                <th className="px-3 py-2.5 text-right font-medium">Used</th>
                {money && <th className="px-3 py-2.5 text-right font-medium">Sales with it</th>}
                <th className="px-5 py-2.5 font-medium">Status</th>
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
                    {c.showInBag && (
                      <span className="block text-xs text-muted">Shown in the bag</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span className="block text-ink">{c.title}</span>
                    <span className="block text-xs text-muted">{c.detail}</span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-muted">{dateRange(c)}</td>
                  <td className="px-3 py-3 text-right text-ink tabular-nums">{usedText(c)}</td>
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
                    {dateRange(c)} · used {usedText(c)}
                    {money && c.used > 0 && ` · ${formatPrice(c.sales)} in sales`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination
            pagination={data.pagination}
            onPageChange={setPage}
            noun={['coupon', 'coupons']}
          />
        </div>
      )}
    </>
  );
}
