import { PHOTO_RULES } from '@/config/catalog';
import i18n from '@/i18n';

const shape = (ratio) => {
  if (Math.abs(ratio - 1) < 0.01) return i18n.t('common:photo.square');
  if (ratio > 1) return i18n.t('common:photo.landscape');
  return i18n.t('common:photo.portrait');
};

/**
 * Plain-words problems with a photo's size or shape (never blocks saving).
 * rules: { ratio, minWidth, name? }; products use PHOTO_RULES (3:4).
 */
export function photoWarnings(image, rules = PHOTO_RULES) {
  if (!image?.width || !image?.height) return [];
  const warnings = [];
  if (image.width < rules.minWidth) {
    warnings.push(i18n.t('common:photo.small', { width: image.width }));
  }
  const ratio = image.width / image.height;
  if (Math.abs(ratio - rules.ratio) / rules.ratio > 0.08) {
    warnings.push(
      ratio > 1 !== rules.ratio > 1 && Math.abs(rules.ratio - 1) > 0.01
        ? i18n.t('common:photo.wrongShape', { shape: shape(ratio), needs: shape(rules.ratio) })
        : i18n.t('common:photo.edges'),
    );
  }
  return warnings;
}
