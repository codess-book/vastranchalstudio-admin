import { PHOTO_RULES } from '@/config/catalog';

/** Plain-words problems with a photo's size or shape (never blocks saving). */
export function photoWarnings(image) {
  if (!image.width || !image.height) return [];
  const warnings = [];
  if (image.width < PHOTO_RULES.minWidth) {
    warnings.push(`Small photo (${image.width} px wide), may look blurry when zoomed.`);
  }
  if (Math.abs(image.width / image.height - PHOTO_RULES.ratio) > 0.06) {
    warnings.push(
      image.width > image.height
        ? 'Landscape photo: the sides will be cut off. Use a standing (portrait) photo.'
        : 'Not 3:4 in shape: a little of the top or bottom will be cut off. Check the preview.',
    );
  }
  return warnings;
}
