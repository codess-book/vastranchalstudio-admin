import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

/** Rounds an axis top up to 1, 2, 2.5 or 5 × a power of ten. */
function niceTicks(max, count = 4) {
  if (max <= 0) return [0, 1, 2, 3, 4];
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw);
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

/**
 * One series of columns over time. Hover, tap or tab to a column for its
 * numbers; `showTable` swaps the drawing for a plain table of the same data.
 *
 *   data: [{ label: 'Mon', full: 'Mon, 8 Dec', value: 12500, detail: '4 orders' }]
 */
export function ColumnChart({
  data,
  formatValue,
  formatTick = formatValue,
  valueName,
  showTable = false,
  className,
}) {
  const { t } = useTranslation('dashboard');
  const [active, setActive] = useState(null);
  const id = useId();
  const ticks = niceTicks(Math.max(...data.map((d) => d.value)));
  const top = ticks[ticks.length - 1];
  const labelEvery = Math.ceil(data.length / 8);

  if (showTable) {
    return (
      <div className={cn('max-h-80 overflow-auto', className)}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="py-2 font-medium">{t('chart.when')}</th>
              <th className="py-2 text-right font-medium">{valueName}</th>
              <th className="py-2 text-right font-medium">{t('kpi.orders')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((d) => (
              <tr key={d.full}>
                <td className="py-2 text-ink">{d.full}</td>
                <td className="py-2 text-right text-ink tabular-nums">{formatValue(d.value)}</td>
                <td className="py-2 text-right text-muted tabular-nums">{d.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const point = active === null ? null : data[active];
  const x = active === null ? 0 : ((active + 0.5) / data.length) * 100;

  return (
    <div className={cn('flex gap-3', className)}>
      {/* Y axis */}
      <div
        aria-hidden="true"
        className="relative h-56 w-12 shrink-0 text-right text-[0.6875rem] text-muted tabular-nums"
      >
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 translate-y-1/2 leading-none"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {formatTick(tick)}
          </span>
        ))}
      </div>

      <div className="relative min-w-0 flex-1">
        <div className="relative h-56">
          {/* Grid */}
          {ticks.map((tick) => (
            <span
              key={tick}
              aria-hidden="true"
              className={cn(
                'absolute inset-x-0 border-t',
                tick === 0 ? 'border-ink/25' : 'border-line/70',
              )}
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}

          {/* Columns: the whole slot is the hit area, the bar is the mark. */}
          <div
            role="list"
            aria-label={`${valueName} chart`}
            className="absolute inset-0 flex items-end gap-[2px]"
            onMouseLeave={() => setActive(null)}
          >
            {data.map((d, i) => (
              <button
                key={d.full}
                type="button"
                role="listitem"
                aria-label={`${d.full}: ${formatValue(d.value)}, ${d.detail}`}
                aria-describedby={active === i ? id : undefined}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(i)}
                className="group flex h-full min-w-0 flex-1 items-end justify-center outline-none focus-visible:bg-gold-light/40"
              >
                <span
                  className={cn(
                    'block w-full max-w-6 rounded-t-[4px] transition-colors',
                    active === i ? 'bg-gold-dark' : 'bg-chart group-hover:bg-gold-dark',
                  )}
                  style={{
                    height: d.value > 0 ? `max(2px, ${(d.value / top) * 100}%)` : 0,
                  }}
                />
              </button>
            ))}
          </div>

          {/* Tooltip */}
          {point && (
            <div
              id={id}
              role="tooltip"
              className="pointer-events-none absolute z-10 min-w-36 border border-line bg-white px-3 py-2 shadow-soft"
              style={{
                left: `${x}%`,
                bottom: `calc(${Math.min((point.value / top) * 100, 60)}% + 0.5rem)`,
                transform: `translateX(${x < 18 ? '-10%' : x > 82 ? '-90%' : '-50%'})`,
              }}
            >
              <p className="text-[0.6875rem] text-muted">{point.full}</p>
              <p className="mt-0.5 text-base font-semibold text-ink tabular-nums">
                {formatValue(point.value)}
              </p>
              <p className="text-xs text-muted">{point.detail}</p>
            </div>
          )}
        </div>

        {/* X axis */}
        <div aria-hidden="true" className="mt-2 flex h-5 gap-[2px] text-[0.6875rem] text-muted">
          {data.map((d, i) => (
            <span
              key={d.full}
              className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap"
            >
              {i % labelEvery === 0 ? d.label : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
