import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { formatPrice, timeAgo } from '@/utils/format';

/** The latest orders: a table on wide screens, stacked rows on phones. */
export function RecentOrders({ orders, now }) {
  const { t } = useTranslation('dashboard');
  return (
    <section className="border border-line bg-white shadow-card">
      <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-sm font-medium text-ink">{t('recent.title')}</h2>
          <p className="mt-0.5 text-xs text-muted">{t('recent.description')}</p>
        </div>
        <Link
          to="/orders"
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-gold-dark uppercase hover:underline"
        >
          {t('recent.all')} <ArrowRight className="size-3.5" />
        </Link>
      </header>

      <table className="hidden w-full text-sm md:table">
        <thead className="text-left text-xs text-muted">
          <tr className="border-b border-line">
            <th className="px-5 py-2.5 font-medium">{t('recent.order')}</th>
            <th className="px-3 py-2.5 font-medium">{t('recent.customer')}</th>
            <th className="px-3 py-2.5 font-medium">{t('recent.payment')}</th>
            <th className="px-3 py-2.5 text-right font-medium">{t('recent.amount')}</th>
            <th className="px-5 py-2.5 font-medium">{t('recent.status')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-cream/50">
              <td className="px-5 py-3">
                <Link
                  to={`/orders/${order.id}`}
                  className="font-medium text-ink hover:text-gold-dark hover:underline"
                >
                  #{order.number}
                </Link>
                <p className="text-xs text-muted">{timeAgo(order.placedAt, now)}</p>
              </td>
              <td className="px-3 py-3">
                <p className="text-ink">{order.customer}</p>
                <p className="text-xs text-muted">
                  {order.city} · {t('itemsCount', { count: order.items })}
                </p>
              </td>
              <td className="px-3 py-3 text-muted">{t(`common:payment.${order.paymentMethod}`)}</td>
              <td className="px-3 py-3 text-right font-medium text-ink tabular-nums">
                {formatPrice(order.total)}
              </td>
              <td className="px-5 py-3">
                <OrderStatusBadge status={order.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden">
        {orders.map((order) => (
          <li key={order.id}>
            <Link
              to={`/orders/${order.id}`}
              className="flex items-start justify-between gap-3 px-5 py-3.5"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">{order.customer}</span>
                <span className="block text-xs text-muted">
                  #{order.number} · {timeAgo(order.placedAt, now)}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="text-sm font-medium text-ink tabular-nums">
                  {formatPrice(order.total)}
                </span>
                <OrderStatusBadge status={order.status} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
