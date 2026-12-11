import { ArrowRight, BarChart3, Map, Table2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ColumnChart } from '@/components/charts/ColumnChart';
import { AttentionList } from '@/components/dashboard/AttentionList';
import { MeterList } from '@/components/dashboard/MeterList';
import { RecentOrders } from '@/components/dashboard/RecentOrders';
import { SetupChecklist } from '@/components/dashboard/SetupChecklist';
import { StatTile } from '@/components/dashboard/StatTile';
import { TopProducts } from '@/components/dashboard/TopProducts';
import { Button } from '@/components/ui/Button';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { RANGES, useDashboard } from '@/features/dashboard/dashboardApi';
import { PAYMENT_METHODS } from '@/features/orders/orderStatus';
import { useAdminAuth } from '@/features/auth/session';
import { cn } from '@/utils/cn';
import { formatCount, formatPrice, formatPriceShort, timeAgo } from '@/utils/format';

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};

/** Two-way switch drawn as a segmented control. */
function Segmented({ label, options, value, onChange, className }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex border border-line bg-white p-0.5', className)}
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
            value === option.id ? 'bg-espresso text-cream' : 'text-muted hover:text-ink',
          )}
        >
          {option.icon && <option.icon className="size-3.5" aria-hidden="true" />}
          {option.label}
        </button>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading numbers">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

function SalesReport({ range }) {
  const { data, isPending, isError, refetch, isPlaceholderData, isFetching } = useDashboard(range);
  const [view, setView] = useState('chart');
  const meta = RANGES.find((r) => r.id === range);

  if (isPending) return <DashboardSkeleton />;
  if (isError) {
    return (
      <Card>
        <p className="text-sm text-ink">The numbers didn’t load.</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
          Try again
        </Button>
      </Card>
    );
  }

  const { kpis, series } = data;
  const chartData = series.map((d) => ({
    label: d.label,
    full: d.full,
    value: d.sales,
    detail: `${d.orders} ${d.orders === 1 ? 'order' : 'orders'}`,
  }));

  return (
    <div
      className={cn(
        'space-y-6 transition-opacity',
        isPlaceholderData && isFetching && 'opacity-50',
      )}
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Sales"
          value={formatPrice(kpis.sales[0])}
          current={kpis.sales[0]}
          previous={kpis.sales[1]}
          compare={meta.compare}
        />
        <StatTile
          label="Orders"
          value={formatCount(kpis.orders[0])}
          current={kpis.orders[0]}
          previous={kpis.orders[1]}
          compare={meta.compare}
        />
        <StatTile
          label="Average order"
          value={formatPrice(kpis.average[0])}
          current={kpis.average[0]}
          previous={kpis.average[1]}
          compare={meta.compare}
        />
        <StatTile
          label="New customers"
          value={formatCount(kpis.newCustomers[0])}
          current={kpis.newCustomers[0]}
          previous={kpis.newCustomers[1]}
          compare={meta.compare}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card
          title={
            range === 'today' ? 'Sales by hour' : range === '90d' ? 'Sales by week' : 'Sales by day'
          }
          description="Cancelled orders are left out. Point at a column to see its numbers."
          action={
            <Segmented
              label="Show as"
              value={view}
              onChange={setView}
              options={[
                { id: 'chart', label: 'Chart', icon: BarChart3 },
                { id: 'table', label: 'Table', icon: Table2 },
              ]}
            />
          }
        >
          <ColumnChart
            data={chartData}
            valueName="Sales"
            formatValue={formatPrice}
            formatTick={formatPriceShort}
            showTable={view === 'table'}
          />
        </Card>

        <Card title="Best sellers" description="Most pieces sold in these dates.">
          <TopProducts products={data.topProducts} />
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <RecentOrders orders={data.recentOrders} now={data.generatedAt} />
        <div className="space-y-6">
          <Card title="Sales by category">
            <MeterList
              rows={data.categories.map((c) => ({
                label: c.label,
                share: c.share,
                value: formatPriceShort(c.revenue),
              }))}
            />
          </Card>
          <Card title="How customers pay" description="Share of orders.">
            <MeterList
              rows={data.payments.map((p) => ({
                label: PAYMENT_METHODS[p.method],
                share: p.share,
                value: `${p.orders} orders`,
              }))}
            />
          </Card>
        </div>
      </div>

      <p className="text-xs text-muted">
        Updated {timeAgo(data.generatedAt)}. Refreshes every minute while this page is open.
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAdminAuth();
  const [hello] = useState(greeting);
  const [params, setParams] = useSearchParams();
  const range = RANGES.some((r) => r.id === params.get('range')) ? params.get('range') : '7d';
  const seesSales = can(user, P.REPORTS);
  // Attention counts and latest orders come from the same call; any range will do.
  const { data } = useDashboard(range);

  const setRange = (id) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('range', id);
        return next;
      },
      { replace: true },
    );

  return (
    <>
      <PageHeader
        title={
          <>
            {hello}, <em className="text-gold-dark">{user.name.split(' ')[0]}</em>
          </>
        }
        description={
          seesSales
            ? 'What needs you today, and how the store is selling.'
            : 'Orders and returns that need you today.'
        }
      />

      <div className="space-y-8">
        {data ? (
          <AttentionList attention={data.attention} user={user} />
        ) : (
          <Skeleton className="h-48" />
        )}

        {seesSales ? (
          <section aria-labelledby="sales-title" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="sales-title" className="font-serif text-2xl text-ink">
                How the store is selling
              </h2>
              <Segmented
                label="Dates"
                value={range}
                onChange={setRange}
                options={RANGES}
                className="max-w-full overflow-x-auto"
              />
            </div>
            <SalesReport range={range} />
          </section>
        ) : (
          data && <RecentOrders orders={data.recentOrders} now={data.generatedAt} />
        )}

        <SetupChecklist user={user} />

        {can(user, P.CONTENT) && (
          <Link
            to="/website"
            className="group flex items-center gap-4 border border-line bg-white p-5 shadow-card transition-colors hover:border-gold"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-light/60 text-gold-dark">
              <Map className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-xl text-ink">Where is each photo from?</span>
              <span className="mt-0.5 block text-sm text-muted">
                A map of your home page showing where to change every photo, video and line of text.
              </span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-gold-dark" />
          </Link>
        )}
      </div>
    </>
  );
}
