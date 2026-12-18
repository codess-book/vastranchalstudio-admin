import { Check, EyeOff, MessageSquareQuote, Star, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { StoredImage } from '@/components/media/StoredImage';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { REVIEW_TABS, useReviews, useSetReviewStatus } from '@/features/reviews/reviewsApi';
import { usePageParam } from '@/lib/usePageParam';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

function Stars({ rating }) {
  const { t } = useTranslation();
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={t('reviews.stars', { count: rating })}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn('size-4', n <= rating ? 'fill-gold text-gold' : 'text-line')}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

/**
 * Shoppers' reviews, waiting ones first. Approving puts a review on the
 * product page and into its stars; rejecting keeps it off (spam, abuse,
 * someone else's product). Either can be undone later.
 */
export default function ReviewsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const status = params.has('status') ? params.get('status') : 'pending';
  const { data, isPending, isFetching, isPlaceholderData } = useReviews({ status, page });
  const setStatus = useSetReviewStatus();

  const move = (id, next) =>
    setStatus.mutate(
      { id, status: next },
      {
        onSuccess: () => toast.success(t(`reviews.moved.${next}`)),
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <>
      <PageHeader title={t('reviews.title')} description={t('reviews.description')} />
      <QueueTabs
        label={t('reviews.tabsLabel')}
        tabs={REVIEW_TABS.map((id) => ({ id, label: t(`reviews.tabs.${id || 'all'}`) }))}
        value={status}
        onChange={(id) =>
          setParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set('status', id);
            next.delete('page');
            return next;
          })
        }
        counts={data?.counts}
        highlight={['pending']}
      />
      {isPending ? (
        <div className="space-y-px border border-line bg-white" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<MessageSquareQuote />}
            title={t('reviews.empty')}
            description={t(status === 'pending' ? 'reviews.emptyPending' : 'reviews.emptyOther')}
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
              <li key={r.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row">
                <Link to={`/products/${r.product.id}`} className="flex shrink-0 gap-3 sm:w-56">
                  <StoredImage
                    src={r.product.image}
                    loading="lazy"
                    className="h-16 w-12 shrink-0 object-cover object-top"
                  />
                  <span className="min-w-0 text-sm text-ink hover:text-gold-dark">
                    {r.product.name}
                  </span>
                </Link>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars rating={r.rating} />
                    {r.title && <span className="text-sm font-medium text-ink">{r.title}</span>}
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-line text-ink">{r.body}</p>
                  <p className="text-xs text-muted">
                    {[
                      r.name,
                      r.size && t('reviews.size', { size: r.size }),
                      formatDate(r.createdAt),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-start gap-2 sm:flex-col sm:items-stretch">
                  {r.status !== 'approved' && (
                    <Button size="sm" variant="gold" onClick={() => move(r.id, 'approved')}>
                      <Check className="size-4" /> {t('reviews.approve')}
                    </Button>
                  )}
                  {r.status === 'pending' && (
                    <Button size="sm" variant="outline" onClick={() => move(r.id, 'rejected')}>
                      <X className="size-4" /> {t('reviews.reject')}
                    </Button>
                  )}
                  {r.status === 'approved' && (
                    <Button size="sm" variant="outline" onClick={() => move(r.id, 'rejected')}>
                      <EyeOff className="size-4" /> {t('reviews.hide')}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <Pagination pagination={data.pagination} onPageChange={setPage} noun="reviews" />
        </div>
      )}
    </>
  );
}
