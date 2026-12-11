import { useQueries } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Logo } from '@/components/brand/Logo';
import { StoredImage } from '@/components/media/StoredImage';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';
import { getOrder, orderKeys } from '@/features/orders/ordersApi';
import { formatPhone, useSettings } from '@/features/settings/settingsApi';
import ForbiddenPage from '@/pages/ForbiddenPage';
import { formatPrice } from '@/utils/format';

const date = (ms) =>
  new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/*
 * The slip goes inside the parcel to the customer, so it is in English like the
 * website, whatever language the admin is in.
 */
/* eslint-disable i18next/no-literal-string */
/** One A4 page per order: what to pack, where it goes and what to collect. */
function Slip({ order, settings }) {
  const { store, legal, returns } = settings;
  const from = legal.address;
  const cod = order.paymentMethod === 'cod';
  const a = order.address;
  return (
    <article
      lang="en"
      className="mx-auto flex min-h-[calc(297mm-24mm)] max-w-[186mm] flex-col bg-white p-8 text-ink shadow-card break-after-page print:p-0 print:shadow-none"
    >
      <header className="flex items-start justify-between gap-6 border-b-2 border-ink pb-5">
        <div>
          <Logo variant="full" height={46} />
          <p className="mt-2 text-xs text-muted">
            {store.website} · {formatPhone(store.phone)}
          </p>
          {from.line1 && (
            <p className="text-xs text-muted">
              {[from.line1, from.line2, from.city, `${from.state} ${from.pincode}`]
                .filter(Boolean)
                .join(', ')}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-xs tracking-[0.2em] text-muted uppercase">Packing slip</p>
          <p className="mt-1 font-mono text-2xl font-semibold">#{order.number}</p>
          <p className="text-sm text-muted">Ordered {date(order.placedAt)}</p>
        </div>
      </header>

      <section className="mt-6 grid grid-cols-[1fr_auto] gap-6">
        <div>
          <p className="text-xs tracking-[0.2em] text-muted uppercase">Ship to</p>
          <p className="mt-2 text-lg font-semibold">{a.name}</p>
          <p className="text-base leading-snug">{a.line}</p>
          <p className="text-base leading-snug">
            {a.city}, {a.state}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-wider">{a.pincode}</p>
          <p className="mt-1 text-base">Phone: +91 {a.phone}</p>
        </div>
        <div
          className={
            cod
              ? 'self-start border-4 border-ink px-5 py-4 text-center'
              : 'self-start border-2 border-dashed border-ink/60 px-5 py-4 text-center'
          }
        >
          <p className="text-xs font-semibold tracking-[0.15em] uppercase">
            {cod ? 'Cash on delivery' : 'Prepaid'}
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums">
            {cod ? formatPrice(order.total) : 'Paid'}
          </p>
          <p className="mt-1 text-xs">{cod ? 'Collect this amount' : 'Do not collect money'}</p>
        </div>
      </section>

      <table className="mt-8 w-full text-sm">
        <thead>
          <tr className="border-b border-ink text-left text-xs tracking-[0.12em] uppercase">
            <th className="w-10 py-2">✓</th>
            <th className="py-2">Item</th>
            <th className="py-2 text-center">Size</th>
            <th className="py-2 text-center">Qty</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {order.items.map((item) => (
            <tr key={`${item.productId}-${item.size}`}>
              <td className="py-3">
                <span className="block size-5 border-2 border-ink" />
              </td>
              <td className="py-3">
                <span className="flex items-center gap-3">
                  <StoredImage
                    src={item.image}
                    className="h-14 w-10 shrink-0 object-cover object-top"
                  />
                  <span className="text-base">{item.name}</span>
                </span>
              </td>
              <td className="py-3 text-center text-lg font-semibold">{item.size}</td>
              <td className="py-3 text-center text-lg font-semibold">{item.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-auto pt-10">
        <div className="grid grid-cols-2 gap-8 text-sm">
          <p className="border-t border-ink/50 pt-2 text-muted">Packed by</p>
          <p className="border-t border-ink/50 pt-2 text-muted">Checked by</p>
        </div>
        <p className="mt-8 text-center font-serif text-lg">
          Thank you for shopping with {store.name}.
        </p>
        <p className="mt-1 text-center text-xs text-muted">
          Need a different size? Request a return{returns.exchanges ? ' or exchange' : ''} within{' '}
          {returns.returnDays} days at {store.website}/account/orders
        </p>
      </div>
    </article>
  );
}

/* eslint-enable i18next/no-literal-string */

export default function PackingSlipsPage() {
  const { t } = useTranslation('orders');
  const { user } = useAdminAuth();
  const [params] = useSearchParams();
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean).slice(0, 50);
  const results = useQueries({
    queries: ids.map((id) => ({ queryKey: orderKeys.detail(id), queryFn: () => getOrder(id) })),
  });

  const settings = useSettings();

  if (!can(user, P.ORDERS)) return <ForbiddenPage />;
  const loading = results.some((r) => r.isPending) || settings.isPending;
  const orders = results.filter((r) => r.data).map((r) => r.data);

  return (
    <div className="min-h-dvh bg-canvas py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-6 flex max-w-[186mm] items-center justify-between gap-4 px-4 print:hidden">
        <p className="text-sm text-muted">
          {loading ? t('slips.loading') : t('slips.ready', { count: orders.length })}
        </p>
        <Button variant="gold" disabled={loading || !orders.length} onClick={() => window.print()}>
          <Printer className="size-4" /> {t('slips.print')}
        </Button>
      </div>
      {loading ? (
        <div className="grid place-items-center py-20">
          <Spinner className="size-6 text-gold" />
        </div>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {orders.map((order) => (
            <Slip key={order.id} order={order} settings={settings.data} />
          ))}
        </div>
      )}
    </div>
  );
}
