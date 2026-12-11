import { useTranslation } from 'react-i18next';
import { ORDER_STATUS } from '@/features/orders/orderStatus';
import { cn } from '@/utils/cn';

const TONES = {
  gold: 'bg-gold-light/70 text-gold-dark',
  info: 'bg-info/10 text-info',
  neutral: 'bg-cream-dark text-ink',
  success: 'bg-success/10 text-success',
  danger: 'bg-danger/10 text-danger',
};

export function OrderStatusBadge({ status, className }) {
  const { t } = useTranslation();
  const tone = ORDER_STATUS[status]?.tone ?? 'neutral';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {t(`orderStatus.${status}`, { defaultValue: status })}
    </span>
  );
}
