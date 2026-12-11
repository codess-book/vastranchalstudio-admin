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
            Reel {index + 1} · {formatDuration(reel.video.duration)}
          </p>
          {!reel.visible && (
            <p className="mt-0.5 flex items-center gap-1 font-medium text-ink">
              <EyeOff className="size-3.5" /> Hidden
            </p>
          )}
          {notLive > 0 && (
            <p className="mt-0.5 flex gap-1 text-warning">
              <TriangleAlert className="mt-px size-3.5 shrink-0" />
              {notLive === 1
                ? '1 tagged product isn’t live'
                : `${notLive} tagged products aren’t live`}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label={`Move reel ${index + 1} earlier`}
          disabled={index === 0 || move.isPending}
          onClick={() => move.mutate({ id: reel.id, by: -1 })}
          className="p-1 text-muted hover:text-ink disabled:opacity-25"
        >
          <ArrowLeft className="size-4" />
        </button>
        <button
          type="button"
          aria-label={`Move reel ${index + 1} later`}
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
      <Plus className="size-4" /> Add reel
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Reels"
        description="Short videos in the “Watch & shop” row of the home page. They play silently as people scroll; tapping one opens it with sound and the products you tagged, ready to buy."
        actions={add}
      />

      {isPending ? (
        <Skeleton className="h-96" />
      ) : reels.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<Clapperboard />}
            title="No reels yet"
            description="Until you add one, the home page skips the “Watch & shop” row. Your Instagram reel files work as they are."
            action={add}
          />
        </div>
      ) : (
        <Card
          title={`${showing} of ${reels.length} showing`}
          description={
            full
              ? `That’s the most (${MAX_REELS}). Delete an old reel to add a new one.`
              : 'In this order on the home page. Use the arrows to move one earlier or later. 6 to 8 work best.'
          }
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
