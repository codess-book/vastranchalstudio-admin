/**
 * Order statuses, in the order an order moves through them. Their words are in
 * the locales: common:orderStatus.<id> (the name) and orders:steps.<id>
 * (.action: the button that moves an order INTO this status; .help).
 *
 * tone:     badge colour
 * customer: the gist of the email the customer gets when it happens (sent by
 *           the backend in English, like the website; shown so the team
 *           knows what goes out). null: no email for that step.
 */
export const ORDER_STATUS = {
  placed: {
    tone: 'gold',
    customer: 'Thank you! We’ve got your order and will confirm it shortly.',
  },
  confirmed: { tone: 'info', customer: null },
  packed: { tone: 'info', customer: null },
  shipped: {
    tone: 'neutral',
    customer: 'Your order is on its way! Track it with the link below.',
  },
  out_for_delivery: {
    tone: 'neutral',
    customer: 'Your order arrives today. Please keep your phone close.',
  },
  delivered: {
    tone: 'success',
    customer: 'Delivered! We hope you love it. Returns are open for 7 days.',
  },
  cancelled: { tone: 'danger', customer: 'Your order has been cancelled.' },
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

/**
 * The courier has it, but it never reached the customer ("RTO"): the order is
 * closed with one of these reasons (words: orders:cancelReasons.<id>).
 */
export const canComeBack = (status) => ['shipped', 'out_for_delivery'].includes(status);
export const PARCEL_BACK_REASONS = ['refused', 'undelivered', 'lost'];

/** List tabs: the day's work, left to right (words: orders:tabs.<id || all>). */
export const ORDER_TABS = [
  { id: 'placed', statuses: ['placed'] },
  { id: 'confirmed', statuses: ['confirmed'] },
  { id: 'packed', statuses: ['packed'] },
  { id: 'transit', statuses: ['shipped', 'out_for_delivery'] },
  { id: 'delivered', statuses: ['delivered'] },
  { id: 'cancelled', statuses: ['cancelled'] },
  { id: '', statuses: null },
];

/** Payment methods: cod, upi, card (words: common:payment.<id>). */
export const PAYMENT_METHODS = ['cod', 'upi', 'card', 'online'];

/** Badge colour per payment status (words: orders:paymentStatus.<id>). */
export const PAYMENT_STATUS = {
  pending: { tone: 'gold' },
  paid: { tone: 'success' },
  refunded: { tone: 'neutral' },
  not_charged: { tone: 'neutral' },
  refund_due: { tone: 'gold' },
};

/** Courier names are brand names; 'other' is shown as orders:ship.otherCourier. */
export const COURIERS = ['Delhivery', 'Blue Dart', 'Xpressbees', 'DTDC', 'India Post', 'other'];

/** Why the store cancels; saved as the code (words: orders:cancelReasons.<id>). */
export const CANCEL_REASONS = [
  'out_of_stock',
  'customer_asked',
  'unreachable',
  'not_serviceable',
  'suspected_fake',
  'other',
];
