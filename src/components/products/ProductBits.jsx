import { Eye, EyeOff, PencilLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/utils/format';
import { cn } from '@/utils/cn';

const STATUS_STYLE = {
  active: { className: 'bg-success/10 text-success', icon: Eye },
  draft: { className: 'bg-gold-light/70 text-gold-dark', icon: PencilLine },
  hidden: { className: 'bg-cream-dark text-muted', icon: EyeOff },
};

export function ProductStatusBadge({ status, className }) {
  const { t } = useTranslation();
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.hidden;
  const Icon = style.icon;
  return (
    <span
      title={t(`productStatus.${status}.help`, { defaultValue: '' })}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap',
        style.className,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {t(`productStatus.${status}.label`, { defaultValue: status })}
    </span>
  );
}

/** Selling price, MRP struck through and the discount, like the storefront. */
export function PriceCell({ price, mrp }) {
  const { t } = useTranslation();
  const off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  return (
    <span className="whitespace-nowrap">
      <span className="font-medium text-ink tabular-nums">{formatPrice(price)}</span>
      {off > 0 && (
        <span className="mt-0.5 block text-xs text-muted">
          <s className="tabular-nums">{formatPrice(mrp)}</s>{' '}
          <span className="text-success">{t('percentOff', { percent: off })}</span>
        </span>
      )}
    </span>
  );
}

/** "24 in stock" plus which sizes are low or sold out, in words. */
export function StockCell({ stock }) {
  const { t } = useTranslation();
  if (stock.allOut) {
    return <span className="text-sm font-medium text-danger">{t('stock.soldOut')}</span>;
  }
  return (
    <span className="block">
      <span className="text-sm text-ink tabular-nums">
        {t('stock.inStock', { count: stock.total })}
      </span>
      {stock.out.length > 0 && (
        <span className="mt-0.5 block text-xs text-danger">
          {t('stock.soldOutSizes', { sizes: stock.out.join(', ') })}
        </span>
      )}
      {stock.low.length > 0 && (
        <span className="mt-0.5 block text-xs text-warning">
          {t('stock.lowSizes', { sizes: stock.low.join(', ') })}
        </span>
      )}
    </span>
  );
}
