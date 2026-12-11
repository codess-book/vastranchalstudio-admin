import { PHOTO_RULES } from '@/config/catalog';

const shape = (ratio) => {
  if (Math.abs(ratio - 1) < 0.01) return 'square';
  if (ratio > 1) return 'landscape (wider than tall)';
  return 'portrait (taller than wide)';
};

/**
 * Plain-words problems with a photo's size or shape (never blocks saving).
 * rules: { ratio, minWidth, name? }; products use PHOTO_RULES (3:4).
 */
export function photoWarnings(image, rules = PHOTO_RULES) {
  if (!image?.width || !image?.height) return [];
  const warnings = [];
  if (image.width < rules.minWidth) {
    warnings.push(`Small photo (${image.width} px wide), it may look blurry on big screens.`);
  }
  const ratio = image.width / image.height;
  if (Math.abs(ratio - rules.ratio) / rules.ratio > 0.08) {
    warnings.push(
      ratio > 1 !== rules.ratio > 1 && Math.abs(rules.ratio - 1) > 0.01
        ? `This photo is ${shape(ratio)}, but this spot needs ${shape(rules.ratio)}. A lot will be cut off: check the preview.`
        : 'A different shape from this spot, so a little of the edges will be cut off. Check the preview.',
    );
  }
  return warnings;
}
