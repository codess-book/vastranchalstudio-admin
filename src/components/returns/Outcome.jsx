import { ArrowRightLeft, Undo2 } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { formatPrice } from '@/utils/format';

/** "Refund ₹1,899" or "Exchange for M". */
export function Outcome({ item, refundAmount }) {
  const { t } = useTranslation('returns');
  return item.action === 'exchange' ? (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink">
      <ArrowRightLeft className="size-3.5 text-gold-dark" />
      <span>
        <Trans
          t={t}
          i18nKey="outcome.exchange"
          values={{ size: item.exchangeSize }}
          components={{ b: <span className="font-semibold" /> }}
        />
      </span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink">
      <Undo2 className="size-3.5 text-gold-dark" />
      <span>
        <Trans
          t={t}
          i18nKey="outcome.refund"
          values={{ amount: formatPrice(refundAmount) }}
          components={{ b: <span className="font-semibold tabular-nums" /> }}
        />
      </span>
    </span>
  );
}
