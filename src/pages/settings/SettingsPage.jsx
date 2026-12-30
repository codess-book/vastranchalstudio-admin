import { Plus, TriangleAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { SaveBar } from '@/components/ui/SaveBar';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { INDIAN_STATES } from '@/config/indianStates';
import { suggestPrice } from '@/config/pricing';
import {
  formatPhone,
  missingForLaunch,
  useSaveSettings,
  useSettings,
} from '@/features/settings/settingsApi';
import { useDraft } from '@/lib/useDraft';
import { formatPrice } from '@/utils/format';

/** Tabs, left to right; words in settings:tabs.<id>, saved toasts in settings:saved.<id>. */
const TABS = ['store', 'legal', 'shipping', 'returns', 'topBar', 'customers', 'pricing'];

/** One settings tab: a form with its own save bar. */
function SectionForm({ section, value, children }) {
  const { t } = useTranslation('settings');
  const save = useSaveSettings();
  const form = useDraft(value);
  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { section, body: form.draft },
      {
        onSuccess: (clean) => {
          // Show what was stored (phone digits, lowercase email…).
          form.saved(clean);
          toast.success(t(`saved.${section}`));
        },
        onError: (err) => {
          if (err.field) form.setErrors({ [err.field]: err.message });
          toast.error(err.message);
        },
      },
    );
  };
  const set = (key) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    form.setDraft((d) => ({ ...d, [key]: v }));
    form.setErrors((errs) => ({ ...errs, [key]: null }));
  };
  return (
    <form onSubmit={submit} noValidate>
      {children({ ...form, set })}
      <SaveBar dirty={form.dirty} saving={save.isPending} onUndo={form.undo} />
    </form>
  );
}

function StoreForm({ value }) {
  const { t } = useTranslation('settings');
  return (
    <SectionForm section="store" value={value}>
      {({ draft, errors, set }) => (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title={t('store.card')} description={t('store.cardText')}>
            <div className="space-y-5">
              <Input
                label={t('store.name')}
                value={draft.name}
                onChange={set('name')}
                error={errors.name}
                maxLength={60}
              />
              <Input
                label={t('store.website')}
                value={draft.website}
                onChange={set('website')}
                error={errors.website}
                placeholder="vastranchalstudio.com"
                hint={t('store.websiteHint')}
              />
              <Input
                label={t('store.hours')}
                value={draft.supportHours}
                onChange={set('supportHours')}
                error={errors.supportHours}
                placeholder={t('store.hoursPlaceholder')}
                hint={t('store.hoursHint')}
              />
            </div>
          </Card>
          <Card title={t('store.reach')} description={t('store.reachText')}>
            <div className="space-y-5">
              <Input
                label={t('store.phone')}
                type="tel"
                inputMode="numeric"
                value={draft.phone}
                onChange={set('phone')}
                error={errors.phone}
                hint={
                  draft.phone && !errors.phone
                    ? t('store.phoneShows', {
                        phone: formatPhone(draft.phone.replace(/\D/g, '').slice(-10)),
                      })
                    : t('store.phoneHint')
                }
              />
              <Input
                label={t('store.whatsapp')}
                type="tel"
                inputMode="numeric"
                value={draft.whatsapp}
                onChange={set('whatsapp')}
                error={errors.whatsapp}
                hint={t('store.whatsappHint')}
              />
              <Input
                label={t('store.email')}
                type="email"
                value={draft.email}
                onChange={set('email')}
                error={errors.email}
                placeholder="hello@vastranchalstudio.com"
                hint={t('store.emailHint')}
              />
              <Input
                label={t('store.instagram')}
                value={draft.instagram}
                onChange={set('instagram')}
                error={errors.instagram}
                placeholder="vastranchal.studio"
                hint={t('store.instagramHint')}
              />
              <Input
                label={t('store.whatsappChannel')}
                value={draft.whatsappChannel ?? ''}
                onChange={set('whatsappChannel')}
                error={errors.whatsappChannel}
                placeholder="https://whatsapp.com/channel/…"
                hint={t('store.whatsappChannelHint')}
              />
            </div>
          </Card>
        </div>
      )}
    </SectionForm>
  );
}

