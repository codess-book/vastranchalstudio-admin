import { Plus, TriangleAlert, X } from 'lucide-react';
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

const TABS = [
  { id: 'store', label: 'Store details' },
  { id: 'legal', label: 'Business & GST' },
  { id: 'shipping', label: 'Delivery & COD' },
  { id: 'returns', label: 'Returns' },
  { id: 'topBar', label: 'Top bar' },
  { id: 'customers', label: 'Customers' },
  { id: 'pricing', label: 'Price helper' },
];

const SAVED = {
  store: 'Store details saved',
  legal: 'Business details saved',
  shipping: 'Delivery rules saved',
  returns: 'Return rules saved',
  topBar: 'Top bar saved',
  customers: 'Customer rules saved',
};

/** One settings tab: a form with its own save bar. */
function SectionForm({ section, value, children }) {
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
          toast.success(SAVED[section]);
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
  return (
    <SectionForm section="store" value={value}>
      {({ draft, errors, set }) => (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Your store" description="Shown in the website header, emails and slips.">
            <div className="space-y-5">
              <Input
                label="Store name"
                value={draft.name}
                onChange={set('name')}
                error={errors.name}
                maxLength={60}
              />
              <Input
                label="Website address"
                value={draft.website}
                onChange={set('website')}
                error={errors.website}
                placeholder="vastranchalstudio.com"
                hint="Printed on packing slips."
              />
              <Input
                label="Support hours"
                value={draft.supportHours}
                onChange={set('supportHours')}
                error={errors.supportHours}
                placeholder="Mon to Sat, 10 am to 7 pm"
                hint="On the Contact page."
              />
            </div>
          </Card>
          <Card
            title="How customers reach you"
            description="On the Contact page, the website footer and order emails."
          >
            <div className="space-y-5">
              <Input
                label="Phone"
                type="tel"
                inputMode="numeric"
                value={draft.phone}
                onChange={set('phone')}
                error={errors.phone}
                hint={
                  draft.phone && !errors.phone
                    ? `Shows as ${formatPhone(draft.phone.replace(/\D/g, '').slice(-10))}`
                    : '10-digit mobile number.'
                }
              />
              <Input
                label="WhatsApp number"
                type="tel"
                inputMode="numeric"
                value={draft.whatsapp}
                onChange={set('whatsapp')}
                error={errors.whatsapp}
                hint="The green “Chat on WhatsApp” button opens a chat with this number."
              />
              <Input
                label="Support email"
                type="email"
                value={draft.email}
                onChange={set('email')}
                error={errors.email}
                placeholder="hello@vastranchalstudio.com"
                hint="Needed before launch: payment providers ask for it."
              />
              <Input
                label="Instagram name"
                value={draft.instagram}
                onChange={set('instagram')}
                error={errors.instagram}
                placeholder="vastranchal.studio"
                hint="Just the name, without @. Used for the Instagram links and the reels section."
              />
            </div>
          </Card>
        </div>
      )}
    </SectionForm>
  );
}

