import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  PackageOpen,
  PhoneCall,
  RotateCcw,
  Truck,
  TriangleAlert,
} from 'lucide-react';
import { Link } from 'react-router';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { COD_CALL_ABOVE } from '@/features/dashboard/dashboardApi';
import { formatPrice } from '@/utils/format';
import { cn } from '@/utils/cn';

/** Everything that waits on the team, in the order the day usually goes. */
const ITEMS = [
  {
    key: 'toConfirm',
    icon: ClipboardCheck,
    title: (n) => `${n === 1 ? 'New order' : 'New orders'} to confirm`,
    why: 'Check the details and confirm, so the customer knows it is coming.',
    to: '/orders?status=placed',
    permission: P.ORDERS,
    urgent: true,
  },
  {
    key: 'bigCod',
    icon: PhoneCall,
    title: (n) => `Big cash-on-delivery ${n === 1 ? 'order' : 'orders'} to call`,
    why: `Over ${formatPrice(COD_CALL_ABOVE)}. A quick call cuts down on refused parcels.`,
    to: '/orders?status=placed&payment=cod',
    permission: P.ORDERS,
    hideWhenZero: true,
  },
  {
    key: 'toPack',
    icon: PackageOpen,
    title: (n) => `${n === 1 ? 'Order' : 'Orders'} to pack`,
    why: 'Confirmed and waiting. Print the packing slip from the order.',
    to: '/orders?status=confirmed',
    permission: P.ORDERS,
  },
  {
    key: 'toShip',
    icon: Truck,
    title: () => 'Packed, ready for the courier',
    why: 'Book the pickup so they leave today.',
    to: '/orders?status=packed',
    permission: P.ORDERS,
  },
  {
    key: 'returns',
    icon: RotateCcw,
    title: (n) => `Return ${n === 1 ? 'request' : 'requests'} to review`,
    why: 'Approve to book the pickup, or reply with a reason.',
    to: '/returns?status=requested',
    permission: P.RETURNS,
    urgent: true,
  },
  {
    key: 'lowStock',
    icon: TriangleAlert,
    title: () => 'Sizes running low',
    why: 'Only 1 or 2 pieces left. Restock or they will show as sold out.',
    to: '/products?stock=low',
    permission: P.PRODUCTS,
  },
  {
    key: 'wanted',
    icon: BellRing,
    title: (n, a) =>
      `${n === 1 ? 'Shopper wants' : 'Shoppers want'} sold-out sizes (${a.wantedSizes} sizes)`,
    why: 'They tapped “Notify me”. Restock and they get a message.',
    to: '/stock-alerts',
    permission: P.PRODUCTS,
  },
];

export function AttentionList({ attention, user }) {
  const items = ITEMS.filter(
    (item) => can(user, item.permission) && !(item.hideWhenZero && !attention[item.key]),
  );
  const allClear = items.every((item) => !attention[item.key]);

  return (
    <section
      aria-labelledby="todo-title"
      className="overflow-hidden border border-line bg-white shadow-card"
    >
      <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 id="todo-title" className="text-sm font-medium text-ink">
            Needs your attention
          </h2>
          <p className="mt-0.5 text-xs text-muted">Work waiting on you right now, oldest first.</p>
        </div>
      </header>

      {allClear ? (
        <p className="flex items-center gap-3 px-5 py-6 text-sm text-ink">
          <CheckCircle2 className="size-5 text-success" /> All caught up. Nothing is waiting on you.
        </p>
      ) : (
        <ul className="-mr-px -mb-px grid sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ key, icon: Icon, title, why, to, urgent }) => {
            const n = attention[key];
            return (
              <li key={key} className="border-r border-b border-line">
                <Link
                  to={to}
                  className={cn(
                    'group flex h-full items-start gap-4 px-5 py-4 transition-colors hover:bg-cream/60',
                    !n && 'opacity-60',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-full',
                      n && urgent ? 'bg-rose/10 text-rose' : 'bg-gold-light/60 text-gold-dark',
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="text-2xl leading-none font-semibold text-ink tabular-nums">
                        {n}
                      </span>
                      <span className="text-sm font-medium text-ink">{title(n, attention)}</span>
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted">
                      {n ? why : 'Nothing waiting.'}
                    </span>
                  </span>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-gold-dark" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