function LegalForm({ value }) {
  const { t } = useTranslation('settings');
  return (
    <SectionForm section="legal" value={value}>
      {({ draft, setDraft, errors, setErrors, set }) => {
        const setAddress = (key) => (e) => {
          setDraft((d) => ({ ...d, address: { ...d.address, [key]: e.target.value } }));
          setErrors((errs) => ({ ...errs, [key]: null }));
        };
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title={t('legal.card')} description={t('legal.cardText')}>
              <div className="space-y-5">
                <Input
                  label={t('legal.name')}
                  value={draft.businessName}
                  onChange={set('businessName')}
                  error={errors.businessName}
                />
                <Input
                  label="GSTIN"
                  value={draft.gstin}
                  onChange={(e) =>
                    set('gstin')({ target: { value: e.target.value.toUpperCase() } })
                  }
                  error={errors.gstin}
                  maxLength={15}
                  placeholder="23ABCDE1234F1Z5"
                  hint={t('legal.gstinHint')}
                />
                <Input
                  label={t('legal.address')}
                  value={draft.address.line1}
                  onChange={setAddress('line1')}
                  error={errors.line1}
                  placeholder={t('legal.addressPlaceholder')}
                />
                <Input
                  label={t('legal.address2')}
                  value={draft.address.line2}
                  onChange={setAddress('line2')}
                  error={errors.line2}
                  placeholder={t('legal.address2Placeholder')}
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label={t('legal.city')}
                    value={draft.address.city}
                    onChange={setAddress('city')}
                    error={errors.city}
                  />
                  <Select
                    label={t('legal.state')}
                    value={draft.address.state}
                    onChange={setAddress('state')}
                    error={errors.state}
                  >
                    <option value="">{t('legal.choose')}</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Select>
                  <Input
                    label={t('legal.pincode')}
                    inputMode="numeric"
                    maxLength={6}
                    value={draft.address.pincode}
                    onChange={setAddress('pincode')}
                    error={errors.pincode}
                  />
                </div>
                <p className="text-xs text-muted">{t('legal.stateNote')}</p>
              </div>
            </Card>
            <Card title={t('legal.grievance')} description={t('legal.grievanceText')}>
              <div className="space-y-5">
                <Input
                  label={t('legal.grievanceName')}
                  value={draft.grievanceName}
                  onChange={set('grievanceName')}
                  error={errors.grievanceName}
                />
                <Input
                  label={t('legal.grievanceEmail')}
                  type="email"
                  value={draft.grievanceEmail}
                  onChange={set('grievanceEmail')}
                  error={errors.grievanceEmail}
                />
              </div>
            </Card>
          </div>
        );
      }}
    </SectionForm>
  );
}

