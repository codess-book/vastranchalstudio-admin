import { sized, sizedVideo, useImageSrc } from '@/features/media/mediaApi';
import { cn } from '@/utils/cn';

/**
 * A <video> for any saved video address (demo or Cloudinary). Cloudinary
 * videos play their phone-sized copy, the one shoppers get.
 */
export function StoredVideo({ src, poster, className, ...props }) {
  const video = sizedVideo(useImageSrc(src));
  const still = sized(useImageSrc(poster), 540);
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
