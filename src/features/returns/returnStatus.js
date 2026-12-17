/**
 * Return and exchange requests. Same idea as orderStatus: the admin words live
 * in the wording files (common:returnStatus, returns:*); `customer` is what the
 * shopper is told, in English, like everything they see.
 */
export const RETURN_STATUS = {
  requested: {
    tone: 'gold',
    customer: 'We’ve got your return request and will reply within a day.',
  },
  pickup_scheduled: {
    tone: 'info',
    customer: 'Return approved. The courier will pick it up in 1–2 days. Keep the tags on.',
  },
  picked_up: {
    tone: 'info',
    customer: 'We’ve collected your return. We’ll check it and update you.',
  },
  completed: {
    tone: 'success',
    customer: null, // depends on refund or exchange; see the screens
  },
  rejected: {
    tone: 'danger',
    customer: null,
  },
  // The customer withdrew it before the pickup.
  cancelled: {
    tone: 'neutral',
    customer: null,
  },
};

/** Tabs on the Returns page; names in returns:tabs.<id || 'all'>. */
export const RETURN_TABS = [
  { id: 'requested' },
  { id: 'pickup_scheduled' },
  { id: 'picked_up' },
  { id: 'completed' },
  { id: 'rejected' },
  { id: 'cancelled' },
  { id: '' },
];

/** Why the customer is sending it back (chosen by them on the website). Words in returns:reasons. */
export const RETURN_REASONS = [
  'size-small',
  'size-large',
  'not-as-pictured',
  'quality',
  'damaged',
  'wrong-item',
  'changed-mind',
];

/**
 * Why a request was turned down, stored as a code. Admin words in
 * returns:rejectReasons; the English below goes into the message to the shopper.
 */
export const REJECT_REASONS = {
  worn: 'the tags were removed or the piece has been worn',
  late: 'it was sent after the return window',
  wrong_item: 'a different item was sent back',
  damaged_after: 'the item was damaged after delivery',
  other: 'it doesn’t meet our return policy',
};

/**
 * What goes back for returned pieces: what was paid for them, so their fair
 * share of any coupon discount is taken off. Delivery is not refunded.
 */
export function refundFor(order, item, quantity = item.quantity) {
  const gross = item.price * quantity;
  if (!order.discount || !order.subtotal) return gross;
  return gross - Math.round((order.discount * gross) / order.subtotal);
}
