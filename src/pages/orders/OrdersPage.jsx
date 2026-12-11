import { PhoneCall, Printer, ReceiptText, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { StoredImage } from '@/components/media/StoredImage';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { ShipModal } from '@/components/orders/ShipModal';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { usePageParam } from '@/lib/usePageParam';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { SearchBox } from '@/components/ui/SearchBox';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdvanceOrder, useAdvanceOrders, useOrders } from '@/features/orders/ordersApi';
import { nextStatus, ORDER_STATUS, ORDER_TABS } from '@/features/orders/orderStatus';
import { cn } from '@/utils/cn';
import { formatPrice, timeAgo } from '@/utils/format';

const QUEUES = ['placed', 'confirmed', 'packed'];
/** Steps that can be done for several orders at once (shipping needs a tracking number each). */
const BULK = ['placed', 'confirmed'];
/** Tabs with their own empty message (orders:empty.<id>); the rest use orders:empty.other. */
const EMPTY = ['placed', 'confirmed', 'packed', 'transit'];

/** Up to three item photos, overlapping, plus "+2". */
function ItemThumbs({ items }) {
  return (
    <span className="flex items-center">
      {items.slice(0, 3).map((item, i) => (
        <StoredImage
          key={`${item.productId}-${item.size}`}
          src={item.image}
          loading="lazy"
          className={cn(
            'h-12 w-9 shrink-0 object-cover object-top ring-2 ring-white',
            i > 0 && '-ml-3',
          )}
        />
      ))}
      {items.length > 3 && <span className="ml-1.5 text-xs text-muted">+{items.length - 3}</span>}
    </span>
  );
}

function Waiting({ since, status, now }) {
  const { t } = useTranslation('orders');
  const hours = (now - since) / 3_600_000;
  const late = QUEUES.includes(status) && hours > 24;
  return (
    <span className={cn('text-xs', late ? 'font-medium text-rose' : 'text-muted')}>
      {QUEUES.includes(status)
        ? t('waitingSince', { when: timeAgo(since, now) })
        : timeAgo(since, now)}
    </span>
  );
}

/** The one button that moves this order on. */
function NextStep({ order, onShip, className }) {
  const { t } = useTranslation('orders');
  const advance = useAdvanceOrder();
  const to = nextStatus(order.status);
  if (!to || !QUEUES.includes(order.status)) {
    return (
      <Link
        to={`/orders/${order.id}`}
        className={cn(
          'px-2 py-1 text-xs font-medium tracking-[0.12em] text-gold-dark uppercase hover:underline',
          className,
        )}
      >
        {t('common:actions.view')}
      </Link>
    );
  }
  const run = () => {
    if (to === 'shipped') {
      onShip(order);
      return;
    }
    advance.mutate(
      { id: order.id, to },
      {
        onSuccess: () =>
          toast.success(
            t('movedOne', { number: order.number, status: t(`common:orderStatus.${to}`) }),
          ),
        onError: (e) => toast.error(e.message),
      },
    );
  };
  return (
    <Button
      size="sm"
      variant={to === 'confirmed' ? 'gold' : 'outline'}
      loading={advance.isPending}
      onClick={run}
      className={cn('whitespace-nowrap', className)}
    >
      {t(`steps.${to}.action`)}
    </Button>
  );
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-line border border-line bg-white" aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ml-auto h-8 w-28" />
        </div>
      ))}
    </div>
  );
}

