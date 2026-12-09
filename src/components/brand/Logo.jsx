import fullLight from '@/assets/brand/logo-full-light.webp';
import full from '@/assets/brand/logo-full.webp';
import mark48 from '@/assets/brand/logo-mark-48.png';
import mark96 from '@/assets/brand/logo-mark-96.png';
import mark144 from '@/assets/brand/logo-mark-144.png';
import markLight from '@/assets/brand/logo-mark-light.webp';
import { cn } from '@/utils/cn';

// Intrinsic aspect ratios (width / height) of the artwork, to avoid layout shift.
const MARK_RATIO = 475 / 447;
const FULL_RATIO = 1306 / 726;

/**
 * Brand logo.
 *  - variant="mark" (default): the V-wing symbol only, used in the navbar.
 *  - variant="full": symbol + VASTRANCHAL STUDIO, used in footer / auth pages.
 *  - tone="light": single-colour cream version for plum or dark backgrounds.
 *
 * `height` is in CSS pixels; width follows the artwork's aspect ratio.
 */
export function Logo({ variant = 'mark', tone = 'color', height = 40, className = '' }) {
  const isMark = variant === 'mark';
  const width = Math.round(height * (isMark ? MARK_RATIO : FULL_RATIO));

  let src;
  let srcSet;
  if (isMark && tone === 'color') {
    // Pre-sized files for 1x / 2x / 3x screens keep the navbar download tiny.
    src = mark48;
    srcSet = `${mark48} 51w, ${mark96} 102w, ${mark144} 153w`;
  } else if (isMark) {
    src = markLight;
  } else {
    src = tone === 'light' ? fullLight : full;
  }

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? `${width}px` : undefined}
      width={width}
      height={height}
      alt="Vastranchal Studio"
      decoding="async"
      // Tailwind's base styles set img { height: auto }, which ignores the
      // height attribute, so the height is applied through CSS instead.
      style={{ '--logo-h': `${height}px` }}
      className={cn('h-(--logo-h) w-auto', className)}
    />
  );
}
