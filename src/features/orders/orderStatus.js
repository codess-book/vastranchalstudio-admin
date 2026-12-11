/**
 * Order statuses in plain words, in the order an order moves through them.
 *
 * tone:     badge colour
 * action:   the button that moves an order INTO this status
 * customer: the SMS / WhatsApp the customer gets when it happens (sent by
 *           the backend; shown in the admin so the team knows what goes out)
 */
export const ORDER_STATUS = {
  placed: {
    label: 'New',
    tone: 'gold',
    customer: 'Thank you! We’ve got your order and will confirm it shortly.',
  },
  confirmed: {
    label: 'Confirmed',
    tone: 'info',
    action: 'Confirm order',
    help: 'You’ve checked the order and will pack it.',
    customer: 'Your order is confirmed and will be packed soon.',
  },
  packed: {
    label: 'Packed',
    tone: 'info',
    action: 'Mark as packed',
    help: 'Every piece is packed and the parcel is ready for the courier.',
    customer: null,
  },
  shipped: {
    label: 'Shipped',
    tone: 'neutral',
    action: 'Hand to courier',
    help: 'The courier has picked up the parcel.',
    customer: 'Your order is on its way! Track it with the link below.',
  },
  out_for_delivery: {
    label: 'Out for delivery',
    tone: 'neutral',
    action: 'Mark out for delivery',
    help: 'Usually updated by the courier automatically.',
    customer: 'Your order arrives today. Please keep your phone close.',
  },
  delivered: {
    label: 'Delivered',
    tone: 'success',
    action: 'Mark as delivered',
    help: 'Usually updated by the courier automatically.',
    customer: 'Delivered! We hope you love it. Returns are open for 7 days.',
  },
  cancelled: {
    label: 'Cancelled',
    tone: 'danger',
    customer: 'Your order has been cancelled.',
  },
};

/** The normal path; each status's next step is the one after it. */
export const ORDER_FLOW = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const nextStatus = (status) => {
  const i = ORDER_FLOW.indexOf(status);
  return i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : null;
};

/** Orders can be cancelled until the courier has them. */
export const canCancel = (status) => ['placed', 'confirmed', 'packed'].includes(status);

/** List tabs: the day's work, left to right. */
export const ORDER_TABS = [
  { id: 'placed', label: 'To confirm', statuses: ['placed'] },
  { id: 'confirmed', label: 'To pack', statuses: ['confirmed'] },
  { id: 'packed', label: 'To ship', statuses: ['packed'] },
  { id: 'transit', label: 'On the way', statuses: ['shipped', 'out_for_delivery'] },
  { id: 'delivered', label: 'Delivered', statuses: ['delivered'] },
  { id: 'cancelled', label: 'Cancelled', statuses: ['cancelled'] },
  { id: '', label: 'All', statuses: null },
];

export const PAYMENT_METHODS = {
  cod: 'Cash on delivery',
  upi: 'UPI',
  card: 'Card',
};

export const PAYMENT_STATUS = {
  pending: { label: 'To collect on delivery', tone: 'gold' },
  paid: { label: 'Paid', tone: 'success' },
  refunded: { label: 'Refunded', tone: 'neutral' },
  not_charged: { label: 'Not charged', tone: 'neutral' },
};

export const COURIERS = ['Delhivery', 'Blue Dart', 'Xpressbees', 'DTDC', 'India Post', 'Other'];

export const CANCEL_REASONS = [
  'Out of stock',
  'Customer asked to cancel',
  'Couldn’t reach the customer (COD)',
  'Address is not serviceable',
  'Suspected fake order',
  'Other',
];
