import { BellRing, Check, MessageCircle, PackageCheck } from 'lucide-react';
import { useState } from 'react';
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

const EMPTY = {
  waiting: {
    title: 'No one is waiting',
    description: 'When a size sells out, shoppers can tap “Notify me”. They show up here.',
  },
  low: { title: 'Nothing is running low', description: 'Every size has more than a couple left.' },
  out: { title: 'Nothing is sold out', description: 'Every size of every live product has stock.' },
};

/** A small "how many do you have" box with its own Save. */
function StockBox({ row }) {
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
              ? `${row.size} is back in stock. Now tell the ${waiting} waiting ${waiting === 1 ? 'shopper' : 'shoppers'}.`
              : `Stock saved: ${value} in ${row.size}`,
          ),
        onError: (err) => toast.error(err.message),
      },
    );
  };
  return (
    <form onSubmit={submit} noValidate className="flex items-center gap-1.5">
      <label className="sr-only" htmlFor={`stock-${row.productId}-${row.size}`}>
        Pieces in stock, size {row.size}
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
        Save
      </Button>
    </form>
  );
}

/** The WhatsApp message shoppers get, shown before sending. */
function NotifyModal({ row, onClose }) {
  const notify = useNotifyWaiting();
  const store = useSettings().data?.store;
  const message = `Good news! ${row.name} in size ${row.size} is back in stock at ${store?.name ?? 'our store'}. Tap to shop before it sells out again: ${store?.website ?? ''}`;
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Tell ${row.waiting} ${row.waiting === 1 ? 'shopper' : 'shoppers'}?`}
      description="Each one gets this WhatsApp message, with a link to the product."
    >
      <p className="mb-6 rounded-lg bg-[#e7f8dc] px-4 py-3 text-sm text-ink">{message}</p>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Not now
        </Button>
        <Button
          variant="gold"
          loading={notify.isPending}
          onClick={() =>
            notify.mutate(
              { productId: row.productId, size: row.size },
              {
                onSuccess: ({ notified }) => {
                  toast.success(
                    `Message sent to ${notified} ${notified === 1 ? 'shopper' : 'shoppers'}`,
                  );
                  onClose();
                },
                onError: (e) => {
                  toast.error(e.message);
                  onClose();
                },
              },
            )
          }
        >
          <MessageCircle className="size-4" /> Send message
        </Button>
      </div>
    </Modal>
  );
}

function Row({ row, tab, salesDays, onNotify }) {
  const ready = tab === 'waiting' && row.stock > 0;
  return (
    <li
      className={cn(
        'flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-5',
        ready && 'bg-success/5',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <StoredImage src={row.image} alt="" className="aspect-[3/4] w-11 shrink-0 object-cover" />
        <div className="min-w-0">
          <Link
            to={`/products/${row.productId}`}
            className="block truncate font-medium text-ink hover:text-gold-dark hover:underline"
          >
            {row.name}
          </Link>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span className="rounded bg-cream-dark px-1.5 py-0.5 font-medium text-ink">
              Size {row.size}
            </span>
            <span className={cn(row.stock === 0 && 'font-medium text-danger')}>
              {row.stock === 0 ? 'Sold out' : `${row.stock} left`}
            </span>
            <span>
              · {row.sold30} sold in {salesDays} days
            </span>
            {!row.live && <span>· not live</span>}
          </p>
          {row.waiting > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-ink">
              <BellRing className="size-3.5 text-gold-dark" />
              {row.waiting} {row.waiting === 1 ? 'shopper' : 'shoppers'} waiting
              {row.lastAt && (
                <span className="font-normal text-muted">· last asked {timeAgo(row.lastAt)}</span>
              )}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 pl-14 sm:pl-0">
        {ready ? (
          <Button variant="gold" size="sm" onClick={() => onNotify(row)}>
            <MessageCircle className="size-4" /> Tell {row.waiting}
          </Button>
        ) : (
          <StockBox key={`${row.productId}-${row.size}-${row.stock}`} row={row} />
        )}
      </div>
    </li>
  );
}

export default function StockAlertsPage() {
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
        title="Stock alerts"
        description={
          data
            ? `${data.shoppersWaiting} ${data.shoppersWaiting === 1 ? 'shopper is' : 'shoppers are'} waiting for sold-out sizes. Add stock here; when a size is back, tell them on WhatsApp with one tap.`
            : 'Shoppers waiting for sold-out sizes, and sizes to restock.'
        }
      />
      <QueueTabs
        label="Stock list"
        tabs={STOCK_TABS}
        value={tab}
        onChange={(id) => setParams(id === 'waiting' ? {} : { tab: id })}
        counts={data?.counts}
        highlight={['waiting']}
      />
      {tab === 'low' && data && (
        <p className="-mt-1 mb-4 text-xs text-muted">
          {data.lowStock} or fewer left. Best sellers first.
        </p>
      )}

      {isPending ? (
        <Skeleton className="h-80" />
      ) : items.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState icon={<PackageCheck />} {...EMPTY[tab]} />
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
          <Pagination
            pagination={data.pagination}
            onPageChange={setPage}
            noun={['size', 'sizes']}
          />
        </div>
      )}

      {data?.recent.length > 0 && (
        <Card title="Messages sent recently" className="mt-6" bodyClassName="p-0">
          <ul className="divide-y divide-line text-sm">
            {data.recent.map((a) => (
              <li
                key={`${a.productId}-${a.size}-${a.notifiedAt}`}
                className="flex items-center gap-3 px-5 py-3"
              >
                <Check className="size-4 shrink-0 text-success" />
                <span className="min-w-0 flex-1 text-ink">
                  {a.name}, size {a.size}: told {a.waiting}{' '}
                  {a.waiting === 1 ? 'shopper' : 'shoppers'}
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
