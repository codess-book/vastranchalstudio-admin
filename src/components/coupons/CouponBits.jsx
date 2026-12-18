import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

/** Working / Starts later / Ended / Used up / Turned off. */
export function CouponStatePill({ state }) {
  const { t } = useTranslation('coupons');
  return (
    <span
      className={cn(
        'inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        state.live
          ? 'bg-success/10 text-success'
          : state.id === 'scheduled'
            ? 'bg-info/10 text-info'
            : 'bg-cream-dark text-ink',
      )}
    >
      {t(`state.${state.id}`)}
    </span>
  );
}
