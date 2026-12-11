import { useTranslation } from 'react-i18next';
import { RETURN_STATUS } from '@/features/returns/returnStatus';
import { cn } from '@/utils/cn';

const TONES = {
  gold: 'bg-gold-light/70 text-gold-dark',
  info: 'bg-info/10 text-info',
  success: 'bg-success/10 text-success',
  danger: 'bg-danger/10 text-danger',
};

export function ReturnStatusBadge({ status, className }) {
  const { t } = useTranslation();
  const meta = RETURN_STATUS[status];
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap',
        TONES[meta?.tone] ?? 'bg-cream-dark text-ink',
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {meta ? t(`returnStatus.${status}`) : status}
    </span>
  );
}
