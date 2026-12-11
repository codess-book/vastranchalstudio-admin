import { ImageOff } from 'lucide-react';
import { useImageSrc } from '@/features/media/mediaApi';
import { cn } from '@/utils/cn';

/** An <img> for any saved photo address (demo, uploaded or Cloudinary). */
export function StoredImage({ src, alt = '', className, ...props }) {
  const resolved = useImageSrc(src);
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
  return <img src={resolved} alt={alt} className={cn('bg-cream-dark', className)} {...props} />;
}
