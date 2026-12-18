import { BellRing, Check, MessageCircle, PackageCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { StoredImage } from '@/components/media/StoredImage';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSettings } from '@/features/settings/settingsApi';
import { STOCK_TABS, useNotifyWaiting, useSetSizeStock, useStock } from '@/features/stock/stockApi';
import { usePageParam } from '@/lib/usePageParam';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

/** A small "how many do you have" box with its own Save. */
function StockBox({ row }) {
  const { t } = useTranslation('stock');
  const save = useSetSizeStock();
  const [value, setValue] = useState(String(row.stock));
  const changed = value !== String(row.stock);
  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { productId: row.productId, size: row.size, stock: value },
      {
        onSuccess: ({ waiting }) =>
          toast.success(
            waiting
              ? t('backInStock', { size: row.size, count: waiting })
              : t('saved', { count: Number(value), size: row.size }),
          ),
        onError: (err) => toast.error(err.message),
      },
    );
  };
  return (
    <form onSubmit={submit} noValidate className="flex items-center gap-1.5">
      <label className="sr-only" htmlFor={`stock-${row.productId}-${row.size}`}>
        {t('pieces', { size: row.size })}
      </label>
      <input
        id={`stock-${row.productId}-${row.size}`}
        type="number"
        min={0}
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-9 w-16 border border-line bg-white px-2 text-right text-sm text-ink tabular-nums outline-none focus:border-ink"
      />
      <Button
        type="submit"
        size="sm"
        variant={changed ? 'gold' : 'outline'}
        disabled={!changed}
        loading={save.isPending}
        className="h-9 px-3"
      >
        {t('common:actions.save')}
      </Button>
    </form>
  );
}

/**
 * Telling shoppers a size is back: those who left an email get one by
 * itself; for WhatsApp the team taps each person's ready-made chat and
 * presses Send (sending automatically needs the paid WhatsApp Business API).
 */
