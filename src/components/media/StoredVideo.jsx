import { useImageSrc } from '@/features/media/mediaApi';
import { cn } from '@/utils/cn';

/** A <video> for any saved video address (demo, uploaded or Cloudinary). */
export function StoredVideo({ src, poster, className, ...props }) {
  const video = useImageSrc(src);
  const still = useImageSrc(poster);
  if (!video) return <span className={cn('block bg-espresso', className)} />;
  return (
    <video
      src={video}
      poster={still ?? undefined}
      className={cn('bg-espresso', className)}
      {...props}
    />
  );
}
