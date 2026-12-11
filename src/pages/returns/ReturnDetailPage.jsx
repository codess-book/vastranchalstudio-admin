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
import { STORE } from '@/config/store';
import { PAYMENT_METHODS } from '@/features/orders/orderStatus';
import {
  useApproveReturn,
  useCompleteReturn,
  useMarkPickedUp,
  useRejectReturn,
  useReturn,
  useSwitchToRefund,
} from '@/features/returns/returnsApi';
import { REJECT_REASONS, RETURN_REASONS, RETURN_STATUS } from '@/features/returns/returnStatus';
import { formatPrice } from '@/utils/format';

const longDate = (ms) =>
  new Date(ms).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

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
  const reject = useRejectReturn();
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);
  const text =
    message.trim() ||
    (reason
      ? `We’re sorry, we can’t accept this return: ${reason.toLowerCase()}. ${ret.status === 'picked_up' ? 'We’ll send the piece back to you.' : ''}`.trim()
      : '');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Reject this request?"
      description="Tell the customer why. Be kind; they may shop again."
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason) {
            setError('Choose a reason.');
            return;
          }
          reject.mutate(
            { id: ret.id, reason, message: text },
            {
              onSuccess: () => {
                toast.success('Request rejected. The customer has been told.');
                onOpenChange(false);
              },
              onError,
            },
          );
        }}
      >
        <Select
          label="Reason"
          value={reason}
          error={error}
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
          }}
        >
          <option value="">Choose…</option>
          {REJECT_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </Select>
        <Textarea
          label="Message to the customer (optional)"
          hint="Leave empty to send the standard message below."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          className="[&_textarea]:min-h-24"
        />
        <CustomerMessage text={text} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Back
          </Button>
          <Button type="submit" className="bg-danger hover:bg-danger/90" loading={reject.isPending}>
            Reject request
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Stage 3: the piece is back; refund it or send the new size. */
function CheckPanel({ ret, onReject }) {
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
      <li>• Same piece and size as the order</li>
      <li>• Tags still on, not worn or washed</li>
      <li>• No new stains, tears or smells</li>
    </ul>
  );
  const restockBox = (
    <Checkbox
      label="Put the returned piece back in stock"
      checked={restock}
      onChange={(e) => setRestock(e.target.checked)}
      className="mb-4"
    />
  );
  const rejectLink = (
    <button type="button" onClick={onReject} className="text-sm text-danger hover:underline">
      Something’s wrong with it: reject
    </button>
  );

  if (exchange) {
    const inStock = ret.exchangeStock > 0;
    return (
      <Panel
        eyebrow="Next step"
        title={`Check the piece, then send size ${item.exchangeSize}`}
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
              Size {item.exchangeSize}:{' '}
              <span className="font-medium">{ret.exchangeStock} in stock</span>
            </p>
            {restockBox}
            <div className="flex flex-wrap items-center gap-4">
              <Button variant="gold" onClick={() => setShipOpen(true)}>
                Send size {item.exchangeSize}
              </Button>
              {rejectLink}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <p className="flex gap-2 bg-warning/10 px-3 py-2.5 text-sm text-warning">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              Size {item.exchangeSize} is sold out. Give a refund instead, or add stock to the
              product first.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Button
                variant="gold"
                loading={switchToRefund.isPending}
                onClick={() =>
                  switchToRefund.mutate(ret.id, {
                    onSuccess: () => toast.success('Changed to a refund'),
                    onError,
                  })
                }
              >
                Refund instead
              </Button>
              <Link
                to={`/products/${item.productId}`}
                className="text-sm text-gold-dark hover:underline"
              >
                Add stock
              </Link>
              {rejectLink}
            </div>
          </div>
        )}
        <ShipModal
          open={shipOpen}
          onOpenChange={setShipOpen}
          title={`Send size ${item.exchangeSize}`}
          description="Pack the new size and enter the courier and tracking number."
          confirmLabel="Mark exchange as sent"
          customerText={`Your exchange is on its way! Size ${item.exchangeSize} has been shipped.`}
          pending={complete.isPending}
          onSubmit={(body) =>
            complete.mutate(
              { id: ret.id, restock, ...body },
              {
                onSuccess: () => {
                  toast.success('Exchange sent');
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
      eyebrow="Next step"
      title={`Check the piece, then refund ${formatPrice(ret.refundAmount)}`}
      message={`Your refund of ${formatPrice(ret.refundAmount)} is done.${original ? ' It reaches your account in 5–7 working days.' : ''}`}
    >
      {checklist}
      {original ? (
        <p className="mb-4 text-sm text-muted">
          They paid by {PAYMENT_METHODS[ret.order.paymentMethod]}, so the money goes back the same
          way through Razorpay, automatically.
        </p>
      ) : (
        <div className="mb-4 space-y-3">
          <p className="text-sm text-muted">
            This was cash on delivery, so send the money yourself by UPI and note the reference
            (UTR) here.
          </p>
          {upi ? (
            <p className="text-sm text-ink">
              Customer’s UPI ID: <span className="font-mono font-medium">{upi}</span>
            </p>
          ) : (
            <a
              href={`https://wa.me/91${ret.order.customer.phone}?text=${encodeURIComponent(`Hi ${first}, this is ${STORE.name}. Please share your UPI ID so we can send your refund of ${formatPrice(ret.refundAmount)}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-gold-dark hover:underline"
            >
              <MessageCircle className="size-4" /> Ask {first} for their UPI ID on WhatsApp
            </a>
          )}
          <Input
            label="UPI reference (UTR)"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="12-digit number from your UPI app"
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
              { onSuccess: () => toast.success('Refund recorded. Return closed.'), onError },
            )
          }
        >
          {original ? `Refund ${formatPrice(ret.refundAmount)}` : 'Mark as refunded'}
        </Button>
        {rejectLink}
      </div>
    </Panel>
  );
}

function ReturnView({ ret }) {
  const approve = useApproveReturn();
  const pickedUp = useMarkPickedUp();
  const [rejectOpen, setRejectOpen] = useState(false);
  const item = ret.items[0];
  const exchange = item.action === 'exchange';
  const late = ret.order.daysAfterDelivery > STORE.returnDays;

  const reached = new Map(ret.history.map((h) => [h.status, h]));
  const flow =
    ret.status === 'rejected'
      ? ret.history.map((h) => h.status)
      : ['requested', 'pickup_scheduled', 'picked_up', 'completed'];
  const steps = flow.map((s) => ({
    key: s,
    label:
      s === 'requested'
        ? 'Requested'
        : s === 'completed'
          ? exchange
            ? 'New size sent'
            : 'Refunded'
          : s === 'picked_up'
            ? 'Picked up'
            : s === 'rejected'
              ? 'Rejected'
              : RETURN_STATUS[s].label,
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
        <ArrowLeft className="size-4" /> Returns
      </Link>
      <div className="mt-3 mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl font-light text-ink sm:text-4xl">
            {exchange ? 'Exchange' : 'Return'} {ret.id}
          </h1>
          <ReturnStatusBadge status={ret.status} />
        </div>
        <p className="mt-1.5 text-sm text-muted">
          Asked {longDate(ret.createdAt)} · order{' '}
          <Link to={`/orders/${ret.order.id}`} className="text-gold-dark hover:underline">
            #{ret.order.number}
          </Link>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          {ret.status === 'requested' && (
            <Panel
              eyebrow="Next step"
              title="Review the request"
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
                  Asked{' '}
                  {ret.order.daysAfterDelivery === 0
                    ? 'on the day it was delivered'
                    : `${ret.order.daysAfterDelivery} ${ret.order.daysAfterDelivery === 1 ? 'day' : 'days'} after delivery`}{' '}
                  ({late ? 'outside' : 'within'} the {STORE.returnDays}-day window)
                </p>
              )}
              <p className="mb-4 text-sm text-muted">
                Approving books a courier pickup from the customer’s address.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="gold"
                  loading={approve.isPending}
                  onClick={() =>
                    approve.mutate(ret.id, {
                      onSuccess: () => toast.success('Approved. Pickup booked.'),
                      onError,
                    })
                  }
                >
                  {RETURN_STATUS.pickup_scheduled.action}
                </Button>
                <Button variant="outline" onClick={() => setRejectOpen(true)}>
                  Reject
                </Button>
              </div>
            </Panel>
          )}

          {ret.status === 'pickup_scheduled' && (
            <Panel
              eyebrow="Next step"
              title="Wait for the courier to collect it"
              message={RETURN_STATUS.picked_up.customer}
            >
              <p className="mb-4 text-sm text-muted">
                Once Shiprocket is connected this updates by itself. Until then, mark it when the
                courier confirms the pickup.
              </p>
              <Button
                variant="gold"
                loading={pickedUp.isPending}
                onClick={() =>
                  pickedUp.mutate(ret.id, {
                    onSuccess: () => toast.success('Marked as picked up'),
                    onError,
                  })
                }
              >
                {RETURN_STATUS.picked_up.action}
              </Button>
            </Panel>
          )}

          {ret.status === 'picked_up' && (
            <CheckPanel ret={ret} onReject={() => setRejectOpen(true)} />
          )}

          {ret.status === 'completed' && (
            <section className="border border-success/30 bg-success/5 p-5">
              <p className="flex items-center gap-2 font-medium text-success">
                <CheckCircle2 className="size-4" /> {exchange ? 'Exchange sent' : 'Refunded'}
              </p>
              {ret.refund && (
                <p className="mt-1 text-sm text-ink">
                  {formatPrice(ret.refundAmount)} · reference{' '}
                  <span className="font-mono">{ret.refund.reference}</span>
                </p>
              )}
              {ret.exchangeShipment && (
                <p className="mt-1 text-sm text-ink">
                  Size {item.exchangeSize} sent by {ret.exchangeShipment.courier} ·{' '}
                  <span className="font-mono">{ret.exchangeShipment.trackingId}</span>
                </p>
              )}
            </section>
          )}

          {ret.status === 'rejected' && (
            <section className="border border-danger/30 bg-danger/5 p-5">
              <p className="flex items-center gap-2 font-medium text-danger">
                <XCircle className="size-4" /> Rejected
              </p>
              <p className="mt-1 text-sm text-ink">Reason: {ret.rejectReason}</p>
              {ret.rejectMessage && (
                <p className="mt-1 text-sm text-muted">Told the customer: “{ret.rejectMessage}”</p>
              )}
            </section>
          )}

          <Card title="What’s coming back">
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
                  Size <span className="font-semibold text-ink">{item.size}</span> · Qty{' '}
                  <span className="font-semibold text-ink">{item.quantity}</span>
                </p>
                <p className="text-sm text-ink">Reason: “{RETURN_REASONS[item.reason]}”</p>
                {item.note && <p className="text-sm text-muted">Customer wrote: “{item.note}”</p>}
                <Outcome item={item} refundAmount={ret.refundAmount} />
                {item.action === 'return' && ret.refundAmount < item.price * item.quantity && (
                  <p className="text-xs text-muted">
                    Price {formatPrice(item.price * item.quantity)}, less{' '}
                    {formatPrice(item.price * item.quantity - ret.refundAmount)} of the{' '}
                    {ret.order.coupon ?? 'coupon'} discount on this piece.
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Progress">
            <Timeline steps={steps} />
          </Card>
          <Card
            title="Customer"
            action={
              <Link
                to={`/customers/${ret.order.customerId}`}
                className="text-xs text-gold-dark hover:underline"
              >
                View profile
              </Link>
            }
          >
            <p className="font-medium text-ink">{ret.order.customer.name}</p>
            <p className="text-sm text-ink tabular-nums">+91 {ret.order.customer.phone}</p>
            <div className="mt-3 flex gap-2">
              <Button
                as="a"
                href={`tel:+91${ret.order.customer.phone}`}
                variant="outline"
                size="sm"
              >
                <Phone className="size-4" /> Call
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
          <Card title="Pickup from">
            <address className="text-sm leading-relaxed text-ink not-italic">
              {ret.order.address.name}
              <br />
              {ret.order.address.line}
              <br />
              {ret.order.address.city}, {ret.order.address.state} {ret.order.address.pincode}
            </address>
          </Card>
          <Card title="Original order">
            <p className="text-sm text-ink">
              #{ret.order.number} · {formatPrice(ret.order.total)}
            </p>
            <p className="text-sm text-muted">{PAYMENT_METHODS[ret.order.paymentMethod]}</p>
            {ret.order.deliveredAt && (
              <p className="text-sm text-muted">Delivered {longDate(ret.order.deliveredAt)}</p>
            )}
          </Card>
        </aside>
      </div>

      <RejectModal open={rejectOpen} onOpenChange={setRejectOpen} ret={ret} />
    </>
  );
}

export default function ReturnDetailPage() {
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
        title="Return not found"
        description={error.status === 404 ? error.message : 'It didn’t load. Please try again.'}
        action={
          <Button as={Link} to="/returns" variant="outline">
            Back to returns
          </Button>
        }
      />
    );
  }
  return <ReturnView ret={data} />;
}
