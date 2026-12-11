import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';
import { formatCount } from '@/utils/format';

/** 1 … 4 5 6 … 12: the first, the last, and the pages around the current one. */
function pageList(page, pageCount) {
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ['gap', p] : [p]));
}

const arrow =
  'inline-flex h-9 items-center gap-1 px-3 text-sm text-ink transition-colors hover:bg-cream disabled:pointer-events-none disabled:text-muted/50';

/**
 * "Showing 26–50 of 134 orders" with previous / next and page numbers.
 * pagination comes straight from the API: { page, pageSize, total, pageCount }.
 * noun names the rows (a key under common:nouns, like "orders").
 * Renders nothing when everything fits on one page.
 */
export function Pagination({ pagination, onPageChange, noun = 'items', className }) {
  const { t } = useTranslation();
  if (!pagination || pagination.pageCount <= 1) return null;
  const { page, pageSize, total, pageCount } = pagination;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label={t('pagination.label')}
      className={cn(
        'flex flex-col items-center gap-3 border-t border-line px-5 py-3 sm:flex-row sm:justify-between',
        className,
      )}
    >
      <p className="text-xs text-muted tabular-nums">
        {t('pagination.showing', {
          from: formatCount(from),
          to: formatCount(to),
          total: formatCount(total),
          noun: t(`nouns.${noun}`, { count: total }),
        })}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className={arrow}
        >
          <ChevronLeft className="size-4" />
          <span className="sr-only sm:not-sr-only">{t('pagination.previous')}</span>
        </button>

        {/* Phones: just "2 / 6" */}
        <span className="px-2 text-sm text-ink tabular-nums sm:hidden">
          {page} / {pageCount}
        </span>
        <span className="hidden items-center gap-1 sm:flex">
          {pageList(page, pageCount).map((p, i) =>
            p === 'gap' ? (
              <span key={`gap-${i}`} aria-hidden="true" className="w-6 text-center text-muted">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={p === page ? 'page' : undefined}
                aria-label={t('pagination.page', { page: p })}
                className={cn(
                  'size-9 text-sm tabular-nums transition-colors',
                  p === page ? 'bg-espresso font-medium text-cream' : 'text-ink hover:bg-cream',
                )}
              >
                {p}
              </button>
            ),
          )}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page === pageCount}
          className={arrow}
        >
          <span className="sr-only sm:not-sr-only">{t('pagination.next')}</span>
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}
