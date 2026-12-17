import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CustomerMessage } from '@/components/orders/CustomerMessage';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { CANCEL_REASONS, ORDER_STATUS } from '@/features/orders/orderStatus';
import { formatPrice } from '@/utils/format';

export function CancelOrderModal({ open, onOpenChange, order, pending, onSubmit }) {
  const { t } = useTranslation('orders');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [restock, setRestock] = useState(true);
  const [error, setError] = useState(null);
  // Only money actually taken goes back (TODO(O3): Razorpay refunds).
  const prepaid = order.paymentMethod !== 'cod' && order.paymentStatus === 'paid';

  const submit = (e) => {
    e.preventDefault();
    if (!reason) {
      setError(t('cancel.reasonError'));
      return;
    }
    if (reason === 'other' && !note.trim()) {
      setError(t('cancel.noteError'));
      return;
    }
    onSubmit({ reason, note, restock });
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('cancel.title', { number: order.number })}
      description={t('cancel.description')}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Select
          label={t('cancel.why')}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
          }}
          error={error && !reason ? error : null}
        >
          <option value="">{t('cancel.choose')}</option>
          {CANCEL_REASONS.map((r) => (
            <option key={r} value={r}>
              {t(`cancelReasons.${r}`)}
            </option>
          ))}
        </Select>
        <Textarea
          label={t('cancel.note')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="[&_textarea]:min-h-20"
          error={error && reason === 'other' ? error : null}
        />
        <div>
          <Checkbox
            label={t('cancel.restock')}
            checked={restock}
            onChange={(e) => setRestock(e.target.checked)}
          />
          <p className="mt-1 pl-6.5 text-xs text-muted">{t('cancel.restockHint')}</p>
        </div>
        {prepaid && (
          <p className="bg-info/10 px-3 py-2.5 text-xs leading-relaxed text-info">
            {t(order.paymentMethod === 'upi' ? 'cancel.refundUpi' : 'cancel.refundCard', {
              amount: formatPrice(order.total),
            })}
          </p>
        )}
        <CustomerMessage
          text={`${ORDER_STATUS.cancelled.customer}${prepaid ? ' Your refund is on its way.' : ''}`}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel.keep')}
          </Button>
          <Button type="submit" className="bg-danger hover:bg-danger/90" loading={pending}>
            {t('cancel.button')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
