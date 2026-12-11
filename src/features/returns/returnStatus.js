/**
 * Return and exchange requests, in plain words. Same idea as orderStatus:
 * `action` moves a request INTO the status; `customer` is what they're told.
 */
export const RETURN_STATUS = {
  requested: {
    label: 'To review',
    tone: 'gold',
    customer: 'We’ve got your return request and will reply within a day.',
  },
  pickup_scheduled: {
    label: 'Pickup booked',
    tone: 'info',
    action: 'Approve and book pickup',
    customer: 'Return approved. The courier will pick it up in 1–2 days. Keep the tags on.',
  },
  picked_up: {
    label: 'To check',
    tone: 'info',
    action: 'Mark as picked up',
    customer: 'We’ve collected your return. We’ll check it and update you.',
  },
  completed: {
    label: 'Done',
    tone: 'success',
    customer: null, // depends on refund or exchange; see the screens
  },
  rejected: {
    label: 'Rejected',
    tone: 'danger',
    customer: null,
  },
};

export const RETURN_TABS = [
  { id: 'requested', label: 'To review' },
  { id: 'pickup_scheduled', label: 'Pickup booked' },
  { id: 'picked_up', label: 'To check' },
  { id: 'completed', label: 'Done' },
  { id: 'rejected', label: 'Rejected' },
  { id: '', label: 'All' },
];

/** Why the customer is sending it back (chosen by them on the website). */
export const RETURN_REASONS = {
  'size-small': 'Too small',
  'size-large': 'Too large',
  colour: 'Colour not as expected',
  damaged: 'Damaged or faulty',
  'not-as-shown': 'Looks different from the photos',
};

export const REJECT_REASONS = [
  'Tags removed or piece has been worn',
  'Returned after the 7-day window',
  'Different item sent back',
  'Item damaged after delivery',
  'Other',
];

/**
 * What goes back for returned pieces: what was paid for them, so their fair
 * share of any coupon discount is taken off. Delivery is not refunded.
 */
export function refundFor(order, item, quantity = item.quantity) {
  const gross = item.price * quantity;
  if (!order.discount || !order.subtotal) return gross;
  return gross - Math.round((order.discount * gross) / order.subtotal);
}
