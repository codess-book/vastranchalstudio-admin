import * as Menu from '@radix-ui/react-dropdown-menu';
import {
  Ban,
  Bell,
  BellRing,
  CircleAlert,
  Package,
  PackageX,
  Mail,
  RotateCcw,
  Star,
  TriangleAlert,
  Undo2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import {
  useDismiss,
  useMarkRead,
  useNotifications,
} from '@/features/notifications/notificationsApi';
import { cn } from '@/utils/cn';
import { formatPrice, timeAgo } from '@/utils/format';

const ICONS = {
  order_placed: Package,
  order_cancelled: Ban,
  refund_failed: CircleAlert,
  paid_sold_out: Undo2,
  stock_low: TriangleAlert,
  stock_out: PackageX,
  return_requested: RotateCcw,
  return_refund_failed: CircleAlert,
  contact_message: Mail,
  review_pending: Star,
};

const isStock = (n) => n.type.startsWith('stock_');

/** Where a notification leads: its order, or the product to restock. */
const linkFor = (n) =>
  n.type === 'review_pending'
    ? '/reviews'
    : n.message
      ? `/messages/${n.message.number}`
      : n.returnRequest
        ? `/returns/${n.returnRequest.number}`
        : n.order
          ? `/orders/${n.order.id}`
          : n.product
            ? `/products/${n.product.id}`
            : '/orders';

/** The words for one notification, in the admin language. */
function useWords() {
  const { t } = useTranslation();
  return (n) => {
    if (isStock(n)) {
      const p = n.product ?? {};
      return {
        title: t(`notifications.types.${n.type}`, { name: p.name, size: p.size }),
        body:
          n.type === 'stock_out'
            ? t('notifications.stockOutLine')
            : t('notifications.stockLowLine', { count: p.stock }),
      };
    }
    if (n.type === 'review_pending') {
      return {
        title: t('notifications.types.review_pending', { name: n.data?.customer ?? '' }),
        body: t('notifications.reviewLine', {
          product: n.product?.name ?? '',
          count: n.product?.stock ?? 0,
        }),
      };
    }
    if (n.message) {
      return {
        title: t('notifications.types.contact_message', { name: n.data?.customer ?? '' }),
        body: t(`messages.topics.${n.message.topic}`),
      };
    }
    if (n.returnRequest) {
      return {
        title: t(`notifications.types.${n.type}`, {
          number: n.returnRequest.number,
          item: n.returnRequest.item ?? '',
        }),
        body: t('notifications.returnLine', {
          customer: n.data?.customer,
          order: n.order?.number ?? '',
          total: formatPrice(n.data?.total ?? 0),
        }),
      };
    }
    const number = n.order?.number ?? '';
    const method = n.data?.method ? t(`payment.${n.data.method}`) : '';
    return {
      title: t(`notifications.types.${n.type}`, { number }),
      body:
        n.type === 'order_placed'
          ? t('notifications.orderLine', {
              customer: n.data?.customer,
              city: n.data?.city,
              total: formatPrice(n.data?.total ?? 0),
              method,
            })
          : t('notifications.shortLine', {
              customer: n.data?.customer,
              total: formatPrice(n.data?.total ?? 0),
            }),
    };
  };
}

/** A short two-note chime, made in the browser (no sound file to load). */
function chime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.16;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {
    // Sound is a nicety; the badge and pop-up still show.
  }
}

const canDesktop = () => typeof window !== 'undefined' && 'Notification' in window;

/** "(3) Vastranchal Studio Admin" while something is unread. */
function useTitleCount(count) {
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\+?\)\s*/, '');
    document.title = count ? `(${count > 99 ? '99+' : count}) ${base}` : base;
  }, [count]);
}