export default function OrdersPage() {
  const { t } = useTranslation('orders');
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const filters = {
    status: params.has('status') ? params.get('status') : 'placed',
    q: params.get('q') ?? '',
    payment: params.get('payment') ?? '',
    days: params.get('days') ?? '',
    page,
  };
  const { data, isPending, isFetching, isPlaceholderData } = useOrders(filters);
  const bulk = useAdvanceOrders();
  const shipOne = useAdvanceOrder();
  const [selected, setSelected] = useState([]);
  const [shipping, setShipping] = useState(null);

  const bulkable = BULK.includes(filters.status);
  const items = data?.items ?? [];
  const visibleSelected = selected.filter((id) => items.some((o) => o.id === id));
  const allSelected = items.length > 0 && visibleSelected.length === items.length;

  const setFilter = (key, value) => {
    setSelected([]);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('page');
        if (key === 'status') next.set('status', value);
        else if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === 'q' },
    );
  };

  const toggle = (id) =>
    setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const runBulk = () => {
    const to = nextStatus(filters.status);
    bulk.mutate(
      { ids: visibleSelected, to },
      {
        onSuccess: ({ done, skipped }) => {
          toast.success(
            t('movedMany', { count: done, status: t(`common:orderStatus.${to}`) }) +
              (skipped ? ` ${t('skipped', { count: skipped })}` : ''),
          );
          setSelected([]);
        },
      },
    );
  };

  const slipsHref = `/orders/packing-slips?ids=${visibleSelected.join(',')}`;
  const emptyKey = EMPTY.includes(filters.status) ? filters.status : 'other';

  return (
    <>
      <PageHeader title={t('common:nav.items.orders.label')} description={t('intro')} />

      <QueueTabs
        label={t('tabsLabel')}
        tabs={ORDER_TABS.map((tab) => ({ id: tab.id, label: t(`tabs.${tab.id || 'all'}`) }))}
        value={filters.status}
        onChange={(id) => setFilter('status', id)}
        counts={data?.counts}
        highlight={QUEUES}
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox
          value={filters.q}
          onChange={(q) => setFilter('q', q)}
          placeholder={t('search.placeholder')}
          label={t('search.label')}
        />
        <Select
          aria-label={t('filters.payment')}
          value={filters.payment}
          onChange={(e) => setFilter('payment', e.target.value)}
          className="sm:w-52"
        >
          <option value="">{t('filters.allPayments')}</option>
          <option value="cod">{t('common:payment.cod')}</option>
          <option value="prepaid">{t('filters.paidOnline')}</option>
        </Select>
        <Select
          aria-label={t('filters.date')}
          value={filters.days}
          onChange={(e) => setFilter('days', e.target.value)}
          className="sm:w-44"
        >
          <option value="">{t('filters.anyDate')}</option>
          <option value="1">{t('filters.last24h')}</option>
          <option value="7">{t('filters.lastDays', { count: 7 })}</option>
          <option value="30">{t('filters.lastDays', { count: 30 })}</option>
        </Select>
        {(filters.q || filters.payment || filters.days) && (
          <button
            type="button"
            onClick={() => setParams({ status: filters.status }, { replace: true })}
            className="inline-flex items-center gap-1.5 self-start text-sm text-gold-dark hover:underline sm:self-center"
          >
            <X className="size-4" /> {t('filters.clear')}
          </button>
        )}
      </div>

      {/* Several at once */}
      {bulkable && visibleSelected.length > 0 && (
        <div className="sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-3 border border-gold bg-gold-light/40 px-4 py-3 backdrop-blur">
          <p className="text-sm font-medium text-ink">
            {t('bulk.selected', { count: visibleSelected.length })}
          </p>
          <Button size="sm" variant="gold" loading={bulk.isPending} onClick={runBulk}>
            {t(`steps.${nextStatus(filters.status)}.action`)}
            {visibleSelected.length > 1 ? ` (${visibleSelected.length})` : ''}
          </Button>
          {filters.status === 'confirmed' && (
            <Button as={Link} to={slipsHref} target="_blank" size="sm" variant="outline">
              <Printer className="size-4" /> {t('bulk.printSlips')}
            </Button>
          )}
          <button
            type="button"
            onClick={() => setSelected([])}
            className="ml-auto text-sm text-muted hover:text-ink"
          >
            {t('bulk.clear')}
          </button>
        </div>
      )}

      {isPending ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<ReceiptText />}
            title={t(`empty.${emptyKey}.title`)}
            description={t(`empty.${emptyKey}.text`)}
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
                {bulkable && (
                  <th className="w-12 py-2.5 pl-5">
                    <input
                      type="checkbox"
                      aria-label={t('table.selectAll')}
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? [] : items.map((o) => o.id))}
                      className="size-4 accent-primary"
                    />
                  </th>
                )}
                <th className={cn('py-2.5 font-medium', bulkable ? 'px-3' : 'px-5')}>
                  {t('table.order')}
                </th>
                <th className="px-3 py-2.5 font-medium">{t('table.customer')}</th>
                <th className="px-3 py-2.5 font-medium">{t('table.items')}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t('table.amount')}</th>
                <th className="px-3 py-2.5 font-medium">{t('table.status')}</th>
                <th className="px-5 py-2.5 text-right">
                  <span className="sr-only">{t('table.nextStep')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((order) => (
                <tr
                  key={order.id}
                  className={cn(
                    'hover:bg-cream/50',
                    visibleSelected.includes(order.id) && 'bg-gold-light/20',
                  )}
                >
                  {bulkable && (
                    <td className="py-3 pl-5">
                      <input
                        type="checkbox"
                        aria-label={t('table.select', { number: order.number })}
                        checked={visibleSelected.includes(order.id)}
                        onChange={() => toggle(order.id)}
                        className="size-4 accent-primary"
                      />
                    </td>
                  )}
                  <td className={cn('py-3', bulkable ? 'px-3' : 'px-5')}>
                    <Link
                      to={`/orders/${order.id}`}
                      className="font-medium text-ink hover:text-gold-dark hover:underline"
                    >
                      #{order.number}
                    </Link>
                    <p>
                      <Waiting since={order.waitingSince} status={order.status} now={data.now} />
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-ink">{order.customer}</p>
                    <p className="text-xs text-muted">{order.city}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-2.5">
                      <ItemThumbs items={order.items} />
                      <span className="text-xs text-muted">
                        {t('pieces', { count: order.units })}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <p className="font-medium text-ink tabular-nums">{formatPrice(order.total)}</p>
                    <p className="text-xs text-muted">
                      {t(`common:payment.${order.paymentMethod}`)}
                    </p>
                    {order.bigCod && order.status === 'placed' && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-rose">
                        <PhoneCall className="size-3" /> {t('callFirst')}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <OrderStatusBadge status={order.status} />
                    {order.returnStatus && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
                        <RotateCcw className="size-3" />{' '}
                        {t('returnState', {
                          status: t(`common:returnStatus.${order.returnStatus}`),
                        })}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <NextStep order={order} onShip={setShipping} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phones and tablets */}
          <ul className="divide-y divide-line lg:hidden">
            {items.map((order) => (
              <li key={order.id} className="flex gap-3 p-4">
                {bulkable && (
                  <input
                    type="checkbox"
                    aria-label={t('table.select', { number: order.number })}
                    checked={visibleSelected.includes(order.id)}
                    onChange={() => toggle(order.id)}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/orders/${order.id}`} className="min-w-0">
                      <span className="block font-medium text-ink">{order.customer}</span>
                      <span className="block text-xs text-muted">
                        #{order.number} · {order.city}
                      </span>
                    </Link>
                    <span className="shrink-0 text-right">
                      <span className="block font-medium text-ink tabular-nums">
                        {formatPrice(order.total)}
                      </span>
                      <span className="block text-xs text-muted">
                        {order.paymentMethod === 'cod' ? 'COD' : t('paidShort')}
                      </span>
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <ItemThumbs items={order.items} />
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <Waiting since={order.waitingSince} status={order.status} now={data.now} />
                    <NextStep order={order} onShip={setShipping} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            pagination={data.pagination}
            onPageChange={(p) => {
              setSelected([]);
              setPage(p);
            }}
            noun="orders"
          />
        </div>
      )}

      {shipping && (
        <ShipModal
          open
          onOpenChange={(open) => !open && setShipping(null)}
          title={t('ship.titleFor', { number: shipping.number })}
          customerText={ORDER_STATUS.shipped.customer}
          pending={shipOne.isPending}
          onSubmit={(body) =>
            shipOne.mutate(
              { id: shipping.id, to: 'shipped', ...body },
              {
                onSuccess: () => {
                  toast.success(t('ship.done', { number: shipping.number }));
                  setShipping(null);
                },
                onError: (e) => toast.error(e.message),
              },
            )
          }
        />
      )}
    </>
  );
}
