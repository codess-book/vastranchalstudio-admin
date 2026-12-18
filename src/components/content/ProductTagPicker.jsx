import { useTranslation } from 'react-i18next';
import { ArrowUp, Search, TriangleAlert, X } from 'lucide-react';
import { useId, useState } from 'react';
import { StoredImage } from '@/components/media/StoredImage';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/format';

/**
 * Pick the products shown in a video. The first one is the one on the
 * video's card; the rest appear when a shopper opens the video.
 *
 * value: product ids in order. options: live products from useProductOptions.
 * known: id → { name, hidden, missing } for tagged products that aren't live.
 */
export function ProductTagPicker({ value, onChange, options, known = {}, max, error, loading }) {
  const { t } = useTranslation('content');
  const searchId = useId();
  const [query, setQuery] = useState('');
  const byId = new Map((options ?? []).map((p) => [p.id, p]));
  const full = value.length >= max;
  const q = query.trim().toLowerCase();
  const matches = q
    ? (options ?? [])
        .filter(
          (p) =>
            !value.includes(p.id) &&
            (p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
        )
        .slice(0, 6)
    : [];

  const add = (id) => {
    onChange([...value, id]);
    setQuery('');
  };
  const remove = (id) => onChange(value.filter((v) => v !== id));
  const toFirst = (id) => onChange([id, ...value.filter((v) => v !== id)]);

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ol className="divide-y divide-line border border-line">
          {value.map((id, i) => {
            const p = byId.get(id);
            const other = known[id];
            return (
              <li key={id} className="flex items-center gap-3 p-2.5">
                <StoredImage
                  src={p?.image}
                  width={40}
                  alt=""
                  className="aspect-[3/4] w-10 shrink-0 object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">
                    {p?.name ?? other?.name ?? t('content:unknownProduct')}
                  </span>
                  {p ? (
                    <span className="block text-xs text-muted">
                      {formatPrice(p.price)} ·{' '}
                      {i === 0 ? t('content:shownOnTheVideoCard') : t('content:inTheVideo')}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-warning">
                      <TriangleAlert className="size-3.5" />
                      {other?.missing
                        ? t('content:deletedRemoveIt')
                        : t('content:notLiveDraftOrHidden')}
                    </span>
                  )}
                </span>
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => toFirst(id)}
                    aria-label={t('content:showOnCard', {
                      name: p?.name ?? t('content:thisProduct'),
                    })}
                    title={t('content:showOnTheVideoCard')}
                    className="p-1.5 text-muted hover:text-ink"
                  >
                    <ArrowUp className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(id)}
                  aria-label={`Remove ${p?.name ?? t('content:thisProduct')}`}
                  className="p-1.5 text-muted hover:text-danger"
                >
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {full ? (
        <p className="text-xs text-muted">{t('content:thatsTheMost', { max })}</p>
      ) : (
        <div className="relative">
          <label htmlFor={searchId} className="text-xs font-medium text-ink">
            {value.length ? t('content:tagAnotherProduct') : t('content:tagTheProductsShownIn')}
          </label>
          <div
            className={cn(
              'mt-1 flex h-10 items-center gap-2 border bg-white px-3 focus-within:border-ink',
              error ? 'border-danger' : 'border-line',
            )}
          >
            {loading ? (
              <Spinner className="size-4 text-muted" />
            ) : (
              <Search className="size-4 text-muted" />
            )}
            <input
              id={searchId}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('content:typeAProductNameLike')}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/70"
            />
          </div>
          {q && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto border border-line bg-white shadow-lift">
              {matches.length === 0 && (
                <li className="px-3 py-3 text-sm text-muted">
                  {t('content:noLiveProductMatches', { query })}
                </li>
              )}
              {matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => add(p.id)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-cream"
                  >
                    <StoredImage
                      src={p.image}
                      width={32}
                      alt=""
                      className="aspect-[3/4] w-8 shrink-0 object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink">{p.name}</span>
                      <span className="block text-xs text-muted">
                        {p.category} · {formatPrice(p.price)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