function ShippingForm({ value }) {
  const { t } = useTranslation('settings');
  return (
    <SectionForm section="shipping" value={value}>
      {({ draft, errors, set }) => (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title={t('shipping.card')} description={t('shipping.cardText')}>
            <div className="space-y-5">
              <Input
                label={t('shipping.freeFrom')}
                type="number"
                min={0}
                value={draft.freeShippingMin}
                onChange={set('freeShippingMin')}
                error={errors.freeShippingMin}
                hint={t('shipping.freeFromHint')}
              />
              <Input
                label={t('shipping.fee')}
                type="number"
                min={0}
                value={draft.shippingFee}
                onChange={set('shippingFee')}
                error={errors.shippingFee}
              />
              <p className="bg-cream px-4 py-3 text-sm text-ink">
                {Number(draft.freeShippingMin) === 0
                  ? t('shipping.seesAlwaysFree')
                  : t('shipping.sees', {
                      min: formatPrice(Number(draft.freeShippingMin) || 0),
                      fee: formatPrice(Number(draft.shippingFee) || 0),
                    })}
              </p>
            </div>
          </Card>
          <div className="space-y-6">
            <Card title={t('shipping.cod')}>
              <div className="space-y-5">
                <Checkbox
                  label={t('shipping.codOn')}
                  checked={draft.codEnabled}
                  onChange={set('codEnabled')}
                />
                <Input
                  label={t('shipping.codLimit')}
                  type="number"
                  min={500}
                  value={draft.codLimit}
                  onChange={set('codLimit')}
                  error={errors.codLimit}
                  disabled={!draft.codEnabled}
                  hint={t('shipping.codLimitHint')}
                />
                <Input
                  label={t('shipping.codFee')}
                  type="number"
                  min={0}
                  max={500}
                  value={draft.codFee}
                  onChange={set('codFee')}
                  error={errors.codFee}
                  disabled={!draft.codEnabled}
                  hint={t('shipping.codFeeHint')}
                />
              </div>
            </Card>
            <Card title={t('shipping.time')} description={t('shipping.timeText')}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('shipping.dispatch')}
                  type="number"
                  min={1}
                  value={draft.dispatchHours}
                  onChange={set('dispatchHours')}
                  error={errors.dispatchHours}
                />
                <Input
                  label={t('shipping.days')}
                  value={draft.deliveryDays}
                  onChange={set('deliveryDays')}
                  error={errors.deliveryDays}
                  placeholder="3–7"
                />
              </div>
            </Card>
          </div>
        </div>
      )}
    </SectionForm>
  );
}

function ReturnsForm({ value }) {
  const { t } = useTranslation('settings');
  return (
    <SectionForm section="returns" value={value}>
      {({ draft, errors, set }) => (
        <Card title={t('returns.card')} description={t('returns.cardText')} className="max-w-2xl">
          <div className="space-y-5">
            <Input
              label={t('returns.days')}
              type="number"
              min={1}
              max={30}
              value={draft.returnDays}
              onChange={set('returnDays')}
              error={errors.returnDays}
              hint={t('returns.daysHint')}
            />
            <Input
              label={t('returns.refundDays')}
              value={draft.refundDays}
              onChange={set('refundDays')}
              error={errors.refundDays}
              placeholder="5–7"
              hint={t('returns.refundDaysHint')}
            />
          </div>
        </Card>
      )}
    </SectionForm>
  );
}

function TopBarForm({ value }) {
  const { t } = useTranslation('settings');
  return (
    <SectionForm section="topBar" value={value}>
      {({ draft, setDraft, errors, setErrors }) => {
        const setMessage = (i, text) => {
          setDraft((d) => ({ messages: d.messages.map((m, k) => (k === i ? text : m)) }));
          setErrors({});
        };
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title={t('topBar.card')} description={t('topBar.cardText')}>
              <div className="space-y-3">
                {draft.messages.map((m, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <Input
                      label={t('topBar.message', { n: i + 1 })}
                      labelClassName="sr-only"
                      className="flex-1"
                      value={m}
                      onChange={(e) => setMessage(i, e.target.value)}
                      error={errors[`messages.${i}`]}
                      maxLength={60}
                      placeholder={t('topBar.placeholder')}
                    />
                    <button
                      type="button"
                      aria-label={t('topBar.remove', { n: i + 1 })}
                      disabled={draft.messages.length === 1}
                      onClick={() =>
                        setDraft((d) => ({ messages: d.messages.filter((_, k) => k !== i) }))
                      }
                      className="mt-3 p-1.5 text-muted hover:text-danger disabled:opacity-25"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
                {errors.messages && <p className="text-xs text-danger">{errors.messages}</p>}
                {draft.messages.length < 4 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDraft((d) => ({ messages: [...d.messages, ''] }))}
                  >
                    <Plus className="size-4" /> {t('topBar.add')}
                  </Button>
                )}
              </div>
            </Card>
            <Card title={t('topBar.preview')}>
              <div className="bg-espresso px-4 py-2.5 text-center text-[11px] tracking-[0.18em] text-cream/90 uppercase">
                {draft.messages.filter(Boolean).join('  ·  ') || t('topBar.yours')}
              </div>
              <p className="mt-2 text-xs text-muted">{t('topBar.short')}</p>
            </Card>
          </div>
        );
      }}
    </SectionForm>
  );
}

