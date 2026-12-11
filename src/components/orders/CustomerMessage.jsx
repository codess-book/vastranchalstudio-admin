import { MessageSquareText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

/**
 * "Customer gets: …" so the team knows what a button sends out. The message
 * itself stays in English: it is exactly what the customer receives.
 */
export function CustomerMessage({ text, className }) {
  const { t } = useTranslation('orders');
  if (!text) return null;
  return (
    <p
      className={cn(
        'flex gap-2 bg-cream/70 px-3 py-2.5 text-xs leading-relaxed text-muted',
        className,
      )}
    >
      <MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-gold-dark" />
      <span>
        <span className="font-medium text-ink">{t('customerGets')}</span>{' '}
        <span lang="en">{`“${text}”`}</span>
      </span>
    </p>
  );
}