function LegalForm({ value }) {
  return (
    <SectionForm section="legal" value={value}>
      {({ draft, setDraft, errors, setErrors, set }) => {
        const setAddress = (key) => (e) => {
          setDraft((d) => ({ ...d, address: { ...d.address, [key]: e.target.value } }));
          setErrors((errs) => ({ ...errs, [key]: null }));
        };
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card
              title="Registered business"
              description="Printed on GST invoices and the policy pages. Check with your CA."
            >
              <div className="space-y-5">
                <Input
                  label="Registered business name"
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
                  hint="15 letters and numbers, from your GST certificate."
                />
                <Input
                  label="Address"
                  value={draft.address.line1}
                  onChange={setAddress('line1')}
                  error={errors.line1}
                  placeholder="Shop / building, street"
                />
                <Input
                  label="Address, second line (optional)"
                  value={draft.address.line2}
                  onChange={setAddress('line2')}
                  error={errors.line2}
                  placeholder="Area, landmark"
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="City"
                    value={draft.address.city}
                    onChange={setAddress('city')}
                    error={errors.city}
                  />
                  <Select
                    label="State"
                    value={draft.address.state}
                    onChange={setAddress('state')}
                    error={errors.state}
                  >
                    <option value="">Choose…</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Select>
                  <Input
                    label="Pincode"
                    inputMode="numeric"
                    maxLength={6}
                    value={draft.address.pincode}
                    onChange={setAddress('pincode')}
                    error={errors.pincode}
                  />
                </div>
                <p className="text-xs text-muted">
                  The state decides the GST on invoices: same state as the customer means CGST +
                  SGST, another state means IGST.
                </p>
              </div>
            </Card>
            <Card
              title="Grievance officer"
              description="Indian e-commerce rules ask every online store to name one person who handles complaints. Shown on the Contact page."
            >
              <div className="space-y-5">
                <Input
                  label="Name"
                  value={draft.grievanceName}
                  onChange={set('grievanceName')}
                  error={errors.grievanceName}
                />
                <Input
                  label="Email"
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
  return (
    <SectionForm section="shipping" value={value}>
      {({ draft, errors, set }) => (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card
            title="Delivery charge"
            description="Used at checkout, and quoted on the Shipping policy and FAQs."
          >
            <div className="space-y-5">
              <Input
                label="Free delivery on orders from (₹)"
                type="number"
                min={0}
                value={draft.freeShippingMin}
                onChange={set('freeShippingMin')}
                error={errors.freeShippingMin}
                hint="0 means delivery is always free."
              />
              <Input
                label="Delivery charge below that (₹)"
                type="number"
                min={0}
                value={draft.shippingFee}
                onChange={set('shippingFee')}
                error={errors.shippingFee}
              />
              <p className="bg-cream px-4 py-3 text-sm text-ink">
                {Number(draft.freeShippingMin) === 0
                  ? 'Shoppers see: Free delivery on every order.'
                  : `Shoppers see: Free delivery above ${formatPrice(Number(draft.freeShippingMin) || 0)}, otherwise ${formatPrice(Number(draft.shippingFee) || 0)}.`}
              </p>
            </div>
          </Card>
          <div className="space-y-6">
            <Card title="Cash on delivery">
              <div className="space-y-5">
                <Checkbox
                  label="Offer cash on delivery"
                  checked={draft.codEnabled}
                  onChange={set('codEnabled')}
                />
                <Input
                  label="Largest order for cash on delivery (₹)"
                  type="number"
                  min={500}
                  value={draft.codLimit}
                  onChange={set('codLimit')}
                  error={errors.codLimit}
                  disabled={!draft.codEnabled}
                  hint="Bigger orders must be paid online. Couriers usually allow up to ₹10,000–₹50,000."
                />
                <Input
                  label="Extra charge for cash on delivery (₹)"
                  type="number"
                  min={0}
                  max={500}
                  value={draft.codFee}
                  onChange={set('codFee')}
                  error={errors.codFee}
                  disabled={!draft.codEnabled}
                  hint="Added only when the customer chooses cash on delivery. It covers the courier's COD fee and parcels refused at the door, and nudges people to pay online. Most stores keep ₹49–₹99. 0 means no charge."
                />
              </div>
            </Card>
            <Card
              title="Delivery time"
              description="Promised on product pages and the Shipping policy."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Packed and sent within (hours)"
                  type="number"
                  min={1}
                  value={draft.dispatchHours}
                  onChange={set('dispatchHours')}
                  error={errors.dispatchHours}
                />
                <Input
                  label="Delivered in (working days)"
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
  return (
    <SectionForm section="returns" value={value}>
      {({ draft, errors, set }) => (
        <Card
          title="Returns and refunds"
          description="Used when customers ask for a return, on the Returns page you work from, and quoted on the policy pages and packing slips."
          className="max-w-2xl"
        >
          <div className="space-y-5">
            <Input
              label="Customers can ask for a return within (days after delivery)"
              type="number"
              min={1}
              max={30}
              value={draft.returnDays}
              onChange={set('returnDays')}
              error={errors.returnDays}
              hint="7 is common for clothing in India."
            />
            <Input
              label="Refund reaches the customer in (working days)"
              value={draft.refundDays}
              onChange={set('refundDays')}
              error={errors.refundDays}
              placeholder="5–7"
              hint="After the returned piece passes your check."
            />
          </div>
        </Card>
      )}
    </SectionForm>
  );
}

function TopBarForm({ value }) {
  return (
    <SectionForm section="topBar" value={value}>
      {({ draft, setDraft, errors, setErrors }) => {
        const setMessage = (i, text) => {
          setDraft((d) => ({ messages: d.messages.map((m, k) => (k === i ? text : m)) }));
          setErrors({});
        };
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card
              title="Messages in the top bar"
              description="The thin dark strip above the menu on every page. With more than one, they take turns."
            >
              <div className="space-y-3">
                {draft.messages.map((m, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <Input
                      label={`Message ${i + 1}`}
                      labelClassName="sr-only"
                      className="flex-1"
                      value={m}
                      onChange={(e) => setMessage(i, e.target.value)}
                      error={errors[`messages.${i}`]}
                      maxLength={60}
                      placeholder="e.g. Free delivery above ₹999"
                    />
                    <button
                      type="button"
                      aria-label={`Remove message ${i + 1}`}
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
                    <Plus className="size-4" /> Add a message
                  </Button>
                )}
              </div>
            </Card>
            <Card title="Preview">
              <div className="bg-espresso px-4 py-2.5 text-center text-[11px] tracking-[0.18em] text-cream/90 uppercase">
                {draft.messages.filter(Boolean).join('  ·  ') || 'Your message'}
              </div>
              <p className="mt-2 text-xs text-muted">Short messages read best: under 40 letters.</p>
            </Card>
          </div>
        );
      }}
    </SectionForm>
  );
}

function CustomersForm({ value }) {
  return (
    <SectionForm section="customers" value={value}>
      {({ draft, errors, set }) => (
        <Card title="Top customers" className="max-w-2xl">
          <Input
            label="A top customer has spent at least (₹)"
            type="number"
            min={1000}
            value={draft.topSpend}
            onChange={set('topSpend')}
            error={errors.topSpend}
            hint="After refunds. They get the “Top” tag in Customers, so you can thank them or send them offers first."
          />
        </Card>
      )}
    </SectionForm>
  );
}

/** The costs behind the price helper on the product page (never shown to shoppers). */
function PricingForm({ value }) {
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
          <Card
            title="What one order costs you"
            description="The product page uses these to suggest a selling price. Customers never see them. Rough numbers are fine; update them when Razorpay or Shiprocket rates change."
            className="max-w-2xl"
          >
            <div className="space-y-5">
              <Input
                label="Razorpay fee, with its GST (%)"
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={draft.gatewayPercent}
                onChange={set('gatewayPercent')}
                error={errors.gatewayPercent}
                hint="Standard plan: 2% + 18% GST on it = 2.36%. See your Razorpay dashboard for your rate."
              />
              <Input
                label="Shiprocket charge for one parcel (₹)"
                type="number"
                min={0}
                value={draft.shipCost}
                onChange={set('shipCost')}
                error={errors.shipCost}
                hint="Check Shiprocket's rate calculator from your pickup pincode for a 0.5 kg parcel, with GST. Take a far city, not the nearest."
              />
              <Input
                label="Packing for one order (₹)"
                type="number"
                min={0}
                value={draft.packCost}
                onChange={set('packCost')}
                error={errors.packCost}
                hint="Box or courier bag, tissue, tag, thank-you card, tape."
              />
              <Select label="Round prices to" value={draft.roundTo} onChange={set('roundTo')}>
                <option value="99">₹…99 (₹1,599, ₹1,699)</option>
                <option value="49">₹…49 or ₹…99 (₹1,649, ₹1,699)</option>
                <option value="none">Exact rupee</option>
              </Select>
              {example && (
                <p className="bg-cream px-4 py-3 text-sm text-ink">
                  {`Example: to keep ₹1,500 for a piece, the helper suggests ${formatPrice(example)}.`}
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
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'store';
  const { data, isPending } = useSettings();
  const missing = data ? missingForLaunch(data) : [];
  const Form = FORMS[tab];

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your store’s details and rules. The website, checkout, policy pages and packing slips all use these, so they always agree."
      />
      {missing.length > 0 && (
        <div className="mb-6 flex gap-3 border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <p>
            Before the store goes live, fill in:{' '}
            {missing.map((m, i) => (
              <span key={m.label}>
                {i > 0 && ', '}
                <button
                  type="button"
                  onClick={() => setParams({ tab: m.section })}
                  className="font-medium underline underline-offset-2 hover:text-gold-dark"
                >
                  {m.label}
                </button>
              </span>
            ))}
            .
          </p>
        </div>
      )}
      <QueueTabs
        label="Settings section"
        tabs={TABS}
        value={tab}
        onChange={(id) => setParams(id === 'store' ? {} : { tab: id })}
      />
      {isPending ? <Skeleton className="h-96" /> : <Form key={tab} value={data[tab]} />}
    </>
  );
}
