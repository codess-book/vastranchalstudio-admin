import { ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StoredImage } from '@/components/media/StoredImage';
import { cn } from '@/utils/cn';

/**
 * A category as it appears in "Shop by category" on the home page: the photo
 * in a tall arch with a thin gold outline, and the name underneath. Same
 * shape as the storefront (components/home/CategoryArches.jsx).
 */
export function ArchPreview({ image, label, size = 'md', className }) {
  const { t } = useTranslation('categories');
  const small = size === 'sm';
  return (
    <figure className={cn(small ? 'w-14' : 'w-40', 'text-center', className)}>
      <div className="relative">
        {!small && (
          <span
            aria-hidden="true"
            className="absolute inset-0 translate-x-1.5 -translate-y-1.5 rounded-t-full border border-gold/45"
          />
        )}
        <div className="relative aspect-[3/4.3] overflow-hidden rounded-t-full bg-cream-dark">
          {image?.url ? (
            <StoredImage src={image.url} width={260} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-muted">
              <ImageOff className={small ? 'size-4' : 'size-6'} />
            </span>
          )}
        </div>
      </div>
      {!small && (
        <figcaption className="mt-3 font-serif text-lg leading-tight text-ink">
          {label || t('editor.namePreview')}
        </figcaption>
      )}
    </figure>
  );
}
