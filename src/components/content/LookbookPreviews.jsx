import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';
import { Stars } from '@/components/content/HomePreviews';
import { StoredImage } from '@/components/media/StoredImage';
import { isArch } from '@/features/lookbook/lookbookApi';
import { cn } from '@/utils/cn';

/**
 * One look as the dark Lookbook band shows it: the photo (arched on every
 * second look), its big number, the small line and the name. Sized against
 * its own width, so a thumbnail is a small copy.
 */
export function LookPreview({ look, index, className }) {
  const { t } = useTranslation('content');
  return (
    <div className={cn('@container', className)}>
      <div className="bg-espresso p-[6cqw]">
        <div
          className={cn(
            'relative aspect-[3/4.2] overflow-hidden bg-espresso-soft',
            isArch(index) && 'rounded-t-full',
          )}
        >
          {look.image?.url ? (
            <StoredImage
              src={look.image.url}
              width={320}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <span className="flex size-full items-center justify-center text-cream/30">
              <ImageOff className="size-6" />
            </span>
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-espresso/70 via-transparent to-transparent opacity-80" />
          <span className="absolute bottom-[4cqw] left-[5cqw] font-serif text-[16cqw] leading-none font-light text-cream/90 italic">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>
        <p className="mt-[5cqw] truncate text-[3.6cqw] tracking-[0.3em] text-champagne/80 uppercase">
          {look.label || ' '}
        </p>
        <p className="truncate font-serif text-[8.5cqw] leading-tight text-cream">
          {look.title || t('content:nameOfTheLook')}
        </p>
      </div>
    </div>
  );
}

/** The words at the start of the Lookbook band. */
export function LookbookIntroPreview({ intro, className }) {
  const { t } = useTranslation('content');
  return (
    <div className={cn('@container', className)}>
      <div className="bg-espresso p-[7cqw]">
        {intro.eyebrow && (
          <p className="mb-[4cqw] flex items-center gap-[3cqw] text-[3cqw] font-medium tracking-[0.3em] text-champagne uppercase">
            <span aria-hidden="true" className="h-px w-[7cqw] bg-champagne" />
            {intro.eyebrow}
          </p>
        )}
        <p className="font-serif text-[13cqw] leading-[0.95] font-light text-cream">
          <Stars text={intro.heading[0] || t('content:heading')} emClassName="text-champagne" />
          {intro.heading[1] && (
            <>
              <br />
              <Stars text={intro.heading[1]} emClassName="text-champagne" />
            </>
          )}
        </p>
        {intro.text && (
          <p className="mt-[5cqw] text-[3.6cqw] leading-relaxed text-cream/65">{intro.text}</p>
        )}
      </div>
    </div>
  );
}
