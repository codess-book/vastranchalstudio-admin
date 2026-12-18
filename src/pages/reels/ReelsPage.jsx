import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Clapperboard, EyeOff, Plus, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { ReelPreview } from '@/components/content/ReelPreview';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { MAX_REELS, useMoveReel, useReels } from '@/features/reels/reelsApi';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/format';

function ReelTile({ reel, index, count, move }) {
  const { t } = useTranslation('reels');
  const live = reel.products.filter((p) => !p.missing && !p.hidden);
  const notLive = reel.products.length - live.length;
  return (
    <li className="flex flex-col">
      <Link to={`/reels/${reel.id}`} className="group block" aria-label={`Edit reel ${index + 1}`}>
        <ReelPreview
          reel={reel}
          products={live}
          className={cn(
            'w-full transition-opacity group-hover:opacity-90',
            !reel.visible && 'opacity-50',
          )}
        />
      </Link>
      <div className="mt-2 flex items-start gap-1">
        <div className="min-w-0 flex-1 text-xs">
          <p className="text-muted">
            {t('reels:reel')} {index + 1} · {formatDuration(reel.video.duration)}
          </p>
          {!reel.visible && (
            <p className="mt-0.5 flex items-center gap-1 font-medium text-ink">
              <EyeOff className="size-3.5" /> {t('reels:hidden')}
            </p>
          )}
          {notLive > 0 && (
            <p className="mt-0.5 flex gap-1 text-warning">
              <TriangleAlert className="mt-px size-3.5 shrink-0" />
              {notLive === 1
                ? t('reels:1TaggedProductIsntLive')
                : t('reels:notLive', { count: notLive })}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label={t('reels:moveEarlier', { n: index + 1 })}
          disabled={index === 0 || move.isPending}
          onClick={() => move.mutate({ id: reel.id, by: -1 })}
          className="p-1 text-muted hover:text-ink disabled:opacity-25"
        >
          <ArrowLeft className="size-4" />
        </button>
        <button
          type="button"
          aria-label={t('reels:moveLater', { n: index + 1 })}
          disabled={index === count - 1 || move.isPending}
          onClick={() => move.mutate({ id: reel.id, by: 1 })}
          className="p-1 text-muted hover:text-ink disabled:opacity-25"
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </li>
  );
}

export default function ReelsPage() {
  const { t } = useTranslation('reels');
  const { data: reels, isPending } = useReels();
  const move = useMoveReel();
  const full = (reels?.length ?? 0) >= MAX_REELS;
  const showing = reels?.filter((r) => r.visible).length ?? 0;

  const add = (
    <Button
      {...(full ? { disabled: true } : { as: Link, to: '/reels/new' })}
      variant="gold"
      size="sm"
    >
      <Plus className="size-4" /> {t('reels:addReel')}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={t('reels:reels')}
        description={t('reels:shortVideosInTheWatch')}
        actions={add}
      />

      {isPending ? (
        <Skeleton className="h-96" />
      ) : reels.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<Clapperboard />}
            title={t('reels:noReelsYet')}
            description={t('reels:untilYouAddOneThe')}
            action={add}
          />
        </div>
      ) : (
        <Card
          title={t('reels:showing', { showing, count: reels.length })}
          description={full ? t('reels:full', { max: MAX_REELS }) : t('reels:inThisOrderOnThe')}
        >
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {reels.map((reel, i) => (
              <ReelTile key={reel.id} reel={reel} index={i} count={reels.length} move={move} />
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
