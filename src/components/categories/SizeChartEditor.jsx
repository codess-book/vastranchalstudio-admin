import { Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';

const cellInput =
  'h-9 w-full min-w-0 border border-line bg-white px-2 text-sm text-ink tabular-nums outline-none focus:border-ink';

// Shoppers read the chart, so a new one starts with English names.
const blankTable = (sizes) => ({
  title: 'Size chart',
  columns: ['Bust', 'Waist', 'Hip', 'Length'],
  rows: sizes.map((size) => [size, '', '', '', '']),
});

/**
 * The size chart shoppers open from a product page, in inches (the website
 * also shows cm). value: { note, tables: [{ title, columns, rows }] }, where a
 * row is [size, ...one number per column].
 */
export function SizeChartEditor({ value, onChange, defaultSizes }) {
  const { t: tr } = useTranslation('categories');
  const tables = value.tables ?? [];
  const setTables = (next) => onChange({ ...value, tables: next });
  const setTable = (i, change) =>
    setTables(tables.map((t, index) => (index === i ? { ...t, ...change(t) } : t)));

  return (
    <div className="space-y-6">
      <Textarea
        label={tr('chart.note')}
        value={value.note ?? ''}
        onChange={(e) => onChange({ ...value, note: e.target.value })}
        rows={2}
        placeholder={tr('chart.notePlaceholder')}
        hint={tr('common:form.inEnglish')}
      />

      {tables.map((t, i) => (
        <fieldset key={i} className="min-w-0 border border-line p-4">
          <legend className="sr-only">{tr('chart.table', { n: i + 1 })}</legend>
          <div className="mb-3 flex items-center gap-3">
            <input
              aria-label={tr('chart.tableName')}
              value={t.title}
              onChange={(e) => setTable(i, () => ({ title: e.target.value }))}
              className="h-9 min-w-0 flex-1 border-b border-line bg-transparent text-sm font-medium text-ink outline-none focus:border-ink"
            />
            <button
              type="button"
              onClick={() => setTables(tables.filter((_, index) => index !== i))}
              className="inline-flex items-center gap-1 text-xs text-danger hover:underline"
            >
              <Trash2 className="size-3.5" /> {tr('chart.removeTable')}
            </button>
          </div>

          <div className="relative overflow-x-auto">
            <table className="w-max min-w-full border-separate border-spacing-1 text-left">
              <thead>
                <tr>
                  <th className="w-16 min-w-16 text-xs font-medium text-muted">
                    {tr('chart.size')}
                  </th>
                  {t.columns.map((col, c) => (
                    <th key={c} className="w-24 min-w-24">
                      <span className="flex items-center gap-1">
                        <input
                          aria-label={tr('chart.measurementName', { n: c + 1 })}
                          title={col}
                          value={col}
                          onChange={(e) =>
                            setTable(i, (table) => ({
                              columns: table.columns.map((x, k) => (k === c ? e.target.value : x)),
                            }))
                          }
                          className={`${cellInput} font-medium`}
                        />
                        <button
                          type="button"
                          aria-label={tr('chart.removeMeasurement', { name: col })}
                          onClick={() =>
                            setTable(i, (table) => ({
                              columns: table.columns.filter((_, k) => k !== c),
                              rows: table.rows.map((row) => row.filter((_, k) => k !== c + 1)),
                            }))
                          }
                          className="text-muted hover:text-danger"
                        >
                          <X className="size-3.5" />
                        </button>
                      </span>
                    </th>
                  ))}
                  <th className="w-8">
                    <span className="sr-only">{tr('common:actions.remove')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c}>
                        <input
                          aria-label={
                            c === 0
                              ? tr('chart.sizeN', { n: r + 1 })
                              : `${row[0]} ${t.columns[c - 1]}`
                          }
                          value={cell}
                          inputMode={c === 0 ? 'text' : 'decimal'}
                          onChange={(e) => {
                            const raw = e.target.value;
                            // Kept as typed ("14." while typing 14.5); saving turns it into a number.
                            const next = raw;
                            setTable(i, (table) => ({
                              rows: table.rows.map((x, k) =>
                                k === r ? x.map((v, j) => (j === c ? next : v)) : x,
                              ),
                            }));
                          }}
                          className={c === 0 ? `${cellInput} font-medium` : cellInput}
                        />
                      </td>
                    ))}
                    <td>
                      <button
                        type="button"
                        aria-label={tr('chart.removeSize', { size: row[0] })}
                        onClick={() =>
                          setTable(i, (table) => ({ rows: table.rows.filter((_, k) => k !== r) }))
                        }
                        className="text-muted hover:text-danger"
                      >
                        <X className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <button
              type="button"
              onClick={() =>
                setTable(i, (table) => ({
                  rows: [...table.rows, ['', ...table.columns.map(() => '')]],
                }))
              }
              className="inline-flex items-center gap-1 text-gold-dark hover:underline"
            >
              <Plus className="size-4" /> {tr('chart.addSize')}
            </button>
            <button
              type="button"
              onClick={() =>
                setTable(i, (table) => ({
                  columns: [...table.columns, 'New'],
                  rows: table.rows.map((row) => [...row, '']),
                }))
              }
              className="inline-flex items-center gap-1 text-gold-dark hover:underline"
            >
              <Plus className="size-4" /> {tr('chart.addMeasurement')}
            </button>
          </div>
        </fieldset>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setTables([...tables, blankTable(defaultSizes)])}
        >
          <Plus className="size-4" /> {tables.length ? tr('chart.addTable') : tr('chart.addChart')}
        </Button>
        <p className="text-xs text-muted">{tr('chart.help')}</p>
      </div>
    </div>
  );
}
