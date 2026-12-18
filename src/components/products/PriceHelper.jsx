import { Calculator } from 'lucide-react';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { breakdown, DEFAULT_PRICING, suggestPrice } from '@/config/pricing';
import { useSettings } from '@/features/settings/settingsApi';
import { formatPrice } from '@/utils/format';

/** One line of "where the money goes". */
function Row({ label, value, strong }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={strong ? 'font-medium text-ink' : 'text-muted'}>{label}</dt>
      <dd className={strong ? 'font-semibold text-ink tabular-nums' : 'text-ink tabular-nums'}>
        {value}
      </dd>
    </div>
  );
}

function Split({ split, gst }) {
  const { t } = useTranslation('products');
  return (
    <dl className="space-y-1.5 text-sm">
      <Row label={t('helper.customerPays')} value={formatPrice(split.price)} />
      <Row label={t('helper.fee')} value={`− ${formatPrice(split.fee)}`} />
      {gst && (
        <Row
          label={t('helper.gst', { rate: Math.round(split.rate * 100) })}
          value={`− ${formatPrice(split.tax)}`}
        />
      )}
      <Row label={t('helper.ship')} value={`− ${formatPrice(split.ship)}`} />
      <Row label={t('helper.pack')} value={`− ${formatPrice(split.pack)}`} />
      <div className="border-t border-line pt-1.5">
        <Row label={t('helper.keep')} value={formatPrice(split.keep)} strong />
      </div>
    </dl>
  );
}

/**
 * "How much do you want to keep for one piece?" → the selling price, with
 * where every rupee goes (Razorpay, GST, Shiprocket, packing). Costs come
 * from Settings → Price helper; one click puts the price in the form.
 */
export function PriceHelper({ price }) {
  const { t } = useTranslation('products');
  const { setValue } = useFormContext();
  const { data: settings } = useSettings();
  const [keep, setKeep] = useState('');
  const pricing = settings?.pricing ?? DEFAULT_PRICING;
  const gst = Boolean(settings?.legal?.gstin);

  const wanted = Number(keep);
  const suggested = suggestPrice(wanted, pricing, { gst });
  const current = Number.isFinite(price) && price > 0 ? breakdown(price, pricing, { gst }) : null;

  return (
    <div className="border border-gold/40 bg-gold-light/20 p-4 sm:p-5">
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        <Calculator className="size-4 text-gold-dark" /> {t('helper.title')}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{t('helper.intro')}</p>

      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div className="space-y-3">
          <Input
            id="price-helper-keep"
            label={t('helper.wantLabel')}
            type="number"
            inputMode="numeric"
            min={1}
            value={keep}
            onChange={(e) => setKeep(e.target.value)}
            placeholder={t('helper.wantPlaceholder')}
            hint={t('helper.wantHint')}
          />
          {suggested && (
            <div className="bg-white px-4 py-3">
              <p className="text-sm text-muted">{t('helper.setPrice')}</p>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {formatPrice(suggested)}
              </p>
              <Button
                size="sm"
                variant="gold"
                className="mt-3"
                onClick={() =>
                  setValue('price', suggested, { shouldDirty: true, shouldValidate: true })
                }
                disabled={suggested === price}
              >
                {suggested === price
                  ? t('helper.used')
                  : t('helper.use', { price: formatPrice(suggested) })}
              </Button>
            </div>
          )}
        </div>

        <div>
          {suggested ? (
            <>
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
                {t('helper.atPrice', { price: formatPrice(suggested) })}
              </p>
              <Split split={breakdown(suggested, pricing, { gst })} gst={gst} />
            </>
          ) : current ? (
            <>
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
                {t('helper.atPrice', { price: formatPrice(current.price) })}
              </p>
              <Split split={current} gst={gst} />
            </>
          ) : (
            <p className="text-sm text-muted">{t('helper.empty')}</p>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted">
        <Trans
          t={t}
          i18nKey={gst ? 'helper.notesGst' : 'helper.notesNoGst'}
          components={{
            settings: (
              <Link to="/settings?tab=pricing" className="text-gold-dark hover:underline" />
            ),
          }}
        />
      </p>
    </div>
  );
}
