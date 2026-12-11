import { useState } from 'react';
import { CustomerMessage } from '@/components/orders/CustomerMessage';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { COURIERS } from '@/features/orders/orderStatus';

/**
 * Courier and tracking number for a parcel. Once Shiprocket is connected
 * this becomes "Book pickup" and both come back from Shiprocket.
 */
export function ShipModal({
  open,
  onOpenChange,
  title = 'Hand to courier',
  description = 'Enter the courier and the tracking number from their receipt or app.',
  confirmLabel = 'Mark as shipped',
  customerText,
  pending,
  onSubmit,
}) {
  const [courier, setCourier] = useState(COURIERS[0]);
  const [trackingId, setTrackingId] = useState('');
  const [error, setError] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    if (trackingId.trim().length < 6) {
      setError('Enter the tracking number (at least 6 characters).');
      return;
    }
    setError(null);
    onSubmit({ courier, trackingId: trackingId.trim() });
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Select label="Courier" value={courier} onChange={(e) => setCourier(e.target.value)}>
          {COURIERS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Input
          label="Tracking number (AWB)"
          value={trackingId}
          onChange={(e) => setTrackingId(e.target.value)}
          placeholder="e.g. 1234 5678 9012"
          autoComplete="off"
          error={error}
          autoFocus
        />
        <CustomerMessage text={customerText} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Not yet
          </Button>
          <Button type="submit" variant="gold" loading={pending}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
