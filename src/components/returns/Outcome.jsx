import { ArrowRightLeft, Undo2 } from 'lucide-react';
import { formatPrice } from '@/utils/format';

/** "Refund ₹1,899" or "Exchange for M". */
export function Outcome({ item, refundAmount }) {
  return item.action === 'exchange' ? (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink">
      <ArrowRightLeft className="size-3.5 text-gold-dark" /> Exchange for{' '}
      <span className="font-semibold">{item.exchangeSize}</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink">
      <Undo2 className="size-3.5 text-gold-dark" /> Refund{' '}
      <span className="font-semibold tabular-nums">{formatPrice(refundAmount)}</span>
    </span>
  );
}
