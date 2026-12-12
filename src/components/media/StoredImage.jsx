import { ImageOff } from 'lucide-react';
import { sized, useImageSrc } from '@/features/media/mediaApi';
import { cn } from '@/utils/cn';

/**
 * An <img> for any saved photo address (demo, uploaded or Cloudinary).
 * width: how wide it shows, in CSS pixels; Cloudinary photos are then sent
 * at that size (twice it, for sharp phone screens) instead of the original.
 */
export function StoredImage({ src, alt = '', width, className, ...props }) {
  const resolved = sized(useImageSrc(src), width && width * 2);
  if (!resolved) {
    return (
      <span
        aria-hidden={!alt || undefined}
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={cn('grid place-items-center bg-cream-dark text-muted/60', className)}
      >
        {src ? null : <ImageOff className="size-1/3 max-h-6 max-w-6" />}
      </span>
    );
  }
  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn('bg-cream-dark', className)}
      {...props}
    />
  );
}