function CustomersForm({ value }) {
  const { t } = useTranslation('settings');
  return (
    <SectionForm section="customers" value={value}>
      {({ draft, errors, set }) => (
        <Card title={t('customers.card')} className="max-w-2xl">
          <Input
            label={t('customers.topSpend')}
            type="number"
            min={1000}
            value={draft.topSpend}
            onChange={set('topSpend')}
            error={errors.topSpend}
            hint={t('customers.topSpendHint')}
          />
        </Card>
      )}
    </SectionForm>
  );
}

/** The costs behind the price helper on the product page (never shown to shoppers). */
function PricingForm({ value }) {
  const { t } = useTranslation('settings');
  return (
    <SectionForm section="pricing" value={value}>
      {({ draft, errors, set }) => {
        const example = suggestPrice(1500, {
          gatewayPercent: Number(draft.gatewayPercent) || 0,
          shipCost: Number(draft.shipCost) || 0,
          packCost: Number(draft.packCost) || 0,
          roundTo: draft.roundTo,
        });
        return (
          <Card title={t('pricing.card')} description={t('pricing.cardText')} className="max-w-2xl">
            <div className="space-y-5">
              <Input
                label={t('pricing.gateway')}
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={draft.gatewayPercent}
                onChange={set('gatewayPercent')}
                error={errors.gatewayPercent}
                hint={t('pricing.gatewayHint')}
              />
              <Input
                label={t('pricing.ship')}
                type="number"
                min={0}
                value={draft.shipCost}
                onChange={set('shipCost')}
                error={errors.shipCost}
                hint={t('pricing.shipHint')}
              />
              <Input
                label={t('pricing.pack')}
                type="number"
                min={0}
                value={draft.packCost}
                onChange={set('packCost')}
                error={errors.packCost}
                hint={t('pricing.packHint')}
              />
              <Select label={t('pricing.round')} value={draft.roundTo} onChange={set('roundTo')}>
                <option value="99">₹…99 (₹1,599, ₹1,699)</option>
                <option value="49">₹…49 or ₹…99 (₹1,649, ₹1,699)</option>
                <option value="none">{t('pricing.exact')}</option>
              </Select>
              {example && (
                <p className="bg-cream px-4 py-3 text-sm text-ink">
                  {t('pricing.example', { price: formatPrice(example) })}
                </p>
              )}
            </div>
          </Card>
        );
      }}
    </SectionForm>
  );
}

const FORMS = {
  store: StoreForm,
  legal: LegalForm,
  shipping: ShippingForm,
  returns: ReturnsForm,
  topBar: TopBarForm,
  customers: CustomersForm,
  pricing: PricingForm,
};

export default function SettingsPage() {
  const { t } = useTranslation('settings');
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'store';
  const { data, isPending } = useSettings();
  const missing = data ? missingForLaunch(data) : [];
  const Form = FORMS[tab];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      {missing.length > 0 && (
        <div className="mb-6 flex gap-3 border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <p>
            {t('missing')}{' '}
            {missing.map((m, i) => (
              <span key={m.id}>
                {i > 0 && ', '}
                <button
                  type="button"
                  onClick={() => setParams({ tab: m.section })}
                  className="font-medium underline underline-offset-2 hover:text-gold-dark"
                >
                  {t(`missingItems.${m.id}`)}
                </button>
              </span>
            ))}
            .
          </p>
        </div>
      )}
      <QueueTabs
        label={t('tabsLabel')}
        tabs={TABS.map((id) => ({ id, label: t(`tabs.${id}`) }))}
        value={tab}
        onChange={(id) => setParams(id === 'store' ? {} : { tab: id })}
      />
      {isPending ? <Skeleton className="h-96" /> : <Form key={tab} value={data[tab]} />}
    </>
  );
}
