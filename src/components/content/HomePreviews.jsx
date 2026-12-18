import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';
import { StoredImage } from '@/components/media/StoredImage';
import { splitStars } from '@/features/home/stars';
import { cn } from '@/utils/cn';

/** Text with *starred* words in gold italics, like the website. */
export function Stars({ text, emClassName = 'text-gold-dark' }) {
  return splitStars(text).map((part, i) =>
    part.em ? (
      <em key={i} className={emClassName}>
        {part.em}
      </em>
    ) : (
      <span key={i}>{part.text}</span>
    ),
  );
}

/** Previews are never shown wider than about 480 px: a copy that size is plenty. */
function Photo({ image, className }) {
  return image?.url ? (
    <StoredImage
      src={image.url}
      width={480}
      alt=""
      className={cn('size-full object-cover', className)}
    />
  ) : (
    <span className="flex size-full items-center justify-center bg-cream-dark text-muted">
      <ImageOff className="size-6" />
    </span>
  );
}

/**
 * One slideshow slide, as on a computer (16:9) or a phone (4:5). Text is
 * sized against the preview's own width, so a thumbnail looks like a small
 * copy of the real slide.
 */
export function SlidePreview({ slide, device = 'desktop', className }) {
  const phone = device === 'phone';
  const image = phone ? (slide.mobileImage ?? slide.image) : slide.image;
  return (
    <div
      className={cn(
        '@container relative overflow-hidden bg-espresso',
        phone ? 'aspect-[4/5] w-44' : 'aspect-video w-full',
        className,
      )}
    >
      <Photo image={image} />
      <div className="absolute inset-0 bg-gradient-to-r from-espresso/75 via-espresso/30 to-transparent" />
      <div
        className={cn(
          'absolute inset-y-0 left-0 flex flex-col justify-end text-cream',
          phone ? 'p-[7cqw]' : 'p-[6cqw]',
        )}
      >
        {slide.eyebrow && (
          <p
            className={cn(
              'font-medium tracking-[0.2em] text-champagne uppercase',
              phone ? 'text-[3.4cqw]' : 'text-[1.6cqw]',
            )}
          >
            {slide.eyebrow}
          </p>
        )}
        <p
          className={cn(
            'mt-[1cqw] font-serif leading-[0.95]',
            phone ? 'text-[13cqw]' : 'text-[7cqw]',
          )}
        >
          {slide.lines.filter(Boolean).map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
        </p>
        {slide.cta && (
          <span
            className={cn(
              'mt-[3cqw] inline-block self-start border border-cream/80 font-medium tracking-[0.15em] uppercase',
              phone ? 'px-[3cqw] py-[1.5cqw] text-[3cqw]' : 'px-[2cqw] py-[1cqw] text-[1.5cqw]',
            )}
          >
            {slide.cta}
          </span>
        )}
      </div>
    </div>
  );
}

/** One of the two Ethnic / Western panels. */
export function EditPreview({ edit, className }) {
  const { t } = useTranslation('content');
  return (
    <div className={cn('w-full max-w-xs', className)}>
      <div className="aspect-[4/5] overflow-hidden bg-cream-dark">
        <Photo image={edit.image} />
      </div>
      <p className="mt-4 text-[0.6875rem] font-medium tracking-[0.2em] text-gold-dark uppercase">
        {edit.eyebrow}
      </p>
      <p className="mt-1 font-serif text-2xl text-ink">
        {edit.title} <em className="text-gold-dark">{edit.emphasis}</em>
      </p>
      <p className="mt-2 text-sm text-muted">{edit.text}</p>
      <p className="mt-3 text-xs font-medium tracking-[0.15em] text-ink uppercase underline underline-offset-4">
        {t('content:shopTheEdit')}
      </p>
    </div>
  );
}

/** The brand line: a small heading and one large sentence. */
export function BrandLinePreview({ brandLine }) {
  return (
    <div className="bg-cream px-6 py-10 text-center">
      <p className="text-[0.6875rem] font-medium tracking-[0.2em] text-gold-dark uppercase">
        {brandLine.eyebrow}
      </p>
      <p className="mx-auto mt-4 max-w-2xl font-serif text-2xl leading-snug text-ink sm:text-3xl">
        <Stars text={brandLine.text} />
      </p>
    </div>
  );
}

/** The brand story: photo beside a heading, a paragraph and a button. */
export function StoryPreview({ story }) {
  return (
    <div className="grid items-center gap-6 bg-cream p-6 sm:grid-cols-2">
      <div className="aspect-[4/5] overflow-hidden bg-cream-dark">
        <Photo image={story.image} />
      </div>
      <div>
        <p className="text-[0.6875rem] font-medium tracking-[0.2em] text-gold-dark uppercase">
          {story.eyebrow}
        </p>
        <p className="mt-3 font-serif text-3xl leading-tight font-light text-ink">
          <Stars text={story.heading} />
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">{story.text}</p>
        {story.cta && (
          <span className="mt-5 inline-block border border-ink px-4 py-2 text-xs font-medium tracking-[0.15em] text-ink uppercase">
            {story.cta}
          </span>
        )}
      </div>
    </div>
  );
}
