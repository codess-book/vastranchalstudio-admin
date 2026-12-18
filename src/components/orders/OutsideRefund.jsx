import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatPrice } from '@/utils/format';

/**
 * Razorpay keeps refusing a refund (shown after its last try): the team sends
 * the money another way (UPI / bank transfer) and records the transaction
 * number here, so it is never sent twice. `mutation` is the order's or the
 * return's "refunded outside" mutation; `id` is passed to it with the number.
 */
export function OutsideRefund({ amount, attempts, mutation, id, upiHint }) {
  const { t } = useTranslation();
  const [reference, setReference] = useState('');
  const [error, setError] = useState(null);
  const tries = attempts >= 3;

  return (
    <div className="space-y-3 border border-warning/40 bg-warning/10 p-4 text-sm">
      <p className="flex gap-2 font-medium text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
        {tries ? t('outsideRefund.title') : t('outsideRefund.retrying')}
      </p>
      <p className="text-ink">{t('outsideRefund.text', { amount: formatPrice(amount) })}</p>
      <ol className="list-decimal space-y-1 pl-5 text-ink">
        <li>{t('outsideRefund.step1')}</li>
        <li>{upiHint ?? t('outsideRefund.step2')}</li>
        <li>{t('outsideRefund.step3')}</li>
      </ol>
      <form
        noValidate
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!reference.trim()) {
            setError(t('outsideRefund.required'));
            return;
          }
          mutation.mutate(
            { id, reference: reference.trim() },
            {
              onSuccess: () => toast.success(t('outsideRefund.done')),
              onError: (err) => setError(err.message),
            },
          );
        }}
      >
        <Input
          id={`outside-refund-${id}`}
          label={t('outsideRefund.utr')}
          value={reference}
          onChange={(e) => {
            setReference(e.target.value);
            setError(null);
          }}
          placeholder={t('outsideRefund.utrPlaceholder')}
          error={error}
          className="min-w-56 flex-1"
        />
        <Button type="submit" variant="outline" loading={mutation.isPending}>
          {t('outsideRefund.button')}
        </Button>
      </form>
      <p className="text-xs text-muted">{t('outsideRefund.warning')}</p>
    </div>
  );
}
