import { cn } from '@/utils/cn';

/**
 * Underlined tabs with counts, for work queues (orders, returns, products).
 * tabs: [{ id, label }]; counts: { [id || 'all']: number }
 */
export function QueueTabs({ label, tabs, value, onChange, counts, highlight = [] }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="-mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {tabs.map((tab) => {
        const key = tab.id || 'all';
        const selected = value === tab.id;
        const count = counts?.[key];
        const urgent = highlight.includes(tab.id) && count > 0;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.id)}
            className={cn(
              '-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm whitespace-nowrap transition-colors',
              selected
                ? 'border-gold font-medium text-ink'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {tab.label}
            {count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-xs tabular-nums',
                  selected
                    ? 'bg-espresso text-cream'
                    : urgent
                      ? 'bg-rose/10 font-medium text-rose'
                      : 'bg-cream-dark text-muted',
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