function NotifyModal({ row, onClose }) {
  const { t } = useTranslation('stock');
  const notify = useNotifyWaiting();
  const store = useSettings().data?.store;
  const [result, setResult] = useState(null);
  const [opened, setOpened] = useState(() => new Set());
  const message = t('notify.preview', {
    name: row.name,
    size: row.size,
    store: store?.name ?? 'our store',
  });

  if (result) {
    return (
      <Modal
        open
        onOpenChange={(open) => !open && onClose()}
        title={t('notify.doneTitle', { count: result.notified })}
        description={
          result.emailed ? t('notify.emailed', { count: result.emailed }) : t('notify.noEmails')
        }
      >
        {result.whatsapp.length > 0 && (
          <>
            <p className="mb-3 text-sm text-ink">{t('notify.whatsappSteps')}</p>
            <ul className="mb-6 max-h-72 space-y-2 overflow-y-auto">
              {result.whatsapp.map((w) => (
                <li
                  key={w.phone}
                  className="flex items-center justify-between gap-3 border border-line px-3 py-2"
                >
                  <span className="text-sm tabular-nums text-ink">+91 {w.phone}</span>
                  <Button
                    as="a"
                    href={w.link}
                    target="_blank"
                    rel="noreferrer"
                    size="sm"
                    variant={opened.has(w.phone) ? 'outline' : 'gold'}
                    onClick={() => setOpened((all) => new Set(all).add(w.phone))}
                  >
                    {opened.has(w.phone) ? (
                      <>
                        <Check className="size-4" /> {t('notify.opened')}
                      </>
                    ) : (
                      <>
                        <MessageCircle className="size-4" /> WhatsApp
                      </>
                    )}
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            {t('notify.close')}
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('notify.title', { count: row.waiting })}
      description={t('notify.description')}
    >
      <p lang="en" className="mb-6 rounded-lg bg-[#e7f8dc] px-4 py-3 text-sm text-ink">
        {message}
      </p>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          {t('common:actions.notNow')}
        </Button>
        <Button
          variant="gold"
          loading={notify.isPending}
          onClick={() =>
            notify.mutate(
              { productId: row.productId, size: row.size },
              {
                onSuccess: (data) => {
                  toast.success(t('notify.sent', { count: data.notified }));
                  setResult(data);
                },
                onError: (e) => {
                  toast.error(e.message);
                  onClose();
                },
              },
            )
          }
        >
          <BellRing className="size-4" /> {t('notify.send')}
        </Button>
      </div>
    </Modal>
  );
}

function Row({ row, tab, salesDays, onNotify }) {
  const { t } = useTranslation('stock');
  const ready = tab === 'waiting' && row.stock > 0;
  return (
    <li
      className={cn(
        'flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-5',
        ready && 'bg-success/5',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <StoredImage
          src={row.image}
          width={44}
          alt=""
          className="aspect-[3/4] w-11 shrink-0 object-cover"
        />
        <div className="min-w-0">
          <Link
            to={`/products/${row.productId}`}
            className="block truncate font-medium text-ink hover:text-gold-dark hover:underline"
          >
            {row.name}
          </Link>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span className="rounded bg-cream-dark px-1.5 py-0.5 font-medium text-ink">
              {t('size', { size: row.size })}
            </span>
            <span className={cn(row.stock === 0 && 'font-medium text-danger')}>
              {row.stock === 0 ? t('common:stock.soldOut') : t('left', { count: row.stock })}
            </span>
            <span>{`· ${t('sold', { count: row.sold30, days: salesDays })}`}</span>
            {!row.live && <span>{`· ${t('notLive')}`}</span>}
          </p>
          {row.waiting > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-ink">
              <BellRing className="size-3.5 text-gold-dark" />
              {t('waiting', { count: row.waiting })}
              {row.lastAt && (
                <span className="font-normal text-muted">
                  {`· ${t('lastAsked', { when: timeAgo(row.lastAt) })}`}
                </span>
              )}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 pl-14 sm:pl-0">
        {ready ? (
          <Button variant="gold" size="sm" onClick={() => onNotify(row)}>
            <MessageCircle className="size-4" /> {t('tell', { count: row.waiting })}
          </Button>
        ) : (
          <StockBox key={`${row.productId}-${row.size}-${row.stock}`} row={row} />
        )}
      </div>
    </li>
  );
}

export default function StockAlertsPage() {
  const { t } = useTranslation('stock');
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const filters = { tab: params.get('tab') ?? 'waiting', page };
  const { data, isPending, isFetching, isPlaceholderData } = useStock(filters);
  const [notifying, setNotifying] = useState(null);
  const tab = data?.tab ?? filters.tab;
  const items = data?.items ?? [];

  return (
    <>
      <PageHeader
        title={t('title')}
        description={
          data ? t('description', { count: data.shoppersWaiting }) : t('descriptionLoading')
        }
      />
      <QueueTabs
        label={t('tabsLabel')}
        tabs={STOCK_TABS.map((x) => ({ id: x.id, label: t(`tabs.${x.id}`) }))}
        value={tab}
        onChange={(id) => setParams(id === 'waiting' ? {} : { tab: id })}
        counts={data?.counts}
        highlight={['waiting']}
      />
      {tab === 'low' && data && (
        <p className="-mt-1 mb-4 text-xs text-muted">{t('lowHelp', { count: data.lowStock })}</p>
      )}

      {isPending ? (
        <Skeleton className="h-80" />
      ) : items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<PackageCheck />}
            title={t(`empty.${tab}.title`)}
            description={t(`empty.${tab}.description`)}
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
            {items.map((row) => (
              <Row
                key={`${row.productId}-${row.size}`}
                row={row}
                tab={tab}
                salesDays={data.salesDays}
                onNotify={setNotifying}
              />
            ))}
          </ul>
          <Pagination pagination={data.pagination} onPageChange={setPage} noun="sizes" />
        </div>
      )}

      {data?.recent.length > 0 && (
        <Card title={t('recent')} className="mt-6" bodyClassName="p-0">
          <ul className="divide-y divide-line text-sm">
            {data.recent.map((a) => (
              <li
                key={`${a.productId}-${a.size}-${a.notifiedAt}`}
                className="flex items-center gap-3 px-5 py-3"
              >
                <Check className="size-4 shrink-0 text-success" />
                <span className="min-w-0 flex-1 text-ink">
                  {t('told', { name: a.name, size: a.size, count: a.waiting })}
                </span>
                <span className="shrink-0 text-xs text-muted">
                  {a.notifiedBy} · {timeAgo(a.notifiedAt)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {notifying && <NotifyModal row={notifying} onClose={() => setNotifying(null)} />}
    </>
  );
}
