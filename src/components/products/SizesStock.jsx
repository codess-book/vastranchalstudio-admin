import { BellRing, Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { LOW_STOCK, SIZE_SETS } from '@/config/catalog';
import { cn } from '@/utils/cn';

function stockNote(stock) {
  if (Number.isNaN(stock) || stock === undefined) return null;
  if (stock === 0) return { text: 'Sold out', className: 'text-danger' };
  if (stock <= LOW_STOCK) return { text: 'Running low', className: 'text-warning' };
  return { text: 'In stock', className: 'text-success' };
}

/**
 * One row per size with how many pieces are in the shop. 0 shows the size as
 * sold out on the website, with a "Notify me" button for shoppers.
 * waiting: [{ size, waiting }] shoppers who asked for a sold-out size.
 */
export function SizesStock({ waiting = [] }) {
  const { control, register, setValue, formState } = useFormContext();
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'sizes' });
  const sizes = useWatch({ control, name: 'sizes' });
  const [newSize, setNewSize] = useState('');
  const errors = formState.errors.sizes;
  const total = sizes.reduce((sum, s) => sum + (Number.isFinite(s.stock) ? s.stock : 0), 0);

  const applySet = (id) => {
    if (!id) return;
    const keep = new Map(sizes.map((s) => [s.size, s.stock]));
    replace(SIZE_SETS[id].sizes.map((size) => ({ size, stock: keep.get(size) ?? 0 })));
  };

  const addSize = () => {
    const size = newSize.trim();
    if (!size) return;
    append({ size, stock: 0 });
    setNewSize('');
  };

  const step = (i, by) => {
    const current = Number.isFinite(sizes[i]?.stock) ? sizes[i].stock : 0;
    setValue(`sizes.${i}.stock`, Math.max(0, current + by), {
      shouldDirty: true,
      shouldValidate: formState.isSubmitted,
    });
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label className="flex flex-col gap-1.5 text-xs font-medium tracking-wide text-ink sm:w-64">
          Size list
          <select
            value=""
            onChange={(e) => applySet(e.target.value)}
            className="h-11 border border-line bg-white px-3 text-sm font-normal text-ink outline-none hover:border-muted/50 focus:border-primary"
          >
            <option value="">Fill in a ready-made list…</option>
            {Object.entries(SIZE_SETS).map(([id, set]) => (
              <option key={id} value={id}>
                {set.label}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-muted">
          Total: <span className="font-medium text-ink tabular-nums">{total}</span>{' '}
          {total === 1 ? 'piece' : 'pieces'}
        </p>
      </div>

      {fields.length === 0 ? (
        <p
          className={cn(
            'mt-4 border border-dashed px-4 py-6 text-center text-sm',
            errors?.root || errors?.message
              ? 'border-danger/60 text-danger'
              : 'border-line text-muted',
          )}
        >
          {errors?.message ??
            errors?.root?.message ??
            'Pick a ready-made size list above, or add sizes one by one below.'}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border border-line">
          {fields.map((field, i) => {
            const note = stockNote(sizes[i]?.stock);
            const wanted = waiting.find((w) => w.size === sizes[i]?.size);
            const rowErrors = errors?.[i];
            return (
              <li key={field.id} className="px-3 py-3 sm:px-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  <input
                    {...register(`sizes.${i}.size`)}
                    aria-label={`Size ${i + 1} name`}
                    className={cn(
                      'h-10 w-14 shrink-0 border bg-white px-2 text-sm font-medium text-ink outline-none focus:border-primary sm:w-24 sm:px-3',
                      rowErrors?.size ? 'border-danger' : 'border-line',
                    )}
                  />
                  <div className="flex shrink-0 items-center border border-line">
                    <button
                      type="button"
                      onClick={() => step(i, -1)}
                      aria-label={`One less of ${sizes[i]?.size}`}
                      className="grid h-10 w-9 place-items-center text-muted hover:bg-cream hover:text-ink sm:w-10"
                    >
                      <Minus className="size-4" />
                    </button>
                    <input
                      {...register(`sizes.${i}.stock`, { valueAsNumber: true })}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      aria-label={`Pieces in stock, size ${sizes[i]?.size}`}
                      className={cn(
                        'h-10 w-12 border-x bg-white sm:w-16 text-center text-sm text-ink tabular-nums outline-none [appearance:textfield] focus:bg-cream/50 [&::-webkit-inner-spin-button]:appearance-none',
                        rowErrors?.stock ? 'border-danger' : 'border-line',
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => step(i, 1)}
                      aria-label={`One more of ${sizes[i]?.size}`}
                      className="grid h-10 w-9 place-items-center text-muted hover:bg-cream hover:text-ink sm:w-10"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                  <span
                    className={cn(
                      'min-w-0 flex-1 text-xs leading-tight font-medium',
                      note?.className,
                    )}
                  >
                    {note?.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label={`Remove size ${sizes[i]?.size}`}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {wanted && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-info">
                    <BellRing className="size-3.5" />
                    {wanted.waiting} {wanted.waiting === 1 ? 'shopper is' : 'shoppers are'} waiting
                    for this size. Add stock and they can be told it’s back.
                  </p>
                )}
                {(rowErrors?.size || rowErrors?.stock) && (
                  <p role="alert" className="mt-1.5 text-xs text-danger">
                    {rowErrors.size?.message ?? rowErrors.stock?.message}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 flex gap-2">
        <input
          value={newSize}
          onChange={(e) => setNewSize(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addSize();
            }
          }}
          placeholder="Another size, e.g. 3XL"
          aria-label="New size name"
          className="h-10 min-w-0 flex-1 border border-line bg-white px-3 sm:w-48 sm:flex-none text-sm text-ink outline-none placeholder:text-muted/70 focus:border-primary"
        />
        <button
          type="button"
          onClick={addSize}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 border border-line bg-white px-3 text-sm whitespace-nowrap text-ink hover:border-ink"
        >
          <Plus className="size-4" /> Add size
        </button>
      </div>
    </div>
  );
}
