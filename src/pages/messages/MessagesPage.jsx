import {
  CheckCheck,
  ChevronDown,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  MESSAGE_TABS,
  useMessage,
  useMessages,
  useSetMessageStatus,
} from '@/features/messages/messagesApi';
import { useSettings } from '@/features/settings/settingsApi';
import { usePageParam } from '@/lib/usePageParam';
import { cn } from '@/utils/cn';
import { formatDate, timeAgo } from '@/utils/format';

const STATUS_TONE = {
  new: 'bg-gold-light/70 text-gold-dark',
  replied: 'bg-success/10 text-success',
  closed: 'bg-cream-dark text-muted',
};

/** One message, opened: what they wrote and the ways to answer. */
function Opened({ message }) {
  const { t } = useTranslation();
  const storeName = useSettings().data?.store?.name ?? 'Vastranchal Studio';
  const setStatus = useSetMessageStatus();
  const first = message.name.split(' ')[0];
  const whatsapp = `https://wa.me/91${message.phone}?text=${encodeURIComponent(
    t('messages.whatsappHello', { name: first, store: storeName, number: message.id }),
  )}`;
  const mail = message.email
    ? `mailto:${message.email}?subject=${encodeURIComponent(
        t('messages.mailSubject', { number: message.id, store: storeName }),
      )}`
    : null;
  const move = (status) =>
    setStatus.mutate(
      { id: message.id, status },
      {
        onSuccess: () => toast.success(t(`messages.moved.${status}`)),
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <div className="space-y-4 border-t border-line bg-cream/40 px-5 py-4">
      <p className="text-sm leading-relaxed whitespace-pre-line text-ink">{message.message}</p>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="text-muted">{t('messages.phone')}</dt>
          <dd className="tabular-nums">+91 {message.phone}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">{t('messages.email')}</dt>
          <dd className="break-all">{message.email || t('messages.noEmail')}</dd>
        </div>
        {message.orderNumber && (
          <div className="flex gap-2">
            <dt className="text-muted">{t('messages.order')}</dt>
            <dd className="font-mono">{message.orderNumber}</dd>
          </div>
        )}
        {message.customerId && (
          <div className="flex gap-2">
            <dt className="text-muted">{t('messages.account')}</dt>
            <dd>
              <Link
                to={`/customers/${message.customerId}`}
                className="text-gold-dark hover:underline"
              >
                {t('messages.openProfile')}
              </Link>
            </dd>
          </div>
        )}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button as="a" href={whatsapp} target="_blank" rel="noreferrer" size="sm" variant="gold">
          <MessageCircle className="size-4" /> {t('messages.replyWhatsapp')}
        </Button>
        {mail && (
          <Button as="a" href={mail} size="sm" variant="outline">
            <Mail className="size-4" /> {t('messages.replyEmail')}
          </Button>
        )}
        <Button as="a" href={`tel:+91${message.phone}`} size="sm" variant="outline">
          <Phone className="size-4" /> {t('messages.call')}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
        {message.status !== 'replied' && (
          <Button
            size="sm"
            variant="outline"
            loading={setStatus.isPending}
            onClick={() => move('replied')}
          >
            <CheckCheck className="size-4" /> {t('messages.markReplied')}
          </Button>
        )}
        {message.status !== 'closed' && (
          <Button
            size="sm"
            variant="outline"
            loading={setStatus.isPending}
            onClick={() => move('closed')}
          >
            <X className="size-4" /> {t('messages.close')}
          </Button>
        )}
        {message.status !== 'new' && (
          <Button
            size="sm"
            variant="ghost"
            loading={setStatus.isPending}
            onClick={() => move('new')}
          >
            <RotateCcw className="size-4" /> {t('messages.reopen')}
          </Button>
        )}
        {message.handledBy && (
          <span className="text-xs text-muted">
            {t('messages.handledBy', {
              name: message.handledBy.name,
              when: timeAgo(message.handledBy.at),
            })}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * The inbox for the Contact page: new first. Every message is also in the
 * store's email; answering on WhatsApp or by email, then "Mark replied",
 * keeps the team from answering twice.
 */
export default function MessagesPage() {
  const { t } = useTranslation();
  const { id: openId } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const status = params.has('status') ? params.get('status') : 'new';
  const { data, isPending, isFetching, isPlaceholderData } = useMessages({ status, page });
  // Opened from the bell or a link: show it even if it is in another tab.
  const linked = useMessage(openId && !data?.items.some((m) => m.id === openId) ? openId : null);

  // Opening or closing one keeps the tab and page the person is on.
  const query = params.toString() ? `?${params}` : '';
  const toggle = (id) =>
    navigate(id === openId ? `/messages${query}` : `/messages/${id}${query}`, { replace: true });
  const items = data?.items ?? [];
  const list =
    linked.data && !items.some((m) => m.id === linked.data.id) ? [linked.data, ...items] : items;

  return (
    <>
      <PageHeader title={t('messages.title')} description={t('messages.description')} />
      <QueueTabs
        label={t('messages.tabsLabel')}
        tabs={MESSAGE_TABS.map((id) => ({ id, label: t(`messages.tabs.${id || 'all'}`) }))}
        value={status}
        onChange={(id) =>
          setParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set('status', id);
            next.delete('page');
            return next;
          })
        }
        counts={data?.counts}
        highlight={['new']}
      />
      {isPending ? (
        <div className="space-y-px border border-line bg-white" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<Inbox />}
            title={t('messages.empty')}
            description={t('messages.emptyText')}
          />
        </div>
      ) : (
        <div
          className={cn(
            'border border-line bg-white shadow-card transition-opacity',
            isPlaceholderData && isFetching && 'opacity-60',
          )}
        >
          <ul className="divide-y divide-line">
            {list.map((m) => {
              const open = m.id === openId;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => toggle(m.id)}
                    className="grid w-full gap-1 px-5 py-4 text-left transition-colors hover:bg-cream/50 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-ink">{m.name}</span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-medium',
                            STATUS_TONE[m.status],
                          )}
                        >
                          {t(`messages.status.${m.status}`)}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-muted">
                        {`${t(`messages.topics.${m.topic}`)} · ${m.message}`}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 text-xs text-muted">
                      <span
                        title={formatDate(m.createdAt)}
                      >{`${m.id} · ${timeAgo(m.createdAt)}`}</span>
                      <ChevronDown
                        className={cn('size-4 transition-transform', open && 'rotate-180')}
                      />
                    </span>
                  </button>
                  {open && <Opened message={m} />}
                </li>
              );
            })}
          </ul>
          <Pagination pagination={data.pagination} onPageChange={setPage} noun="messages" />
        </div>
      )}
    </>
  );
}
