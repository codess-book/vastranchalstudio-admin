import { useState } from 'react';
import { CustomerMessage } from '@/components/orders/CustomerMessage';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { CANCEL_REASONS, ORDER_STATUS } from '@/features/orders/orderStatus';
import { formatPrice } from '@/utils/format';

export function CancelOrderModal({ open, onOpenChange, order, pending, onSubmit }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [restock, setRestock] = useState(true);
  const [error, setError] = useState(null);
  const prepaid = order.paymentMethod !== 'cod';

  const submit = (e) => {
    e.preventDefault();
    if (!reason) {
      setError('Choose why it’s being cancelled.');
      return;
    }
    if (reason === 'Other' && !note.trim()) {
      setError('Write a short reason.');
      return;
    }
    onSubmit({ reason, note, restock });
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Cancel order #${order.number}?`}
      description="This can’t be undone. The customer will be told straight away."
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Select
          label="Why?"
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
          }}
          error={error && !reason ? error : null}
        >
          <option value="">Choose a reason…</option>
          {CANCEL_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
        <Textarea
          label="Note (only your team sees it)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="[&_textarea]:min-h-20"
          error={error && reason === 'Other' ? error : null}
        />
        <div>
          <Checkbox
            label="Put the pieces back in stock"
            checked={restock}
            onChange={(e) => setRestock(e.target.checked)}
          />
          <p className="mt-1 pl-6.5 text-xs text-muted">
            Untick if the pieces are damaged or already gone.
          </p>
        </div>
        {prepaid && (
          <p className="bg-info/10 px-3 py-2.5 text-xs leading-relaxed text-info">
            {formatPrice(order.total)} goes back to the customer’s{' '}
            {order.paymentMethod === 'upi' ? 'UPI account' : 'card'} automatically, usually in 5–7
            working days.
          </p>
        )}
        <CustomerMessage
          text={`${ORDER_STATUS.cancelled.customer}${prepaid ? ' Your refund is on its way.' : ''}`}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep the order
          </Button>
          <Button type="submit" className="bg-danger hover:bg-danger/90" loading={pending}>
            Cancel order
          </Button>
        </div>
      </form>
    </Modal>
  );
}
