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
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { COD_CALL_ABOVE } from '@/features/dashboard/dashboardApi';
import { formatPrice } from '@/utils/format';
import { cn } from '@/utils/cn';

/** Everything that waits on the team, in the order the day usually goes. Words: dashboard:attention.<key>. */
const ITEMS = [
  {
    key: 'toConfirm',
    icon: ClipboardCheck,
    to: '/orders?status=placed',
    permission: P.ORDERS,
    urgent: true,
  },
  {
    key: 'bigCod',
    icon: PhoneCall,
    to: '/orders?status=placed&payment=cod',
    permission: P.ORDERS,
    hideWhenZero: true,
  },
  {
    key: 'toPack',
    icon: PackageOpen,
    to: '/orders?status=confirmed',
    permission: P.ORDERS,
  },
  {
    key: 'toShip',
    icon: Truck,
    to: '/orders?status=packed',
    permission: P.ORDERS,
  },
  {
    key: 'returns',
    icon: RotateCcw,
    to: '/returns?status=requested',
    permission: P.RETURNS,
    urgent: true,
  },
  {
    key: 'lowStock',
    icon: TriangleAlert,
    to: '/products?stock=low',
    permission: P.PRODUCTS,
  },
  {
    key: 'wanted',
    icon: BellRing,
    to: '/stock-alerts',
    permission: P.PRODUCTS,
  },
];

export function AttentionList({ attention, user }) {
  const { t } = useTranslation('dashboard');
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
            {t('attention.title')}
          </h2>
          <p className="mt-0.5 text-xs text-muted">{t('attention.description')}</p>
        </div>
      </header>

      {allClear ? (
        <p className="flex items-center gap-3 px-5 py-6 text-sm text-ink">
          <CheckCircle2 className="size-5 text-success" /> {t('attention.allClear')}
        </p>
      ) : (
        <ul className="-mr-px -mb-px grid sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ key, icon: Icon, to, urgent }) => {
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
                      <span className="text-sm font-medium text-ink">
                        {t(`attention.${key}.title`, { count: n, sizes: attention.wantedSizes })}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted">
                      {n
                        ? t(`attention.${key}.why`, { amount: formatPrice(COD_CALL_ABOVE) })
                        : t('attention.nothing')}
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
