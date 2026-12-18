import { useTranslation } from 'react-i18next';
import { Clapperboard } from 'lucide-react';
import { StoredImage } from '@/components/media/StoredImage';
import { StoredVideo } from '@/components/media/StoredVideo';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/format';

/**
 * One reel card as the home page's "Watch & shop" row shows it: the video
 * (or its cover), the line on top and the first tagged product below. Text
 * is sized against the card's width, so a thumbnail looks the same.
 *
 * products: the tagged products, in order ({ name, image, price }).
 */
export function ReelPreview({ reel, products = [], play = false, className }) {
  const { t } = useTranslation('content');
  const first = products[0];
  return (
    <div className={cn('@container relative aspect-[9/16] overflow-hidden bg-espresso', className)}>
      {reel.video?.url ? (
        play ? (
          <StoredVideo
            src={reel.video.url}
            poster={reel.poster?.url}
            muted
            loop
            autoPlay
            playsInline
            aria-hidden="true"
            className="size-full object-cover"
          />
        ) : (
          <StoredImage
            src={reel.poster?.url}
            width={288}
            alt=""
            className="size-full object-cover"
          />
        )
      ) : (
        <span className="flex size-full items-center justify-center text-white/40">
          <Clapperboard className="size-8" />
        </span>
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/25" />
      <span className="absolute top-[6cqw] left-[6cqw] text-[4cqw] font-medium tracking-[0.2em] text-white/90 uppercase">
        {t('content:reel')}
      </span>
      <span className="absolute inset-x-0 bottom-0 p-[6cqw]">
        <span className="line-clamp-2 font-serif text-[7.5cqw] leading-snug text-white">
          {reel.caption || t('content:yourLineAboutTheVideo')}
        </span>
        {first && (
          <span className="mt-[4cqw] flex items-center gap-[4cqw] bg-white/95 p-[2.5cqw] pr-[4cqw]">
            <StoredImage
              src={first.image}
              width={40}
              alt=""
              className="aspect-[3/4] w-[13cqw] shrink-0 object-cover"
            />
            <span className="min-w-0 flex-1 text-[5cqw] leading-tight">
              <span className="block truncate text-ink">{first.name}</span>
              <span className="block font-medium text-ink">
                {typeof first.price === 'number' && formatPrice(first.price)}
                {products.length > 1 && (
                  <span className="font-normal text-muted"> · +{products.length - 1} more</span>
                )}
              </span>
            </span>
          </span>
        )}
      </span>
    </div>
  );
}
