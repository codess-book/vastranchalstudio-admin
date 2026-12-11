import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { StoredImage } from '@/components/media/StoredImage';
import { formatPrice } from '@/utils/format';

/** Best sellers for the chosen dates, by pieces sold. */
export function TopProducts({ products }) {
  const { t } = useTranslation('dashboard');
  if (products.length === 0) {
    return <p className="text-sm text-muted">{t('bestSellers.empty')}</p>;
  }
  return (
    <ol className="space-y-3">
      {products.map((product, i) => (
        <li key={product.slug} className="flex items-center gap-3">
          <span className="w-4 shrink-0 text-xs font-medium text-muted tabular-nums">{i + 1}</span>
          <StoredImage
            src={product.image}
            loading="lazy"
            className="size-12 shrink-0 bg-cream-dark object-cover object-top"
          />
          <span className="min-w-0 flex-1">
            <Link
              to={`/products/${product.id}`}
              className="line-clamp-2 text-sm leading-snug text-ink hover:text-gold-dark hover:underline"
            >
              {product.name}
            </Link>
            <span className="mt-0.5 block text-xs text-muted tabular-nums">
              {formatPrice(product.revenue)}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block text-base font-semibold text-ink tabular-nums">
              {product.units}
            </span>
            <span className="block text-[0.6875rem] text-muted">{t('bestSellers.sold')}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
