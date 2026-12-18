import { ArrowLeft, TicketPercent, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('coupons');
  const min = Number(form.minOrder) || 0;
  const amounts = [...new Set([Math.max(min, 1000), Math.max(min * 2, 3000), 8000])].sort(
    (a, b) => a - b,
  );
  return (
    <ul className="space-y-1.5 text-xs text-muted">
      {min > 0 && <li>{t('examples.below', { amount: formatPrice(min) })}</li>}
      {amounts.map((amount) => {
        const off = discountOn(form, amount);
        if (off === null) return null;
        return (
          <li key={amount}>
            {t('examples.on', { amount: formatPrice(amount) })}{' '}
            <span className="font-medium text-ink">
              {form.type === 'shipping'
                ? t('examples.free')
                : t('examples.off', { off: formatPrice(off), pays: formatPrice(amount - off) })}
            </span>
            {form.type !== 'shipping' && ` ${t('examples.plusDelivery')}`}
          </li>
        );
      })}
    </ul>
  );
}

function CouponForm({ coupon }) {
  const { t } = useTranslation('coupons');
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
          toast.success(t(isNew ? 'editor.created' : 'editor.saved', { code: form.code }));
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
        <ArrowLeft className="size-4" /> {t('title')}
      </Link>
      <h1 className="mb-6 flex flex-wrap items-center gap-3 font-serif text-3xl text-ink sm:text-4xl">
        {isNew ? (
          t('editor.addTitle')
        ) : (
          <span className="font-mono tracking-wider">{coupon.code}</span>
        )}
        {!isNew && <CouponStatePill state={state} />}
      </h1>

      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <Card title={t('editor.codeCard')}>
              <div className="space-y-5">
                <Input
                  label={t('editor.code')}
                  value={form.code}
                  onChange={set('code')}
                  error={errors.code}
                  maxLength={20}
                  placeholder={t('editor.codePlaceholder')}
                  inputClassName="font-mono tracking-wider uppercase"
                  hint={t('editor.codeHint')}
                />
                <fieldset>
                  <legend className="mb-2 text-xs font-medium tracking-wide text-ink">
                    {t('editor.kind')}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {COUPON_TYPES.map((type) => (
                      <label
                        key={type.id}
                        className={cn(
                          'flex cursor-pointer flex-col border px-4 py-3 text-sm transition-colors',
                          form.type === type.id
                            ? 'border-gold bg-gold-light/20'
                            : 'border-line hover:border-muted/50',
                        )}
                      >
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <input
                            type="radio"
                            name="type"
                            value={type.id}
                            checked={form.type === type.id}
                            onChange={set('type')}
                            className="accent-primary"
                          />
                          {t(`types.${type.id}.label`)}
                        </span>
                        <span className="mt-0.5 pl-5 text-xs text-muted">
                          {t(`types.${type.id}.hint`)}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="grid gap-4 sm:grid-cols-3">
                  {form.type !== 'shipping' && (
                    <Input
                      label={t(form.type === 'percent' ? 'editor.percentOff' : 'editor.rupeesOff')}
                      type="number"
                      min={1}
                      value={form.value}
                      onChange={set('value')}
                      error={errors.value}
                    />
                  )}
                  {form.type === 'percent' && (
                    <Input
                      label={t('editor.atMost')}
                      type="number"
                      min={1}
                      value={form.maxDiscount}
                      onChange={set('maxDiscount')}
                      error={errors.maxDiscount}
                      hint={t('editor.atMostHint')}
                    />
                  )}
                  <Input
                    label={t('editor.minOrder')}
                    type="number"
                    min={0}
                    value={form.minOrder}
                    onChange={set('minOrder')}
                    error={errors.minOrder}
                    hint={t('editor.minOrderHint')}
                  />
                </div>
              </div>
            </Card>

            <Card title={t('editor.whoCard')}>
              <div className="space-y-3">
                <Checkbox
                  className="flex"
                  label={t('editor.firstOrder')}
                  checked={form.firstOrderOnly}
                  onChange={set('firstOrderOnly')}
                />
                <Checkbox
                  className="flex"
                  label={t('editor.once')}
                  checked={form.oncePerCustomer}
                  onChange={set('oncePerCustomer')}
                />
                <Input
                  label={t('editor.limit')}
                  type="number"
                  min={1}
                  className="pt-2 sm:max-w-xs"
                  value={form.usageLimit}
                  onChange={set('usageLimit')}
                  error={errors.usageLimit}
                  hint={t('editor.limitHint')}
                />
              </div>
            </Card>

            <Card title={t('editor.whenCard')}>
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    type="date"
                    label={t('editor.from')}
                    value={form.startsOn ?? ''}
                    onChange={(e) => set('startsOn')({ target: { value: e.target.value || null } })}
                  />
                  <Input
                    type="date"
                    label={t('editor.until')}
                    value={form.endsOn ?? ''}
                    onChange={(e) => set('endsOn')({ target: { value: e.target.value || null } })}
                    error={errors.endsOn}
                  />
                </div>
                <Checkbox
                  className="flex"
                  label={t('editor.on')}
                  checked={form.active}
                  onChange={set('active')}
                />
                <Checkbox
                  className="flex"
                  label={t('editor.showInBag')}
                  checked={form.showInBag}
                  onChange={set('showInBag')}
                />
                <p className="text-xs text-muted">
                  <Trans
                    t={t}
                    i18nKey="editor.secretNote"
                    values={{ state: t(`state.${state.id}`) }}
                    components={{ b: <span className="font-medium text-ink" /> }}
                  />
                </p>
              </div>
            </Card>

            {!isNew && (
              <Card title={t(coupon.used > 0 ? 'editor.keepTitle' : 'editor.deleteTitle')}>
                {coupon.used > 0 ? (
                  <p className="text-sm text-muted">
                    {t('editor.keepText', { code: coupon.code, count: coupon.used })}
                  </p>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-danger"
                    onClick={() => setConfirm(true)}
                  >
                    <Trash2 className="size-4" /> {t('editor.delete')}
                  </Button>
                )}
              </Card>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card title={t('editor.preview')} description={t('editor.previewText')}>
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
              {!form.showInBag && <p className="mt-2 text-xs text-muted">{t('editor.hidden')}</p>}
              <p className="mt-5 mb-2 text-xs font-medium text-ink">{t('editor.whatItDoes')}</p>
              <Examples form={form} />
            </Card>
            {!isNew && (
              <Card title={t('editor.stats')}>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-muted">{t('editor.orders')}</dt>
                    <dd className="font-medium text-ink">
                      {coupon.used}
                      {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
                    </dd>
                  </div>
                  {money && (
                    <>
                      <div>
                        <dt className="text-xs text-muted">{t('editor.sales')}</dt>
                        <dd className="font-medium text-ink">{formatPrice(coupon.sales)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">{t('editor.given')}</dt>
                        <dd className="font-medium text-ink">
                          {formatPrice(coupon.discountGiven)}
                        </dd>
                      </div>
                    </>
                  )}
                  <div>
                    <dt className="text-xs text-muted">{t('editor.lastUsed')}</dt>
                    <dd className="font-medium text-ink">
                      {coupon.lastUsedAt
                        ? new Date(coupon.lastUsedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })
                        : t('editor.notYet')}
                    </dd>
                  </div>
                </dl>
                {coupon.used > 0 && (
                  <Link
                    to={`/orders?status=&q=${coupon.code}`}
                    className="mt-4 inline-block text-xs text-gold-dark underline underline-offset-2"
                  >
                    {t('editor.seeOrders', { code: coupon.code })}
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
          label={t(isNew ? 'editor.create' : 'editor.saveChanges')}
        />
      </form>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title={t('editor.confirmTitle', { code: coupon.code })}
        description={t('editor.confirmText')}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            {t('editor.keepIt')}
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(coupon.id, {
                onSuccess: () => {
                  toast.success(t('editor.deleted'));
                  navigate('/coupons', { replace: true, state: { leave: true } });
                },
                onError: (e) => {
                  setConfirm(false);
                  toast.error(e.message);
                },
              })
            }
          >
            {t('common:actions.delete')}
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function CouponEditorPage() {
  const { t } = useTranslation('coupons');
  const { id } = useParams();
  const { data, isPending, isError } = useCoupon(id);
  if (!id) return <CouponForm coupon={BLANK} />;
  if (isPending) return <Skeleton className="h-96" />;
  if (isError) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title={t('editor.notFound')}
          description={t('editor.notFoundText')}
          action={
            <Button as={Link} to="/coupons" variant="outline">
              {t('editor.back')}
            </Button>
          }
        />
      </div>
    );
  }
  return <CouponForm key={id} coupon={data} />;
}
