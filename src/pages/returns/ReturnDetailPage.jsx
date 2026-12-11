import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Phone,
  RotateCcw,
  TriangleAlert,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { StoredImage } from '@/components/media/StoredImage';
import { CustomerMessage } from '@/components/orders/CustomerMessage';
import { ShipModal } from '@/components/orders/ShipModal';
import { Timeline } from '@/components/orders/Timeline';
import { Outcome } from '@/components/returns/Outcome';
import { ReturnStatusBadge } from '@/components/returns/ReturnStatusBadge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  useApproveReturn,
  useCompleteReturn,
  useMarkPickedUp,
  useRejectReturn,
  useReturn,
  useSwitchToRefund,
} from '@/features/returns/returnsApi';
import { REJECT_REASONS, RETURN_STATUS } from '@/features/returns/returnStatus';
import { formatDate, formatPrice } from '@/utils/format';

const longDate = (ms) =>
  formatDate(ms, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const onError = (e) => toast.error(e.message);

function Panel({ eyebrow, title, children, message }) {
  return (
    <section className="border border-gold bg-white shadow-card">
      <div className="p-5 sm:p-6">
        <p className="text-xs font-medium tracking-[0.15em] text-gold-dark uppercase">{eyebrow}</p>
        <h2 className="mt-1 text-lg text-ink">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
      <CustomerMessage text={message} className="border-t border-line" />
    </section>
  );
}

function RejectModal({ open, onOpenChange, ret }) {
  const { t } = useTranslation('returns');
  const reject = useRejectReturn();
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);
  const text =
    message.trim() ||
    (reason
      ? `We’re sorry, we can’t accept this return: ${REJECT_REASONS[reason]}. ${ret.status === 'picked_up' ? 'We’ll send the piece back to you.' : ''}`.trim()
      : '');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('reject.title')}
      description={t('reject.description')}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason) {
            setError(t('reject.reasonRequired'));
            return;
          }
          reject.mutate(
            { id: ret.id, reason, message: text },
            {
              onSuccess: () => {
                toast.success(t('reject.done'));
                onOpenChange(false);
              },
              onError,
            },
          );
        }}
      >
        <Select
          label={t('reject.reason')}
          value={reason}
          error={error}
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
          }}
        >
          <option value="">{t('reject.choose')}</option>
          {Object.keys(REJECT_REASONS).map((r) => (
            <option key={r} value={r}>
              {t(`rejectReasons.${r}`)}
            </option>
          ))}
        </Select>
        <Textarea
          label={t('reject.message')}
          hint={t('reject.messageHint')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          className="[&_textarea]:min-h-24"
        />
        <CustomerMessage text={text} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common:actions.back')}
          </Button>
          <Button type="submit" className="bg-danger hover:bg-danger/90" loading={reject.isPending}>
            {t('reject.confirm')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Stage 3: the piece is back; refund it or send the new size. */
function CheckPanel({ ret, onReject }) {
  const { t } = useTranslation('returns');
  const complete = useCompleteReturn();
  const switchToRefund = useSwitchToRefund();
  const [restock, setRestock] = useState(true);
  const [reference, setReference] = useState('');
  const [shipOpen, setShipOpen] = useState(false);
  const item = ret.items[0];
  const exchange = item.action === 'exchange';
  const first = ret.order.customer.name.split(' ')[0];

  const checklist = (
    <ul className="mb-4 space-y-1 text-sm text-muted">
      <li>{`• ${t('check.same')}`}</li>
      <li>{`• ${t('check.tags')}`}</li>
      <li>{`• ${t('check.stains')}`}</li>
    </ul>
  );
  const restockBox = (
    <Checkbox
      label={t('check.restock')}
      checked={restock}
      onChange={(e) => setRestock(e.target.checked)}
      className="mb-4"
    />
  );
  const rejectLink = (
    <button type="button" onClick={onReject} className="text-sm text-danger hover:underline">
      {t('check.rejectLink')}
    </button>
  );

  if (exchange) {
    const inStock = ret.exchangeStock > 0;
    return (
      <Panel
        eyebrow={t('nextStep')}
        title={t('check.exchangeTitle', { size: item.exchangeSize })}
        message={
          inStock
            ? `Your exchange is on its way! Size ${item.exchangeSize} has been shipped.`
            : null
        }
      >
        {checklist}
        {inStock ? (
          <>
            <p className="mb-4 text-sm text-ink">
              <Trans
                t={t}
                i18nKey="check.inStock"
                values={{ size: item.exchangeSize, count: ret.exchangeStock }}
                count={ret.exchangeStock}
                components={{ b: <span className="font-medium" /> }}
              />
            </p>
            {restockBox}
            <div className="flex flex-wrap items-center gap-4">
              <Button variant="gold" onClick={() => setShipOpen(true)}>
                {t('check.send', { size: item.exchangeSize })}
              </Button>
              {rejectLink}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <p className="flex gap-2 bg-warning/10 px-3 py-2.5 text-sm text-warning">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {t('check.soldOut', { size: item.exchangeSize })}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Button
                variant="gold"
                loading={switchToRefund.isPending}
                onClick={() =>
                  switchToRefund.mutate(ret.id, {
                    onSuccess: () => toast.success(t('check.switched')),
                    onError,
                  })
                }
              >
                {t('check.refundInstead')}
              </Button>
              <Link
                to={`/products/${item.productId}`}
                className="text-sm text-gold-dark hover:underline"
              >
                {t('check.addStock')}
              </Link>
              {rejectLink}
            </div>
          </div>
        )}
        <ShipModal
          open={shipOpen}
          onOpenChange={setShipOpen}
          title={t('check.send', { size: item.exchangeSize })}
          description={t('check.shipHelp')}
          confirmLabel={t('check.shipConfirm')}
          customerText={`Your exchange is on its way! Size ${item.exchangeSize} has been shipped.`}
          pending={complete.isPending}
          onSubmit={(body) =>
            complete.mutate(
              { id: ret.id, restock, ...body },
              {
                onSuccess: () => {
                  toast.success(t('exchangeSent'));
                  setShipOpen(false);
                },
                onError,
              },
            )
          }
        />
      </Panel>
    );
  }

  const original = ret.refundTo === 'original';
  const upi = ret.refundTo && !original && ret.refundTo !== 'ask' ? ret.refundTo : null;
  return (
    <Panel
      eyebrow={t('nextStep')}
      title={t('check.refundTitle', { amount: formatPrice(ret.refundAmount) })}
      message={`Your refund of ${formatPrice(ret.refundAmount)} is done.${original ? ' It reaches your account in 5–7 working days.' : ''}`}
    >
      {checklist}
      {original ? (
        <p className="mb-4 text-sm text-muted">
          {t('check.paidOnline', { method: t(`common:payment.${ret.order.paymentMethod}`) })}
        </p>
      ) : (
        <div className="mb-4 space-y-3">
          <p className="text-sm text-muted">{t('check.paidCod')}</p>
          {upi ? (
            <p className="text-sm text-ink">
              {t('check.upiId')} <span className="font-mono font-medium">{upi}</span>
            </p>
          ) : (
            <a
              href={`https://wa.me/91${ret.order.customer.phone}?text=${encodeURIComponent(`Hi ${first}, this is ${ret.storeName}. Please share your UPI ID so we can send your refund of ${formatPrice(ret.refundAmount)}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-gold-dark hover:underline"
            >
              <MessageCircle className="size-4" /> {t('check.askUpi', { name: first })}
            </a>
          )}
          <Input
            label={t('check.utr')}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={t('check.utrPlaceholder')}
            className="max-w-sm"
          />
        </div>
      )}
      {restockBox}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="gold"
          loading={complete.isPending}
          onClick={() =>
            complete.mutate(
              { id: ret.id, restock, reference },
              { onSuccess: () => toast.success(t('check.refunded')), onError },
            )
          }
        >
          {original
            ? t('check.refund', { amount: formatPrice(ret.refundAmount) })
            : t('check.markRefunded')}
        </Button>
        {rejectLink}
      </div>
    </Panel>
  );
}

function ReturnView({ ret }) {
  const { t } = useTranslation('returns');
  const approve = useApproveReturn();
  const pickedUp = useMarkPickedUp();
  const [rejectOpen, setRejectOpen] = useState(false);
  const item = ret.items[0];
  const exchange = item.action === 'exchange';
  const late = ret.order.daysAfterDelivery > ret.returnDays;

  const reached = new Map(ret.history.map((h) => [h.status, h]));
  const flow =
    ret.status === 'rejected'
      ? ret.history.map((h) => h.status)
      : ['requested', 'pickup_scheduled', 'picked_up', 'completed'];
  const steps = flow.map((s) => ({
    key: s,
    label: t(`steps.${s === 'completed' ? (exchange ? 'exchanged' : 'refunded') : s}`),
    at: reached.get(s)?.at,
    by: reached.get(s)?.by,
    tone: s === 'rejected' ? 'danger' : undefined,
  }));

  return (
    <>
      <Link
        to="/returns"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('back')}
      </Link>
      <div className="mt-3 mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl font-light text-ink sm:text-4xl">
            {t(exchange ? 'detail.exchange' : 'detail.return', { id: ret.id })}
          </h1>
          <ReturnStatusBadge status={ret.status} />
        </div>
        <p className="mt-1.5 text-sm text-muted">
          <Trans
            t={t}
            i18nKey="detail.asked"
            values={{ date: longDate(ret.createdAt), number: ret.order.number }}
            components={{
              order: (
                <Link to={`/orders/${ret.order.id}`} className="text-gold-dark hover:underline" />
              ),
            }}
          />
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          {ret.status === 'requested' && (
            <Panel
              eyebrow={t('nextStep')}
              title={t('review.title')}
              message={RETURN_STATUS.pickup_scheduled.customer}
            >
              {ret.order.daysAfterDelivery !== null && (
                <p
                  className={
                    late
                      ? 'mb-4 flex gap-2 bg-warning/10 px-3 py-2.5 text-sm text-warning'
                      : 'mb-4 flex gap-2 text-sm text-success'
                  }
                >
                  {late ? (
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  )}
                  {t(late ? 'review.late' : 'review.inTime', {
                    when:
                      ret.order.daysAfterDelivery === 0
                        ? t('review.sameDay')
                        : t('review.daysAfter', { count: ret.order.daysAfterDelivery }),
                    days: ret.returnDays,
                  })}
                </p>
              )}
              <p className="mb-4 text-sm text-muted">{t('review.help')}</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="gold"
                  loading={approve.isPending}
                  onClick={() =>
                    approve.mutate(ret.id, {
                      onSuccess: () => toast.success(t('review.approved')),
                      onError,
                    })
                  }
                >
                  {t('review.approve')}
                </Button>
                <Button variant="outline" onClick={() => setRejectOpen(true)}>
                  {t('review.reject')}
                </Button>
              </div>
            </Panel>
          )}

          {ret.status === 'pickup_scheduled' && (
            <Panel
              eyebrow={t('nextStep')}
              title={t('pickup.title')}
              message={RETURN_STATUS.picked_up.customer}
            >
              <p className="mb-4 text-sm text-muted">{t('pickup.help')}</p>
              <Button
                variant="gold"
                loading={pickedUp.isPending}
                onClick={() =>
                  pickedUp.mutate(ret.id, {
                    onSuccess: () => toast.success(t('pickup.done')),
                    onError,
                  })
                }
              >
                {t('pickup.mark')}
              </Button>
            </Panel>
          )}

          {ret.status === 'picked_up' && (
            <CheckPanel ret={ret} onReject={() => setRejectOpen(true)} />
          )}

          {ret.status === 'completed' && (
            <section className="border border-success/30 bg-success/5 p-5">
              <p className="flex items-center gap-2 font-medium text-success">
                <CheckCircle2 className="size-4" />{' '}
                {exchange ? t('exchangeSent') : t('steps.refunded')}
              </p>
              {ret.refund && (
                <p className="mt-1 text-sm text-ink">
                  {`${formatPrice(ret.refundAmount)} · ${t('done.reference')} `}
                  <span className="font-mono">{ret.refund.reference}</span>
                </p>
              )}
              {ret.exchangeShipment && (
                <p className="mt-1 text-sm text-ink">
                  {`${t('done.sentBy', { size: item.exchangeSize, courier: ret.exchangeShipment.courier })} · `}
                  <span className="font-mono">{ret.exchangeShipment.trackingId}</span>
                </p>
              )}
            </section>
          )}

          {ret.status === 'rejected' && (
            <section className="border border-danger/30 bg-danger/5 p-5">
              <p className="flex items-center gap-2 font-medium text-danger">
                <XCircle className="size-4" /> {t('common:returnStatus.rejected')}
              </p>
              <p className="mt-1 text-sm text-ink">
                {t('done.reason', {
                  reason: t(`rejectReasons.${ret.rejectReason}`, {
                    defaultValue: ret.rejectReason,
                  }),
                })}
              </p>
              {ret.rejectMessage && (
                <p className="mt-1 text-sm text-muted">
                  {t('done.told', { text: ret.rejectMessage })}
                </p>
              )}
            </section>
          )}

          <Card title={t('item.title')}>
            <div className="flex gap-4">
              <StoredImage
                src={item.image}
                className="h-24 w-18 shrink-0 object-cover object-top"
              />
              <div className="min-w-0 space-y-1.5">
                <Link
                  to={`/products/${item.productId}`}
                  className="block text-sm font-medium text-ink hover:text-gold-dark hover:underline"
                >
                  {item.name}
                </Link>
                <p className="text-sm text-muted">
                  <Trans
                    t={t}
                    i18nKey="item.sizeQty"
                    values={{ size: item.size, quantity: item.quantity }}
                    components={{ b: <span className="font-semibold text-ink" /> }}
                  />
                </p>
                <p className="text-sm text-ink">
                  {t('item.reason', { reason: t(`reasons.${item.reason}`) })}
                </p>
                {item.note && (
                  <p className="text-sm text-muted">{t('item.note', { text: item.note })}</p>
                )}
                <Outcome item={item} refundAmount={ret.refundAmount} />
                {item.action === 'return' && ret.refundAmount < item.price * item.quantity && (
                  <p className="text-xs text-muted">
                    {t('item.discount', {
                      price: formatPrice(item.price * item.quantity),
                      less: formatPrice(item.price * item.quantity - ret.refundAmount),
                      coupon: ret.order.coupon ?? t('item.coupon'),
                    })}
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title={t('side.progress')}>
            <Timeline steps={steps} />
          </Card>
          <Card
            title={t('side.customer')}
            action={
              <Link
                to={`/customers/${ret.order.customerId}`}
                className="text-xs text-gold-dark hover:underline"
              >
                {t('side.profile')}
              </Link>
            }
          >
            <p className="font-medium text-ink">{ret.order.customer.name}</p>
            <p className="text-sm text-ink tabular-nums">{`+91 ${ret.order.customer.phone}`}</p>
            <div className="mt-3 flex gap-2">
              <Button
                as="a"
                href={`tel:+91${ret.order.customer.phone}`}
                variant="outline"
                size="sm"
              >
                <Phone className="size-4" /> {t('side.call')}
              </Button>
              <Button
                as="a"
                href={`https://wa.me/91${ret.order.customer.phone}`}
                target="_blank"
                rel="noreferrer"
                variant="outline"
                size="sm"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </Button>
            </div>
          </Card>
          <Card title={t('side.pickupFrom')}>
            <address className="text-sm leading-relaxed text-ink not-italic">
              {ret.order.address.name}
              <br />
              {ret.order.address.line}
              <br />
              {ret.order.address.city}, {ret.order.address.state} {ret.order.address.pincode}
            </address>
          </Card>
          <Card title={t('side.order')}>
            <p className="text-sm text-ink">
              #{ret.order.number} · {formatPrice(ret.order.total)}
            </p>
            <p className="text-sm text-muted">{t(`common:payment.${ret.order.paymentMethod}`)}</p>
            {ret.order.deliveredAt && (
              <p className="text-sm text-muted">
                {t('side.delivered', { date: longDate(ret.order.deliveredAt) })}
              </p>
            )}
          </Card>
        </aside>
      </div>

      <RejectModal open={rejectOpen} onOpenChange={setRejectOpen} ret={ret} />
    </>
  );
}

export default function ReturnDetailPage() {
  const { t } = useTranslation('returns');
  const { id } = useParams();
  const { data, isPending, isError, error } = useReturn(id);
  if (isPending) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (isError) {
    return (
      <EmptyState
        icon={<RotateCcw />}
        title={t('detail.notFound')}
        description={error.status === 404 ? error.message : t('detail.loadFailed')}
        action={
          <Button as={Link} to="/returns" variant="outline">
            {t('detail.backToList')}
          </Button>
        }
      />
    );
  }
  return <ReturnView ret={data} />;
}
