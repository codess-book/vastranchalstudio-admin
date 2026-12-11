import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

/** Change vs the period before, as an arrow, a percent and a word: never colour alone. */
function Delta({ current, previous, compare }) {
  const { t } = useTranslation('dashboard');
  if (!previous) {
    return <p className="mt-2 text-xs text-muted">{current ? t('delta.nothingToCompare') : '—'}</p>;
  }
  const change = (current - previous) / previous;
  const rounded = Math.round(change * 100);
  const flat = rounded === 0;
  const up = change > 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
      <span
        className={cn(
          'inline-flex items-center gap-0.5 font-semibold tabular-nums',
          flat ? 'text-muted' : up ? 'text-success' : 'text-danger',
        )}
      >
        <Icon className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
        <span className="sr-only">{t(flat ? 'delta.same' : up ? 'delta.up' : 'delta.down')}</span>
        {flat ? '0%' : `${Math.abs(rounded)}%`}
      </span>
      {compare}
    </p>
  );
}

export function StatTile({ label, value, current, previous, compare }) {
  return (
    <div className="border border-line bg-white p-5 shadow-card">
      <p className="text-xs font-medium tracking-[0.12em] text-muted uppercase">{label}</p>
      <p className="mt-2 text-[1.75rem] leading-none font-semibold text-ink">{value}</p>
      <Delta current={current} previous={previous} compare={compare} />
    </div>
  );
}
