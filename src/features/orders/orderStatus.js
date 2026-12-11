/**
 * Order statuses in plain words, in the order an order moves through them.
 * `tone` picks the badge colour; `next` is what the team does next.
 */
export const ORDER_STATUS = {
  placed: { label: 'New', tone: 'gold', next: 'Confirm it' },
  confirmed: { label: 'Confirmed', tone: 'info', next: 'Pack it' },
  packed: { label: 'Packed', tone: 'info', next: 'Hand to courier' },
  shipped: { label: 'Shipped', tone: 'neutral', next: 'On its way' },
  out_for_delivery: { label: 'Out for delivery', tone: 'neutral', next: 'Arriving today' },
  delivered: { label: 'Delivered', tone: 'success', next: null },
  cancelled: { label: 'Cancelled', tone: 'danger', next: null },
};

export const PAYMENT_METHODS = {
  cod: 'Cash on delivery',
  upi: 'UPI',
  card: 'Card',
};
