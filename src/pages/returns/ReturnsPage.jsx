import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { StoredImage } from '@/components/media/StoredImage';
import { Outcome } from '@/components/returns/Outcome';
import { ReturnStatusBadge } from '@/components/returns/ReturnStatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { usePageParam } from '@/lib/usePageParam';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { SearchBox } from '@/components/ui/SearchBox';
import { Skeleton } from '@/components/ui/Skeleton';
import { RETURNS_ONLINE, useReturns } from '@/features/returns/returnsApi';
import { RETURN_TABS } from '@/features/returns/returnStatus';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

const QUEUES = ['requested', 'pickup_scheduled', 'picked_up'];

export default function ReturnsPage() {
  const { t } = useTranslation('returns');
  const [params, setParams] = useSearchParams();
  const status = params.has('status') ? params.get('status') : 'requested';
  const q = params.get('q') ?? '';
  const [page, setPage] = usePageParam();
  const { data, isPending, isFetching, isPlaceholderData } = useReturns({ status, q, page });

  const set = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('page');
        if (key === 'status' || value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === 'q' },
    );

  if (!RETURNS_ONLINE) {
    return (
      <>
        <PageHeader title={t('title')} description={t('offline.description')} />
        <div className="border border-line bg-white">
          <EmptyState
            icon={<RotateCcw />}
            title={t('offline.title')}
            description={t('offline.text')}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <QueueTabs
        label={t('tabsLabel')}
        tabs={RETURN_TABS.map((tab) => ({ id: tab.id, label: t(`tabs.${tab.id || 'all'}`) }))}
        value={status}
        onChange={(id) => set('status', id)}
        counts={data?.counts}
        highlight={QUEUES}
      />
      <div className="mb-5">
        <SearchBox
          value={q}
          onChange={(v) => set('q', v)}
          placeholder={t('search.placeholder')}
          label={t('search.label')}
        />
      </div>

      {isPending ? (
        <div className="space-y-px border border-line bg-white" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<RotateCcw />}
            title={t('empty.title')}
            description={!q && QUEUES.includes(status) ? t(`empty.${status}`) : t('empty.other')}
          />
        </div>
      ) : (
        <div
          className={cn(
            'border border-line bg-white shadow-card transition-opacity',
            isPlaceholderData && isFetching && 'opacity-60',
          )}
        >
          <ul className="divide-y divide-line">
            {data.items.map((r) => (
              <li key={r.id}>
                <Link
                  to={`/returns/${r.id}`}
                  className="grid gap-3 px-5 py-4 transition-colors hover:bg-cream/50 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_auto] lg:gap-6"
                >
                  <span className="flex min-w-0 items-center gap-4">
                    <StoredImage
                      src={r.item.image}
                      loading="lazy"
                      className="h-16 w-12 shrink-0 object-cover object-top"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">
                        {r.item.name}
                      </span>
                      <span className="block text-xs text-muted">
                        {[t('size', { size: r.item.size }), r.customer, `#${r.orderNumber}`].join(
                          ' · ',
                        )}
                      </span>
                      <span className="block text-xs text-muted">
                        {`${r.id} · `}
                        {QUEUES.includes(r.status)
                          ? t('waiting', { time: timeAgo(r.waitingSince) })
                          : timeAgo(r.waitingSince)}
                      </span>
                    </span>
                  </span>
                  <span className="text-sm text-muted lg:block">
                    {t('quoted', { text: t(`reasons.${r.item.reason}`) })}
                  </span>
                  <Outcome item={r.item} refundAmount={r.refundAmount} />
                  <ReturnStatusBadge status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
          <Pagination pagination={data.pagination} onPageChange={setPage} noun="requests" />
        </div>
      )}
    </>
  );
}
