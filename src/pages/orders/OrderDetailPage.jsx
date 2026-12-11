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
} from 'lucide-react';
import { useState } from 'react';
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
import { Textarea } from '@/components/ui/Textarea';
import { COD_CALL_ABOVE } from '@/features/dashboard/dashboardApi';
import {
  useAddOrderNote,
  useAdvanceOrder,
  useCancelOrder,
  useOrder,
} from '@/features/orders/ordersApi';
import {
  canCancel,
  nextStatus,
  ORDER_FLOW,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} from '@/features/orders/orderStatus';
import { RETURN_STATUS } from '@/features/returns/returnStatus';
import { cn } from '@/utils/cn';
import { formatPrice, timeAgo } from '@/utils/format';

const longDate = (ms) =>
  new Date(ms).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

/** What to do now, in plain words, with the button that does it. */
const GUIDANCE = {
  placed: 'Check the items, sizes and address. If anything looks off, call the customer first.',
  confirmed:
    'Pick the pieces, check each one, and pack them. Print the packing slip to put inside.',
  packed: 'When the courier collects the parcel, enter the tracking number here.',
  shipped: 'With the courier. This usually updates by itself once Shiprocket is connected.',
  out_for_delivery: 'Arriving today. This usually updates by itself.',
};

function NextStepPanel({ order, onShip }) {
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
        onSuccess: () => toast.success(`Order ${ORDER_STATUS[to].label.toLowerCase()}`),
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
            Next step
          </p>
          <p className="mt-1 text-lg text-ink">{ORDER_STATUS[to].action}</p>
          <p className="mt-1 text-sm text-muted">{GUIDANCE[order.status]}</p>
          {bigCod && order.status === 'placed' && (
            <a
              href={`tel:+91${order.customer.phone}`}
              className="mt-3 inline-flex items-center gap-2 bg-rose/10 px-3 py-2 text-sm text-rose hover:bg-rose/15"
            >
              <PhoneCall className="size-4" />
              Cash order over {formatPrice(COD_CALL_ABOVE)}: call{' '}
              {order.customer.name.split(' ')[0]} to confirm before packing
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
          {ORDER_STATUS[to].action}
        </Button>
      </div>
      <CustomerMessage text={ORDER_STATUS[to].customer} className="border-t border-line" />
    </section>
  );
}

function Notes({ order }) {
  const add = useAddOrderNote();
  const [text, setText] = useState('');
  const notes = order.notes ?? [];
  return (
    <Card
      title="Team notes"
      description="Only your team sees these. E.g. “Customer asked for gift wrap”."
    >
      {notes.length > 0 && (
        <ul className="mb-4 space-y-3">
          {notes.map((note) => (
            <li key={note.at} className="border-l-2 border-gold-light pl-3">
              <p className="text-sm whitespace-pre-line text-ink">{note.text}</p>
              <p className="text-xs text-muted">
                {note.by} · {timeAgo(note.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          add.mutate(
            { id: order.id, text },
            { onSuccess: () => setText(''), onError: (err) => toast.error(err.message) },
          );
        }}
        className="space-y-2"
      >
        <Textarea
          aria-label="New note"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a note…"
          rows={2}
          className="[&_textarea]:min-h-20"
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          loading={add.isPending}
          disabled={!text.trim()}
        >
          Add note
        </Button>
      </form>
    </Card>
  );
}

function OrderView({ order }) {
  const [shipOpen, setShipOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const ship = useAdvanceOrder();
  const cancel = useCancelOrder();
  const payment = PAYMENT_STATUS[order.paymentStatus];
  const cancelled = order.status === 'cancelled';

  const reached = new Map(order.history.map((h) => [h.status, h]));
  const steps = cancelled
    ? order.history.map((h) => ({
        key: h.status,
        label: ORDER_STATUS[h.status].label,
        at: h.at,
        by: h.by,
        tone: h.status === 'cancelled' ? 'danger' : undefined,
      }))
    : ORDER_FLOW.map((s) => ({
        key: s,
        label: s === 'placed' ? 'Order placed' : ORDER_STATUS[s].label,
        at: reached.get(s)?.at,
        by: reached.get(s)?.by,
      }));

  const address = order.address;
  const addressText = [
    address.name,
    address.line,
    `${address.city}, ${address.state} ${address.pincode}`,
    `Phone: ${address.phone}`,
  ].join('\n');

  return (
    <>
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> Orders
      </Link>
      <div className="mt-3 mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl font-light text-ink sm:text-4xl">
              Order #{order.number}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1.5 text-sm text-muted">Placed {longDate(order.placedAt)}</p>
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
              <Printer className="size-4" /> Packing slip
            </Button>
          )}
          {canCancel(order.status) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCancelOpen(true)}
              className="text-danger hover:border-danger"
            >
              <Ban className="size-4" /> Cancel order
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          {!cancelled && <NextStepPanel order={order} onShip={() => setShipOpen(true)} />}

          {cancelled && order.cancel && (
            <section className="border border-danger/30 bg-danger/5 p-5">
              <p className="flex items-center gap-2 font-medium text-danger">
                <Ban className="size-4" /> Cancelled by{' '}
                {order.cancel.by === 'customer' ? 'the customer' : 'the store'}
              </p>
              <p className="mt-1 text-sm text-ink">Reason: {order.cancel.reason}</p>
              {order.cancel.note && <p className="mt-1 text-sm text-muted">{order.cancel.note}</p>}
              <p className="mt-1 text-xs text-muted">
                {order.cancel.restocked
                  ? 'The pieces were put back in stock.'
                  : 'Stock was not changed.'}
              </p>
            </section>
          )}

          {order.returnRequest && (
            <Link
              to={`/returns/${order.returnRequest.id}`}
              className="flex items-center gap-3 border border-line bg-white p-4 shadow-card hover:border-gold"
            >
              <span className="grid size-10 place-items-center rounded-full bg-gold-light/60 text-gold-dark">
                <RotateCcw className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">
                  {order.returnRequest.items[0].action === 'exchange' ? 'Exchange' : 'Return'}{' '}
                  request {order.returnRequest.id}
                </span>
                <span className="block text-xs text-muted">
                  {RETURN_STATUS[order.returnRequest.status].label} · opened{' '}
                  {timeAgo(order.returnRequest.createdAt)}
                </span>
              </span>
              <span className="text-xs font-medium tracking-[0.12em] text-gold-dark uppercase">
                Open
              </span>
            </Link>
          )}

          <Card
            title={`Items (${order.items.reduce((s, i) => s + i.quantity, 0)})`}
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
                        Size <span className="font-semibold text-ink">{item.size}</span>
                      </span>
                      <span>
                        Qty <span className="font-semibold text-ink">{item.quantity}</span>
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-sm">
                    <p className="font-medium text-ink tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                    {item.quantity > 1 && (
                      <p className="text-xs text-muted">{formatPrice(item.price)} each</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Items</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Coupon {order.coupon}</dt>
                  <dd className="text-success tabular-nums">−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd className="tabular-nums">
                  {order.shipping ? formatPrice(order.shipping) : 'Free'}
                </dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(order.total)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream/50 px-5 py-3 text-sm">
              <span className="text-ink">{PAYMENT_METHODS[order.paymentMethod]}</span>
              <span className="flex items-center gap-2">
                {order.paymentRef && (
                  <span className="font-mono text-xs text-muted">{order.paymentRef}</span>
                )}
                <span
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs font-medium',
                    payment.tone === 'gold' && 'bg-gold-light/70 text-gold-dark',
                    payment.tone === 'success' && 'bg-success/10 text-success',
                    payment.tone === 'neutral' && 'bg-cream-dark text-muted',
                  )}
                >
                  {payment.label}
                </span>
              </span>
            </div>
          </Card>

          <Notes order={order} />
        </div>

        <aside className="space-y-6">
          <Card title="Progress">
            <Timeline steps={steps} />
          </Card>

          <Card title="Customer">
            <p className="font-medium text-ink">{order.customer.name}</p>
            <p className="text-sm text-muted">{order.customer.email}</p>
            <p className="mt-1 text-sm text-ink tabular-nums">+91 {order.customer.phone}</p>
            <div className="mt-3 flex gap-2">
              <Button as="a" href={`tel:+91${order.customer.phone}`} variant="outline" size="sm">
                <Phone className="size-4" /> Call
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
              {order.customerStats.orders} {order.customerStats.orders === 1 ? 'order' : 'orders'} ·{' '}
              {formatPrice(order.customerStats.spent)} spent
              {order.customerStats.returns > 0 &&
                ` · ${order.customerStats.returns} ${order.customerStats.returns === 1 ? 'return' : 'returns'}`}
            </p>
          </Card>

          <Card
            title="Deliver to"
            action={
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard
                    ?.writeText(addressText)
                    .then(() => toast.success('Address copied'))
                    .catch(() => toast.error('Couldn’t copy. Select the text instead.'))
                }
                className="inline-flex items-center gap-1.5 text-xs text-gold-dark hover:underline"
              >
                <Copy className="size-3.5" /> Copy
              </button>
            }
          >
            <address className="text-sm leading-relaxed whitespace-pre-line text-ink not-italic">
              {addressText}
            </address>
          </Card>

          {order.courier && (
            <Card title="Shipping">
              <p className="text-sm text-ink">{order.courier.name}</p>
              <p className="mt-0.5 font-mono text-sm text-muted">{order.courier.trackingId}</p>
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
                toast.success('Marked as shipped');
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
                toast.success('Order cancelled');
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
  const { id } = useParams();
  const { data, isPending, isError, error } = useOrder(id);
  if (isPending) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-10 w-80" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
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
        title="Order not found"
        description={error.status === 404 ? error.message : 'It didn’t load. Please try again.'}
        action={
          <Button as={Link} to="/orders" variant="outline">
            Back to orders
          </Button>
        }
      />
    );
  }
  return <OrderView order={data} />;
}
