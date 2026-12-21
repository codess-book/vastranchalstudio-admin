import {
  ArrowLeft,
  Ban,
  Copy,
  MessageCircle,
  Phone,
  PhoneCall,
  Printer,
  ReceiptText,
  RotateCcw,
  Truck,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { StoredImage } from '@/components/media/StoredImage';
import { CancelOrderModal } from '@/components/orders/CancelOrderModal';
import { CustomerMessage } from '@/components/orders/CustomerMessage';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { ShipModal } from '@/components/orders/ShipModal';
import { Timeline } from '@/components/orders/Timeline';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { Notes } from '@/components/ui/Notes';
import { OutsideRefund } from '@/components/orders/OutsideRefund';
import { COD_CALL_ABOVE } from '@/features/dashboard/dashboardApi';
import {
  useAddOrderNote,
  useAdvanceOrder,
  useCancelOrder,
  useOrder,
  useRefundedOutside,
} from '@/features/orders/ordersApi';
import {
  canCancel,
  canComeBack,
  nextStatus,
  ORDER_FLOW,
  ORDER_STATUS,
  PAYMENT_STATUS,
} from '@/features/orders/orderStatus';
import { cn } from '@/utils/cn';
import { formatDate, formatPrice, timeAgo } from '@/utils/format';

const longDate = (ms) =>
  formatDate(ms, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

/** What to do now, in plain words (orders:guidance.<status>), with the button that does it. */
function NextStepPanel({ order, onShip }) {
  const { t } = useTranslation('orders');
  const advance = useAdvanceOrder();
  const to = nextStatus(order.status);
  if (!to) return null;
  const bigCod = order.paymentMethod === 'cod' && order.total >= COD_CALL_ABOVE;
  const run = () => {
    if (to === 'shipped') {
      onShip();
      return;
    }
    advance.mutate(
      { id: order.id, to },
      {
        onSuccess: () =>
          toast.success(t('detail.moved', { status: t(`common:orderStatus.${to}`) })),
        onError: (e) => toast.error(e.message),
      },
    );
  };
  const automatic = ['shipped', 'out_for_delivery'].includes(order.status);

  return (
    <section className="border border-gold bg-white shadow-card">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.15em] text-gold-dark uppercase">
            {t('detail.nextStep')}
          </p>
          <p className="mt-1 text-lg text-ink">{t(`steps.${to}.action`)}</p>
          <p className="mt-1 text-sm text-muted">{t(`guidance.${order.status}`)}</p>
          {bigCod && order.status === 'placed' && (
            <a
              href={`tel:+91${order.customer.phone}`}
              className="mt-3 inline-flex items-center gap-2 bg-rose/10 px-3 py-2 text-sm text-rose hover:bg-rose/15"
            >
              <PhoneCall className="size-4" />
              {t('detail.callFirst', {
                amount: formatPrice(COD_CALL_ABOVE),
                name: order.customer.name.split(' ')[0],
              })}
            </a>
          )}
        </div>
        <Button
          variant={automatic ? 'outline' : 'gold'}
          size="lg"
          loading={advance.isPending}
          onClick={run}
          className="shrink-0"
        >
          {to === 'shipped' && <Truck className="size-4" />}
          {t(`steps.${to}.action`)}
        </Button>
      </div>
      <CustomerMessage text={ORDER_STATUS[to].customer} className="border-t border-line" />
    </section>
  );
}

function OrderNotes({ order }) {
  const { t } = useTranslation('orders');
  const add = useAddOrderNote();
  return (
    <Notes
      notes={order.notes}
      pending={add.isPending}
      description={t('detail.notesHint')}
      onAdd={(text, { onSuccess }) =>
        add.mutate(
          { id: order.id, text },
          { onSuccess, onError: (err) => toast.error(err.message) },
        )
      }
    />
  );
}

function OrderView({ order }) {
  // customers: for the reason cash on delivery is off.
  const { t } = useTranslation(['orders', 'customers']);
  const [shipOpen, setShipOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const ship = useAdvanceOrder();
  const cancel = useCancelOrder();
  const refundedOutside = useRefundedOutside();
  const paymentTone = PAYMENT_STATUS[order.paymentStatus].tone;
  const cancelled = order.status === 'cancelled';

  const reached = new Map(order.history.map((h) => [h.status, h]));
  const steps = cancelled
    ? order.history.map((h) => ({
        key: h.status,
        label: t(`common:orderStatus.${h.status}`),
        at: h.at,
        by: h.by,
        tone: h.status === 'cancelled' ? 'danger' : undefined,
      }))
    : ORDER_FLOW.map((s) => ({
        key: s,
        label: s === 'placed' ? t('detail.placedStep') : t(`common:orderStatus.${s}`),
        at: reached.get(s)?.at,
        by: reached.get(s)?.by,
      }));

  const address = order.address;
  const addressText = [
    address.name,
    address.line,
    `${address.city}, ${address.state} ${address.pincode}`,
    `${t('detail.phone')}: ${address.phone}`,
  ].join('\n');

  return (
    <>
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('common:nav.items.orders.label')}
      </Link>
      <div className="mt-3 mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl font-light text-ink sm:text-4xl">
              {t('detail.title', { number: order.number })}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1.5 text-sm text-muted">
            {t('detail.placed', { when: longDate(order.placedAt) })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!cancelled && (
            <Button
              as={Link}
              to={`/orders/packing-slips?ids=${order.id}`}
              target="_blank"
              variant="outline"
              size="sm"
            >
              <Printer className="size-4" /> {t('detail.packingSlip')}
            </Button>
          )}
          {canCancel(order.status) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCancelOpen(true)}
              className="text-danger hover:border-danger"
            >
              <Ban className="size-4" /> {t('cancel.button')}
            </Button>
          )}
          {canComeBack(order.status) && (
            <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
              <Undo2 className="size-4" /> {t('parcelBack.button')}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          {!cancelled && <NextStepPanel order={order} onShip={() => setShipOpen(true)} />}

          {cancelled && order.cancel && (
            <section className="border border-danger/30 bg-danger/5 p-5">
              <p className="flex items-center gap-2 font-medium text-danger">
                <Ban className="size-4" />{' '}
                {t(
                  order.cancel.by === 'customer'
                    ? 'detail.cancelledByCustomer'
                    : 'detail.cancelledByStore',
                )}
              </p>
              <p className="mt-1 text-sm text-ink">
                {t('detail.reason', {
                  reason: t(`cancelReasons.${order.cancel.reason}`, {
                    defaultValue: order.cancel.reason,
                  }),
                })}
              </p>
              {order.cancel.note && <p className="mt-1 text-sm text-muted">{order.cancel.note}</p>}
              <p className="mt-1 text-xs text-muted">
                {t(order.cancel.restocked ? 'detail.restocked' : 'detail.notRestocked')}
              </p>
            </section>
          )}

          {order.returns?.map((ret) => (
            <Link
              key={ret.id}
              to={`/returns/${ret.id}`}
              className="flex items-center gap-3 border border-line bg-white p-4 shadow-card hover:border-gold"
            >
              <span className="grid size-10 place-items-center rounded-full bg-gold-light/60 text-gold-dark">
                <RotateCcw className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">
                  {t('detail.returnRequest', { id: ret.id })}
                  {` · ${order.items.find((i) => i.id === ret.lineId)?.name ?? ''} × ${ret.quantity}`}
                </span>
                <span className="block text-xs text-muted">
                  {t(`common:returnStatus.${ret.status}`)} ·{' '}
                  {t('detail.opened', { when: timeAgo(Date.parse(ret.createdAt)) })}
                </span>
              </span>
              <span className="text-xs font-medium tracking-[0.12em] text-gold-dark uppercase">
                {t('common:actions.open')}
              </span>
            </Link>
          ))}

          <Card
            title={t('detail.itemsTitle', {
              count: order.items.reduce((s, i) => s + i.quantity, 0),
            })}
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.size}`} className="flex gap-4 px-5 py-4">
                  <StoredImage
                    src={item.image}
                    className="h-20 w-15 shrink-0 object-cover object-top"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/products/${item.productId}`}
                      className="line-clamp-2 text-sm font-medium text-ink hover:text-gold-dark hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
                      <span>
                        {t('detail.size')}{' '}
                        <span className="font-semibold text-ink">{item.size}</span>
                      </span>
                      <span>
                        {t('detail.qty')}{' '}
                        <span className="font-semibold text-ink">{item.quantity}</span>
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-sm">
                    <p className="font-medium text-ink tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                    {item.quantity > 1 && (
                      <p className="text-xs text-muted">
                        {t('detail.each', { price: formatPrice(item.price) })}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{t('detail.items')}</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">{t('detail.coupon', { code: order.coupon })}</dt>
                  <dd className="text-success tabular-nums">−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">{t('detail.delivery')}</dt>
                <dd className="tabular-nums">
                  {order.shipping ? formatPrice(order.shipping) : t('detail.free')}
                </dd>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">{t('detail.codFee')}</dt>
                  <dd className="tabular-nums">{formatPrice(order.codFee)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>{t('detail.total')}</dt>
                <dd className="tabular-nums">{formatPrice(order.total)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream/50 px-5 py-3 text-sm">
              <span className="text-ink">{t(`common:payment.${order.paymentMethod}`)}</span>
              <span className="flex items-center gap-2">
                {order.paymentRef && (
                  <span className="font-mono text-xs text-muted">{order.paymentRef}</span>
                )}
                <span
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs font-medium',
                    paymentTone === 'gold' && 'bg-gold-light/70 text-gold-dark',
                    paymentTone === 'success' && 'bg-success/10 text-success',
                    paymentTone === 'neutral' && 'bg-cream-dark text-muted',
                  )}
                >
                  {t(`paymentStatus.${order.paymentStatus}`)}
                </span>
              </span>
            </div>
            {order.paymentStatus === 'refund_due' && order.refund?.status === 'failed' && (
              <div className="border-t border-line p-4">
                <OutsideRefund
                  id={order.id}
                  amount={order.total}
                  attempts={order.refund.attempts}
                  mutation={refundedOutside}
                />
              </div>
            )}
          </Card>

          <OrderNotes order={order} />
        </div>

        <aside className="space-y-6">
          <Card title={t('detail.progress')}>
            <Timeline steps={steps} />
          </Card>

          <Card
            title={t('detail.customer')}
            action={
              order.customerId && (
                <Link
                  to={`/customers/${order.customerId}`}
                  className="text-xs text-gold-dark hover:underline"
                >
                  {t('detail.viewProfile')}
                </Link>
              )
            }
          >
            <p className="font-medium text-ink">{order.customer.name}</p>
            <p className="text-sm text-muted">{order.customer.email}</p>
            <p className="mt-1 text-sm text-ink tabular-nums">+91 {order.customer.phone}</p>
            <div className="mt-3 flex gap-2">
              <Button as="a" href={`tel:+91${order.customer.phone}`} variant="outline" size="sm">
                <Phone className="size-4" /> {t('detail.call')}
              </Button>
              <Button
                as="a"
                href={`https://wa.me/91${order.customer.phone}?text=${encodeURIComponent(`Hi ${order.customer.name.split(' ')[0]}, this is Vastranchal Studio about your order #${order.number}.`)}`}
                target="_blank"
                rel="noreferrer"
                variant="outline"
                size="sm"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </Button>
            </div>
            <p className="mt-4 border-t border-line pt-3 text-xs text-muted">
              {t('detail.statsOrders', { count: order.customerStats.orders })}
              {order.customerStats.spent !== undefined &&
                ` · ${t('detail.statsSpent', { amount: formatPrice(order.customerStats.spent) })}`}
              {order.customerStats.returns > 0 &&
                ` · ${t('detail.statsReturns', { count: order.customerStats.returns })}`}
            </p>
            {order.customerStats.codOff && (
              <p className="mt-2 flex gap-1.5 text-xs text-warning">
                <Ban className="mt-px size-3.5 shrink-0" />
                {t('detail.codOff', {
                  reason: t(`customers:codReasons.${order.customerStats.codOff.reason}`, {
                    defaultValue: order.customerStats.codOff.reason,
                  }),
                })}
              </p>
            )}
          </Card>

          <Card
            title={t('detail.deliverTo')}
            action={
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard
                    ?.writeText(addressText)
                    .then(() => toast.success(t('detail.copied')))
                    .catch(() => toast.error(t('detail.copyFailed')))
                }
                className="inline-flex items-center gap-1.5 text-xs text-gold-dark hover:underline"
              >
                <Copy className="size-3.5" /> {t('detail.copy')}
              </button>
            }
          >
            <address className="text-sm leading-relaxed whitespace-pre-line text-ink not-italic">
              {addressText}
            </address>
          </Card>

          {order.courier && (
            <Card title={t('detail.shipping')}>
              <p className="text-sm text-ink">
                {order.courier.name === 'other' ? t('ship.otherCourier') : order.courier.name}
              </p>
              <p className="mt-0.5 font-mono text-sm text-muted">{order.courier.trackingId}</p>
              {order.invoice && (
                <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
                  {t('detail.invoiceNo')}{' '}
                  <span className="font-mono text-ink">{order.invoice.number}</span>
                </p>
              )}
            </Card>
          )}
        </aside>
      </div>

      <ShipModal
        open={shipOpen}
        onOpenChange={setShipOpen}
        customerText={ORDER_STATUS.shipped.customer}
        pending={ship.isPending}
        onSubmit={(body) =>
          ship.mutate(
            { id: order.id, to: 'shipped', ...body },
            {
              onSuccess: () => {
                toast.success(t('ship.marked'));
                setShipOpen(false);
              },
              onError: (e) => toast.error(e.message),
            },
          )
        }
      />
      <CancelOrderModal
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        order={order}
        pending={cancel.isPending}
        onSubmit={(body) =>
          cancel.mutate(
            { id: order.id, ...body },
            {
              onSuccess: () => {
                toast.success(t(canComeBack(order.status) ? 'parcelBack.done' : 'cancel.done'));
                setCancelOpen(false);
              },
              onError: (e) => toast.error(e.message),
            },
          )
        }
      />
    </>
  );
}

export default function OrderDetailPage() {
  const { t } = useTranslation('orders');
  const { id } = useParams();
  const { data, isPending, isError, error } = useOrder(id);
  if (isPending) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-10 w-80" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }
  if (isError) {
    return (
      <EmptyState
        icon={<ReceiptText />}
        title={t('detail.notFound')}
        description={error.status === 404 ? error.message : t('detail.loadFailed')}
        action={
          <Button as={Link} to="/orders" variant="outline">
            {t('detail.back')}
          </Button>
        }
      />
    );
  }
  return <OrderView order={data} />;
}
