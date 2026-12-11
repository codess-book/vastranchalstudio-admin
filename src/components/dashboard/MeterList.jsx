import { useTranslation } from 'react-i18next';

/**
 * Shares of a whole as labelled bars: one hue on a light track, the number
 * written beside it, so it reads without the bar.
 *
 *   rows: [{ label: 'Sarees', share: 0.42, value: '₹1.2L' }]
 */
export function MeterList({ rows, empty }) {
  const { t } = useTranslation('dashboard');
  if (rows.length === 0) return <p className="text-sm text-muted">{empty ?? t('meterEmpty')}</p>;
  return (
    <ul className="space-y-3.5">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink">{row.label}</span>
            <span className="shrink-0 text-muted tabular-nums">
              <span className="font-medium text-ink">{row.value}</span> ·{' '}
              {Math.round(row.share * 100)}%
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-chart-track">
            <div
              className="h-full rounded-full bg-chart"
              style={{ width: `${Math.max(row.share * 100, 1)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
