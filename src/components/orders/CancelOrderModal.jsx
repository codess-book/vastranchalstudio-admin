import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CustomerMessage } from '@/components/orders/CustomerMessage';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  CANCEL_REASONS,
  canComeBack,
  ORDER_STATUS,
  PARCEL_BACK_REASONS,
} from '@/features/orders/orderStatus';
import { formatPrice } from '@/utils/format';

/**
 * Cancels an order that has not left yet; once the courier has it, closes a
 * parcel that came back or was lost (the same steps, with other words).
 */
export function CancelOrderModal({ open, onOpenChange, order, pending, onSubmit }) {
  const { t } = useTranslation('orders');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [restock, setRestock] = useState(true);
  const [error, setError] = useState(null);
  const back = canComeBack(order.status);
  const words = back ? 'parcelBack' : 'cancel';
  // Only money actually taken goes back (by itself, through Razorpay).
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
      title={t(`${words}.title`, { number: order.number })}
      description={t(`${words}.description`)}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Select
          label={t('cancel.why')}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
            // A lost parcel has no pieces to put back.
            if (back) setRestock(e.target.value !== 'lost');
          }}
          error={error && !reason ? error : null}
        >
          <option value="">{t('cancel.choose')}</option>
          {(back ? PARCEL_BACK_REASONS : CANCEL_REASONS).map((r) => (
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
          <p className="mt-1 pl-6.5 text-xs text-muted">{t(`${words}.restockHint`)}</p>
        </div>
        {prepaid && (
          <p className="bg-info/10 px-3 py-2.5 text-xs leading-relaxed text-info">
            {t(order.paymentMethod === 'upi' ? 'cancel.refundUpi' : 'cancel.refundCard', {
              amount: formatPrice(order.total),
            })}
          </p>
        )}
        <CustomerMessage
          text={`${back ? 'Your order could not be delivered, so we have closed it.' : ORDER_STATUS.cancelled.customer}${prepaid ? ' Your refund is on its way.' : ''}`}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t(back ? 'parcelBack.keep' : 'cancel.keep')}
          </Button>
          <Button type="submit" className="bg-danger hover:bg-danger/90" loading={pending}>
            {t(`${words}.button`)}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
