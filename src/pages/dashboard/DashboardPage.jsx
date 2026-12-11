import { ArrowRight, BarChart3, Map, Table2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import { useAdminAuth } from '@/features/auth/session';
import { cn } from '@/utils/cn';
import {
  formatCount,
  formatDate,
  formatPrice,
  formatPriceShort,
  formatTime,
  timeAgo,
} from '@/utils/format';

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
};

/** A chart column's short label and its full name, in the admin language. */
function columnLabels(t, bucket, { start, end }) {
  const day = { day: 'numeric', month: 'short' };
  if (bucket === 'hour') {
    const label = formatTime(start).replace(':00', '');
    return {
      label,
      full: t('chart.hourRange', { from: label, to: formatTime(end).replace(':00', '') }),
    };
  }
  if (bucket === 'week') {
    return {
      label: formatDate(start, day),
      full: t('chart.weekRange', {
        from: formatDate(start, day),
        to: formatDate(Math.min(end - 1, Date.now()), day),
      }),
    };
  }
  return {
    label: formatDate(start, bucket === 'weekday' ? { weekday: 'short' } : day),
    full: formatDate(start, { weekday: 'short', ...day }),
  };
}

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
  const { t } = useTranslation('dashboard');
  return (
    <div className="space-y-6" aria-busy="true" aria-label={t('loading')}>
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
  const { t } = useTranslation('dashboard');
  const { data, isPending, isError, refetch, isPlaceholderData, isFetching } = useDashboard(range);
  const [view, setView] = useState('chart');
  const compare = t(`compare.${range}`);

  if (isPending) return <DashboardSkeleton />;
  if (isError) {
    return (
      <Card>
        <p className="text-sm text-ink">{t('loadFailed')}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
          {t('common:actions.tryAgain')}
        </Button>
      </Card>
    );
  }

  const { kpis, series } = data;
  const chartData = series.map((d) => ({
    ...columnLabels(t, data.bucket, d),
    value: d.sales,
    detail: t('ordersCount', { count: d.orders }),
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
          label={t('kpi.sales')}
          value={formatPrice(kpis.sales[0])}
          current={kpis.sales[0]}
          previous={kpis.sales[1]}
          compare={compare}
        />
        <StatTile
          label={t('kpi.orders')}
          value={formatCount(kpis.orders[0])}
          current={kpis.orders[0]}
          previous={kpis.orders[1]}
          compare={compare}
        />
        <StatTile
          label={t('kpi.average')}
          value={formatPrice(kpis.average[0])}
          current={kpis.average[0]}
          previous={kpis.average[1]}
          compare={compare}
        />
        <StatTile
          label={t('kpi.newCustomers')}
          value={formatCount(kpis.newCustomers[0])}
          current={kpis.newCustomers[0]}
          previous={kpis.newCustomers[1]}
          compare={compare}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card
          title={t(
            range === 'today' ? 'chart.byHour' : range === '90d' ? 'chart.byWeek' : 'chart.byDay',
          )}
          description={t('chart.description')}
          action={
            <Segmented
              label={t('chart.showAs')}
              value={view}
              onChange={setView}
              options={[
                { id: 'chart', label: t('chart.chart'), icon: BarChart3 },
                { id: 'table', label: t('chart.table'), icon: Table2 },
              ]}
            />
          }
        >
          <ColumnChart
            data={chartData}
            valueName={t('kpi.sales')}
            formatValue={formatPrice}
            formatTick={formatPriceShort}
            showTable={view === 'table'}
          />
        </Card>

        <Card title={t('bestSellers.title')} description={t('bestSellers.description')}>
          <TopProducts products={data.topProducts} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <RecentOrders orders={data.recentOrders} now={data.generatedAt} />
        <div className="space-y-6">
          <Card title={t('byCategory')}>
            <MeterList
              rows={data.categories.map((c) => ({
                label: c.label ?? t('noCategory'),
                share: c.share,
                value: formatPriceShort(c.revenue),
              }))}
            />
          </Card>
          <Card title={t('payments.title')} description={t('payments.description')}>
            <MeterList
              rows={data.payments.map((p) => ({
                label: t(`common:payment.${p.method}`),
                share: p.share,
                value: t('ordersCount', { count: p.orders }),
              }))}
            />
          </Card>
        </div>
      </div>

      <p className="text-xs text-muted">{t('updated', { when: timeAgo(data.generatedAt) })}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation('dashboard');
  const { user } = useAdminAuth();
  const [hello] = useState(greeting);
  const [params, setParams] = useSearchParams();
  const range = RANGES.includes(params.get('range')) ? params.get('range') : '7d';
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
            {t(`greeting.${hello}`)}, <em className="text-gold-dark">{user.name.split(' ')[0]}</em>
          </>
        }
        description={seesSales ? t('intro.withSales') : t('intro.staff')}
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
                {t('salesTitle')}
              </h2>
              <Segmented
                label={t('dates')}
                value={range}
                onChange={setRange}
                options={RANGES.map((id) => ({ id, label: t(`ranges.${id}`) }))}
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
              <span className="block font-serif text-xl text-ink">{t('mapCard.title')}</span>
              <span className="mt-0.5 block text-sm text-muted">{t('mapCard.text')}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-gold-dark" />
          </Link>
        )}
      </div>
    </>
  );
}
