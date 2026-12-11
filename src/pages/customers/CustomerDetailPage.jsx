import {
  ArrowLeft,
  Ban,
  Copy,
  Mail,
  MessageCircle,
  Phone,
  ReceiptText,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { CustomerTags } from '@/components/customers/CustomerTags';
import { StoredImage } from '@/components/media/StoredImage';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { ReturnStatusBadge } from '@/components/returns/ReturnStatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { Notes } from '@/components/ui/Notes';
import { Card } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';
import { COD_OFF_REASONS } from '@/features/customers/customerRules';
import { useAddCustomerNote, useCustomer, useSetCod } from '@/features/customers/customersApi';
import { useSettings } from '@/features/settings/settingsApi';
import { cn } from '@/utils/cn';
import i18n from '@/i18n';
import { formatDate, formatPrice, timeAgo } from '@/utils/format';

/** Most customers have a handful of orders; long histories start folded. */
const ORDERS_SHOWN = 10;

const copy = (text, what) =>
  navigator.clipboard
    ?.writeText(text)
    .then(() => toast.success(i18n.t('customers:copied', { what })))
    .catch(() => toast.error(i18n.t('customers:copyFailed')));

function Stat({ label, value, hint }) {
  return (
    <div className="border border-line bg-white px-4 py-3.5 shadow-card">
      <p className="text-xs font-medium tracking-[0.12em] text-muted uppercase">{label}</p>
      <p className="mt-2 text-2xl leading-none font-semibold text-ink tabular-nums">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Cash on delivery for this person: on, or off with the reason and who turned it off. */
function CashOnDelivery({ customer }) {
  const { t } = useTranslation('customers');
  const setCod = useSetCod();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const off = customer.codOff;

  const save = (allowed) =>
    setCod.mutate(
      { id: customer.id, allowed, reason },
      {
        onSuccess: () => {
          toast.success(allowed ? t('cod.onAgain') : t('cod.turnedOff'));
          setOpen(false);
          setReason('');
        },
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <Card title={t('cod.title')}>
      {off ? (
        <>
          <p className="flex gap-2 text-sm text-warning">
            <Ban className="mt-0.5 size-4 shrink-0" />
            {t('cod.off')}
          </p>
          <p className="mt-2 text-sm text-ink">
            {t('cod.why', { reason: t(`codReasons.${off.reason}`, { defaultValue: off.reason }) })}
          </p>
          <p className="text-xs text-muted">
            {off.by} · {timeAgo(off.at)}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            loading={setCod.isPending}
            onClick={() => save(true)}
          >
            {t('cod.turnOn')}
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">{t('cod.allowed')}</p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-3 text-sm text-danger hover:underline"
          >
            {t('cod.turnOffLink')}
          </button>
        </>
      )}

      <Modal
        open={open}
        onOpenChange={setOpen}
        title={t('cod.modalTitle')}
        description={t('cod.modalHelp', { name: customer.name.split(' ')[0] })}
      >
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason) {
              setError(t('cod.reasonRequired'));
              return;
            }
            setError(null);
            save(false);
          }}
          className="space-y-5"
        >
          <Select
            label={t('cod.reasonLabel')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={error}
          >
            <option value="">{t('cod.choose')}</option>
            {COD_OFF_REASONS.map((r) => (
              <option key={r} value={r}>
                {t(`codReasons.${r}`)}
              </option>
            ))}
          </Select>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('cod.keepOn')}
            </Button>
            <Button
              type="submit"
              className="bg-danger hover:bg-danger/90"
              loading={setCod.isPending}
            >
              {t('cod.turnOff')}
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

function CustomerView({ customer }) {
  const { t } = useTranslation('customers');
  const { user } = useAdminAuth();
  const money = can(user, P.REPORTS);
  const addNote = useAddCustomerNote();
  const { stats } = customer;
  const first = customer.name.split(' ')[0];
  const storeName = useSettings().data?.store.name ?? 'us';
  const phone = `+91 ${customer.phone}`;
  const whatsapp = `https://wa.me/91${customer.phone}?text=${encodeURIComponent(`Hi ${first}, this is ${storeName}.`)}`;
  const [allOrders, setAllOrders] = useState(false);
  const orders = allOrders ? customer.orders : customer.orders.slice(0, ORDERS_SHOWN);

  return (
    <>
      <Link
        to="/customers"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('title')}
      </Link>
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl text-ink sm:text-4xl">{customer.name}</h1>
          <CustomerTags
            customer={{ ...customer, codOff: Boolean(customer.codOff) }}
            showMoney={money}
          />
        </div>
        <p className="mt-1 text-sm text-muted">
          {t('detail.since', {
            date: formatDate(customer.joinedAt, { day: 'numeric', month: 'long', year: 'numeric' }),
          })}
        </p>
        <div className="mt-4 flex gap-2 lg:hidden">
          <Button as="a" href={`tel:+91${customer.phone}`} variant="outline" size="sm">
            <Phone className="size-4" /> {t('detail.call')}
          </Button>
          <Button
            as="a"
            href={whatsapp}
            target="_blank"
            rel="noreferrer"
            variant="outline"
            size="sm"
          >
            <MessageCircle className="size-4" /> WhatsApp
          </Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <div
            className={cn('grid grid-cols-2 gap-3', money ? 'sm:grid-cols-4' : 'sm:grid-cols-3')}
          >
            <Stat
              label={t('detail.orders')}
              value={stats.orders}
              hint={stats.cancelled > 0 ? t('detail.cancelled', { count: stats.cancelled }) : null}
            />
            {money && (
              <Stat
                label={t('detail.spent')}
                value={formatPrice(stats.spent)}
                hint={t('detail.afterRefunds')}
              />
            )}
            {money && <Stat label={t('detail.average')} value={formatPrice(stats.average)} />}
            <Stat
              label={t('detail.returns')}
              value={stats.returns}
              hint={
                stats.orders > 0 && stats.returns > 0
                  ? t('detail.returnShare', {
                      percent: Math.round((stats.returns / stats.orders) * 100),
                    })
                  : null
              }
            />
            {!money && (
              <Stat
                label={t('detail.lastOrder')}
                value={stats.lastOrderAt ? timeAgo(stats.lastOrderAt, customer.now) : '—'}
              />
            )}
          </div>

          <Notes
            notes={customer.notes}
            pending={addNote.isPending}
            description={t('detail.notesHelp')}
            onAdd={(text, { onSuccess }) =>
              addNote.mutate(
                { id: customer.id, text },
                { onSuccess, onError: (err) => toast.error(err.message) },
              )
            }
          />
          <Card
            title={t('detail.ordersTitle', { count: customer.orders.length })}
            bodyClassName="p-0"
          >
            {customer.orders.length === 0 ? (
              <EmptyState
                icon={<ReceiptText />}
                title={t('detail.noOrders')}
                description={t('detail.noOrdersHelp')}
              />
            ) : (
              <ul className="divide-y divide-line">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link
                      to={`/orders/${o.id}`}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-cream/50"
                    >
                      <StoredImage
                        src={o.image}
                        alt=""
                        className="h-14 w-11 shrink-0 bg-cream-dark object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-ink">#{o.number}</span>
                        <span className="block text-xs text-muted">
                          {[
                            formatDate(o.placedAt),
                            t('detail.pieces', { count: o.units }),
                            t(`common:payment.${o.paymentMethod}`),
                          ].join(' · ')}
                        </span>
                        {o.return && (
                          <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted">
                            <RotateCcw className="size-3" />
                            <ReturnStatusBadge status={o.return.status} />
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="text-sm font-medium text-ink tabular-nums">
                          {formatPrice(o.total)}
                        </span>
                        <OrderStatusBadge status={o.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {customer.orders.length > orders.length && (
              <button
                type="button"
                onClick={() => setAllOrders(true)}
                className="w-full border-t border-line px-5 py-3 text-sm text-gold-dark hover:bg-cream/50"
              >
                {t('detail.showAll', { count: customer.orders.length })}
              </button>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title={t('detail.contact')}>
            <button
              type="button"
              onClick={() => copy(phone, t('detail.phone'))}
              className="group flex items-center gap-2 text-sm text-ink tabular-nums"
            >
              {phone}
              <Copy className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
              <span className="sr-only">{t('detail.copy')}</span>
            </button>
            <button
              type="button"
              onClick={() => copy(customer.email, t('detail.email'))}
              className="group mt-1 flex items-center gap-2 text-sm break-all text-muted"
            >
              {customer.email}
              <Copy className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
              <span className="sr-only">{t('detail.copy')}</span>
            </button>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button as="a" href={`tel:+91${customer.phone}`} variant="outline" size="sm">
                <Phone className="size-4" /> {t('detail.call')}
              </Button>
              <Button
                as="a"
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                variant="outline"
                size="sm"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </Button>
              <Button as="a" href={`mailto:${customer.email}`} variant="outline" size="sm">
                <Mail className="size-4" /> {t('detail.email')}
              </Button>
            </div>
          </Card>

          {(customer.sizes.length > 0 || customer.categories.length > 0) && (
            <Card title={t('detail.goodToKnow')} description={t('detail.goodToKnowHelp')}>
              <dl className="space-y-3 text-sm">
                {customer.sizes.length > 0 && (
                  <div>
                    <dt className="text-xs text-muted">{t('detail.usualSize')}</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {customer.sizes.map((s) => s.value).join(t('detail.then'))}
                    </dd>
                  </div>
                )}
                {customer.categories.length > 0 && (
                  <div>
                    <dt className="text-xs text-muted">{t('detail.buysMost')}</dt>
                    <dd className="mt-0.5 text-ink">
                      {customer.categories
                        .map((c) => `${c.value ?? t('common:noCategory')} (${c.count})`)
                        .join(' · ')}
                    </dd>
                  </div>
                )}
              </dl>
            </Card>
          )}

          <Card title={t('detail.addresses', { count: customer.addresses.length })}>
            <ul className="space-y-4">
              {customer.addresses.map((a) => (
                <li key={`${a.line}-${a.pincode}`} className="text-sm leading-relaxed text-ink">
                  {a.line}
                  <br />
                  {a.city}, {a.state} {a.pincode}
                  {customer.addresses.length > 1 && a.count > 0 && (
                    <span className="block text-xs text-muted">
                      {t('detail.used', { count: a.count })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          <CashOnDelivery customer={customer} />
        </aside>
      </div>
    </>
  );
}

export default function CustomerDetailPage() {
  const { t } = useTranslation('customers');
  const { id } = useParams();
  const { data, isPending, error } = useCustomer(id);

  if (isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title={error.status === 404 ? t('detail.notFound') : t('detail.loadFailed')}
          description={error.message}
          action={
            <Button as={Link} to="/customers" variant="outline">
              {t('detail.back')}
            </Button>
          }
        />
      </div>
    );
  }
  return <CustomerView customer={data} />;
}