export function NotificationBell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const words = useWords();
  const { data } = useNotifications();
  const markRead = useMarkRead();
  const dismiss = useDismiss();
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState(() =>
    canDesktop() ? window.Notification.permission : 'unsupported',
  );
  // Ids already seen in an earlier check: only newer ones ring.
  const seen = useRef(null);

  const unread = data?.unread ?? 0;
  useTitleCount(unread);

  useEffect(() => {
    if (!data) return;
    const ids = data.items.map((n) => n.id);
    if (seen.current === null) {
      seen.current = new Set(ids); // first look after opening the admin: no ringing
      return;
    }
    const fresh = data.items.filter((n) => !n.read && !seen.current.has(n.id));
    ids.forEach((id) => seen.current.add(id));
    if (!fresh.length) return;

    chime();
    // The lists and the dashboard show the change straight away.
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    if (fresh.some(isStock)) queryClient.invalidateQueries({ queryKey: ['stock'] });
    if (fresh.some((n) => n.message)) queryClient.invalidateQueries({ queryKey: ['messages'] });
    if (fresh.some((n) => n.returnRequest))
      queryClient.invalidateQueries({ queryKey: ['returns'] });
    const go = (n) => {
      markRead.mutate([n.id]);
      navigate(linkFor(n));
    };
    fresh.slice(0, 3).forEach((n) => {
      const { title, body } = words(n);
      toast(title, {
        description: body,
        duration: 20_000,
        action: { label: t('notifications.open'), onClick: () => go(n) },
      });
      if (permission === 'granted' && document.visibilityState !== 'visible') {
        try {
          const desktop = new window.Notification(title, {
            body,
            tag: n.id,
            icon: '/favicon-32x32.png',
          });
          desktop.onclick = () => {
            window.focus();
            go(n);
            desktop.close();
          };
        } catch {
          // Some browsers allow desktop alerts only from a service worker.
        }
      }
    });
    // Only data should trigger this; the rest are stable enough per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const askDesktop = async () => {
    if (!canDesktop()) return;
    setPermission(await window.Notification.requestPermission());
  };

  const items = data?.items ?? [];

  return (
    <Menu.Root open={open} onOpenChange={setOpen}>
      <Menu.Trigger
        aria-label={
          unread ? t('notifications.openNew', { count: unread }) : t('notifications.title')
        }
        title={t('notifications.title')}
        className="relative grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink data-[state=open]:bg-cream data-[state=open]:text-ink"
      >
        {unread ? <BellRing className="size-5 text-ink" /> : <Bell className="size-5" />}
        {unread > 0 && (
          <span className="absolute top-1 right-1 grid min-w-4.5 place-items-center rounded-full bg-danger px-1 text-[0.625rem] leading-4.5 font-semibold text-white tabular-nums">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 flex max-h-[min(32rem,80vh)] w-[min(24rem,calc(100vw-1.5rem))] flex-col border border-line bg-white shadow-lift data-[state=open]:animate-zoom-in"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <p className="text-sm font-medium text-ink">{t('notifications.title')}</p>
            <div className="flex items-center gap-3">
              {unread > 0 && (
                <button
                  type="button"
                  onClick={() => markRead.mutate(undefined)}
                  className="text-xs font-medium text-gold-dark hover:underline"
                >
                  {t('notifications.markAll')}
                </button>
              )}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => dismiss.mutate(undefined)}
                  disabled={dismiss.isPending}
                  className="text-xs font-medium text-muted hover:text-ink hover:underline disabled:opacity-50"
                >
                  {t('notifications.clearAll')}
                </button>
              )}
            </div>
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm leading-relaxed text-muted">
              {t('notifications.empty')}
            </p>
          ) : (
            <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
              {items.map((n) => {
                const Icon = ICONS[n.type] ?? Bell;
                const { title, body } = words(n);
                return (
                  <div key={n.id} className={cn('flex', !n.read && 'bg-gold-light/25')}>
                    <Menu.Item asChild>
                      <Link
                        to={linkFor(n)}
                        onClick={() => {
                          if (!n.read) markRead.mutate([n.id]);
                          setOpen(false);
                        }}
                        className={cn(
                          'flex min-w-0 flex-1 gap-3 py-3 pr-1 pl-4 outline-none transition-colors hover:bg-cream/70 data-[highlighted]:bg-cream/70',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 grid size-8 shrink-0 place-items-center rounded-full',
                            n.type === 'order_placed'
                              ? 'bg-gold-light/60 text-gold-dark'
                              : n.type === 'stock_low'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-danger/10 text-danger',
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-ink">{title}</span>
                          <span className="block truncate text-xs text-muted">{body}</span>
                          <span className="mt-0.5 block text-[0.6875rem] text-muted">
                            {timeAgo(n.createdAt)}
                          </span>
                        </span>
                        {!n.read && (
                          <span
                            aria-label={t('notifications.unread')}
                            className="mt-2 size-2 shrink-0 rounded-full bg-danger"
                          />
                        )}
                      </Link>
                    </Menu.Item>
                    <Menu.Item
                      aria-label={t('notifications.dismiss')}
                      title={t('notifications.dismiss')}
                      onSelect={(event) => {
                        event.preventDefault(); // keep the list open
                        dismiss.mutate([n.id]);
                      }}
                      className="grid w-9 shrink-0 cursor-pointer place-items-center text-muted outline-none transition-colors hover:bg-cream/70 hover:text-ink data-[highlighted]:bg-cream/70 data-[highlighted]:text-ink"
                    >
                      <X className="size-4" />
                    </Menu.Item>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2 border-t border-line px-4 py-3">
            {permission === 'default' && (
              <button
                type="button"
                onClick={askDesktop}
                className="block text-left text-xs font-medium text-gold-dark hover:underline"
              >
                {t('notifications.desktopOn')}
                <span className="block font-normal text-muted">
                  {t('notifications.desktopHint')}
                </span>
              </button>
            )}
            {permission === 'denied' && (
              <p className="text-xs text-muted">{t('notifications.desktopBlocked')}</p>
            )}
            <Link
              to="/orders"
              onClick={() => setOpen(false)}
              className="block text-xs font-medium tracking-[0.12em] text-ink uppercase hover:underline"
            >
              {t('notifications.allOrders')}
            </Link>
          </div>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
