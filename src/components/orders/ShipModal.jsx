import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  title,
  description,
  confirmLabel,
  customerText,
  pending,
  onSubmit,
}) {
  const { t } = useTranslation('orders');
  const [courier, setCourier] = useState(COURIERS[0]);
  const [trackingId, setTrackingId] = useState('');
  const [error, setError] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    if (trackingId.trim().length < 6) {
      setError(t('ship.trackingError'));
      return;
    }
    setError(null);
    onSubmit({ courier, trackingId: trackingId.trim() });
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title ?? t('ship.title')}
      description={description ?? t('ship.description')}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Select
          label={t('ship.courier')}
          value={courier}
          onChange={(e) => setCourier(e.target.value)}
        >
          {COURIERS.map((c) => (
            <option key={c} value={c}>
              {c === 'other' ? t('ship.otherCourier') : c}
            </option>
          ))}
        </Select>
        <Input
          label={t('ship.tracking')}
          value={trackingId}
          onChange={(e) => setTrackingId(e.target.value)}
          placeholder={t('ship.trackingPlaceholder')}
          autoComplete="off"
          error={error}
          autoFocus
        />
        <CustomerMessage text={customerText} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('ship.notYet')}
          </Button>
          <Button type="submit" variant="gold" loading={pending}>
            {confirmLabel ?? t('ship.confirm')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
