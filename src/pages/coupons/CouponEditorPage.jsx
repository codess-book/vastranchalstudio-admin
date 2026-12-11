import { ArrowLeft, TicketPercent, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { CouponStatePill } from '@/components/coupons/CouponBits';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';
import {
  COUPON_TYPES,
  couponState,
  describeCoupon,
  useCoupon,
  useDeleteCoupon,
  useSaveCoupon,
} from '@/features/coupons/couponsApi';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/format';

const BLANK = {
  code: '',
  type: 'percent',
  value: 10,
  maxDiscount: '',
  minOrder: 999,
  startsOn: null,
  endsOn: null,
  usageLimit: '',
  oncePerCustomer: true,
  firstOrderOnly: false,
  showInBag: true,
  active: true,
};

const FIELDS = Object.keys(BLANK);
const formOf = (c) =>
  Object.fromEntries(
    FIELDS.map((k) => [k, c[k] === null && k !== 'startsOn' && k !== 'endsOn' ? '' : c[k]]),
  );

/** What the coupon takes off an order of `amount` (delivery not included). */
function discountOn(form, amount) {
  if (amount < (Number(form.minOrder) || 0)) return null;
  if (form.type === 'percent') {
    const off = Math.round((amount * (Number(form.value) || 0)) / 100);
    return form.maxDiscount ? Math.min(off, Number(form.maxDiscount)) : off;
  }
  if (form.type === 'flat') return Math.min(Number(form.value) || 0, amount);
  return 0;
}

/** "On a ₹3,000 order: ₹300 off, pays ₹2,700." for a few order sizes. */
function Examples({ form }) {
  const min = Number(form.minOrder) || 0;
  const amounts = [...new Set([Math.max(min, 1000), Math.max(min * 2, 3000), 8000])].sort(
    (a, b) => a - b,
  );
  return (
    <ul className="space-y-1.5 text-xs text-muted">
      {min > 0 && (
        <li>
          Below {formatPrice(min)}: the code doesn’t work, and the bag says how much more to add.
        </li>
      )}
      {amounts.map((amount) => {
        const off = discountOn(form, amount);
        if (off === null) return null;
        return (
          <li key={amount}>
            On a {formatPrice(amount)} order:{' '}
            <span className="font-medium text-ink">
              {form.type === 'shipping'
                ? 'free delivery'
                : `${formatPrice(off)} off, pays ${formatPrice(amount - off)}`}
            </span>
            {form.type !== 'shipping' && ' (plus delivery, if any)'}
          </li>
        );
      })}
    </ul>
  );
}

function CouponForm({ coupon }) {
  const navigate = useNavigate();
  const { user } = useAdminAuth();
  const money = can(user, P.REPORTS);
  const save = useSaveCoupon();
  const remove = useDeleteCoupon();
  const isNew = !coupon.id;
  const [base, setBase] = useState(() => formOf(coupon));
  const [form, setForm] = useState(base);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  const words = describeCoupon(form);
  const state = couponState(form, coupon.used ?? 0);

  const set = (key) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: key === 'code' ? v.toUpperCase().replace(/\s+/g, '') : v }));
    setErrors((errs) => ({ ...errs, [key]: null }));
  };

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { ...form, id: coupon.id ?? null },
      {
        onSuccess: ({ id }) => {
          setBase(form);
          toast.success(isNew ? `${form.code} created` : `${form.code} saved`);
          if (isNew) navigate(`/coupons/${id}`, { replace: true });
        },
        onError: (err) => {
          if (err.field) setErrors({ [err.field]: err.message });
          toast.error(err.message);
        },
      },
    );
  };

  return (
    <>
      <Link
        to="/coupons"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> Coupons
      </Link>
      <h1 className="mb-6 flex flex-wrap items-center gap-3 font-serif text-3xl text-ink sm:text-4xl">
        {isNew ? 'Add a coupon' : <span className="font-mono tracking-wider">{coupon.code}</span>}
        {!isNew && <CouponStatePill state={state} />}
      </h1>

      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <Card title="Code and discount">
              <div className="space-y-5">
                <Input
                  label="Code shoppers type"
                  value={form.code}
                  onChange={set('code')}
                  error={errors.code}
                  maxLength={20}
                  placeholder="e.g. FESTIVE15"
                  inputClassName="font-mono tracking-wider uppercase"
                  hint="Letters and numbers only. Short and easy to say works best."
                />
                <fieldset>
                  <legend className="mb-2 text-xs font-medium tracking-wide text-ink">
                    Kind of discount
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {COUPON_TYPES.map((t) => (
                      <label
                        key={t.id}
                        className={cn(
                          'flex cursor-pointer flex-col border px-4 py-3 text-sm transition-colors',
                          form.type === t.id
                            ? 'border-gold bg-gold-light/20'
                            : 'border-line hover:border-muted/50',
                        )}
                      >
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <input
                            type="radio"
                            name="type"
                            value={t.id}
                            checked={form.type === t.id}
                            onChange={set('type')}
                            className="accent-primary"
                          />
                          {t.label}
                        </span>
                        <span className="mt-0.5 pl-5 text-xs text-muted">{t.hint}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="grid gap-4 sm:grid-cols-3">
                  {form.type !== 'shipping' && (
                    <Input
                      label={form.type === 'percent' ? 'Percent off' : 'Rupees off (₹)'}
                      type="number"
                      min={1}
                      value={form.value}
                      onChange={set('value')}
                      error={errors.value}
                    />
                  )}
                  {form.type === 'percent' && (
                    <Input
                      label="At most (₹, optional)"
                      type="number"
                      min={1}
                      value={form.maxDiscount}
                      onChange={set('maxDiscount')}
                      error={errors.maxDiscount}
                      hint="Caps the discount on big orders."
                    />
                  )}
                  <Input
                    label="Minimum order (₹)"
                    type="number"
                    min={0}
                    value={form.minOrder}
                    onChange={set('minOrder')}
                    error={errors.minOrder}
                    hint="0 for any order."
                  />
                </div>
              </div>
            </Card>

            <Card title="Who can use it">
              <div className="space-y-3">
                <Checkbox
                  className="flex"
                  label="Only on a customer’s first order"
                  checked={form.firstOrderOnly}
                  onChange={set('firstOrderOnly')}
                />
                <Checkbox
                  className="flex"
                  label="Once per customer"
                  checked={form.oncePerCustomer}
                  onChange={set('oncePerCustomer')}
                />
                <Input
                  label="Total uses allowed (optional)"
                  type="number"
                  min={1}
                  className="pt-2 sm:max-w-xs"
                  value={form.usageLimit}
                  onChange={set('usageLimit')}
                  error={errors.usageLimit}
                  hint="Like 100 for “first 100 orders”. Empty means no limit."
                />
              </div>
            </Card>

            <Card title="When it works">
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    type="date"
                    label="From (optional)"
                    value={form.startsOn ?? ''}
                    onChange={(e) => set('startsOn')({ target: { value: e.target.value || null } })}
                  />
                  <Input
                    type="date"
                    label="Until (optional)"
                    value={form.endsOn ?? ''}
                    onChange={(e) => set('endsOn')({ target: { value: e.target.value || null } })}
                    error={errors.endsOn}
                  />
                </div>
                <Checkbox
                  className="flex"
                  label="Coupon is on"
                  checked={form.active}
                  onChange={set('active')}
                />
                <Checkbox
                  className="flex"
                  label="Show it in the bag, so shoppers can tap it"
                  checked={form.showInBag}
                  onChange={set('showInBag')}
                />
                <p className="text-xs text-muted">
                  Turn “Show it in the bag” off for secret codes you share on Instagram or WhatsApp.
                  Right now this coupon is{' '}
                  <span className="font-medium text-ink">{state.label.toLowerCase()}</span>.
                </p>
              </div>
            </Card>

            {!isNew && (
              <Card title={coupon.used > 0 ? 'Keep for your records' : 'Delete coupon'}>
                {coupon.used > 0 ? (
                  <p className="text-sm text-muted">
                    {coupon.code} is on {coupon.used} {coupon.used === 1 ? 'order' : 'orders'}, so
                    it can’t be deleted. Untick “Coupon is on” to stop it working.
                  </p>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-danger"
                    onClick={() => setConfirm(true)}
                  >
                    <Trash2 className="size-4" /> Delete this coupon
                  </Button>
                )}
              </Card>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card title="Preview" description="How shoppers see it in the bag.">
              <div className="flex items-start gap-3 border border-dashed border-gold bg-cream/60 p-4">
                <TicketPercent className="mt-0.5 size-5 shrink-0 text-gold-dark" />
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold tracking-wider text-ink">
                    {form.code || 'CODE'}
                  </p>
                  <p className="text-sm text-ink">{words.title}</p>
                  <p className="text-xs text-muted">{words.detail}</p>
                </div>
              </div>
              {!form.showInBag && (
                <p className="mt-2 text-xs text-muted">
                  Hidden from the bag: works only when typed.
                </p>
              )}
              <p className="mt-5 mb-2 text-xs font-medium text-ink">What it does</p>
              <Examples form={form} />
            </Card>
            {!isNew && (
              <Card title="How it’s doing">
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-muted">Orders with it</dt>
                    <dd className="font-medium text-ink">
                      {coupon.used}
                      {coupon.usageLimit ? ` of ${coupon.usageLimit}` : ''}
                    </dd>
                  </div>
                  {money && (
                    <>
                      <div>
                        <dt className="text-xs text-muted">Sales</dt>
                        <dd className="font-medium text-ink">{formatPrice(coupon.sales)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Discount given</dt>
                        <dd className="font-medium text-ink">
                          {formatPrice(coupon.discountGiven)}
                        </dd>
                      </div>
                    </>
                  )}
                  <div>
                    <dt className="text-xs text-muted">Last used</dt>
                    <dd className="font-medium text-ink">
                      {coupon.lastUsedAt
                        ? new Date(coupon.lastUsedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })
                        : 'Not yet'}
                    </dd>
                  </div>
                </dl>
                {coupon.used > 0 && (
                  <Link
                    to={`/orders?status=&q=${coupon.code}`}
                    className="mt-4 inline-block text-xs text-gold-dark underline underline-offset-2"
                  >
                    See orders with {coupon.code}
                  </Link>
                )}
              </Card>
            )}
          </aside>
        </div>
        <SaveBar
          dirty={dirty}
          isNew={isNew}
          saving={save.isPending}
          onUndo={() => {
            setForm(base);
            setErrors({});
          }}
          label={isNew ? 'Create coupon' : 'Save changes'}
        />
      </form>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete ${coupon.code}?`}
        description="Shoppers can’t use it any more."
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(coupon.id, {
                onSuccess: () => {
                  toast.success('Coupon deleted');
                  navigate('/coupons', { replace: true, state: { leave: true } });
                },
                onError: (e) => {
                  setConfirm(false);
                  toast.error(e.message);
                },
              })
            }
          >
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function CouponEditorPage() {
  const { id } = useParams();
  const { data, isPending, isError } = useCoupon(id);
  if (!id) return <CouponForm coupon={BLANK} />;
  if (isPending) return <Skeleton className="h-96" />;
  if (isError) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title="Coupon not found"
          description="It may have been deleted."
          action={
            <Button as={Link} to="/coupons" variant="outline">
              Back to coupons
            </Button>
          }
        />
      </div>
    );
  }
  return <CouponForm key={id} coupon={data} />;
}
