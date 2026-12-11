import { Plus, Trash2 } from 'lucide-react';
import { useId } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { fieldError } from '@/i18n';
import { SPEC_SUGGESTIONS } from '@/config/catalog';
import { cn } from '@/utils/cn';

/** "Fabric: Silk"-style rows shown under Product details on the website. */
export function SpecsEditor() {
  const { t } = useTranslation('products');
  const listId = useId();
  const { control, register, formState } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: 'specs' });
  const [category, specs] = useWatch({ control, name: ['category', 'specs'] });
  const suggestions = SPEC_SUGGESTIONS[category] ?? SPEC_SUGGESTIONS.default;
  const used = new Set(specs.map((s) => s.label.trim().toLowerCase()));
  const missing = suggestions.filter((label) => !used.has(label.toLowerCase()));
  const errors = formState.errors.specs;

  return (
    <div>
      {fields.length > 0 && (
        <ul className="space-y-2.5">
          {fields.map((field, i) => (
            <li key={field.id}>
              <div className="flex items-start gap-2">
                <input
                  {...register(`specs.${i}.label`)}
                  list={listId}
                  placeholder={t('specs.labelPlaceholder')}
                  aria-label={t('specs.labelLabel', { n: i + 1 })}
                  className={cn(
                    'h-11 w-2/5 border bg-white px-3 text-sm font-medium text-ink outline-none focus:border-primary',
                    errors?.[i]?.label ? 'border-danger' : 'border-line',
                  )}
                />
                <input
                  {...register(`specs.${i}.value`)}
                  placeholder={t('specs.valuePlaceholder')}
                  aria-label={t('specs.valueLabel', { n: i + 1 })}
                  className={cn(
                    'h-11 min-w-0 flex-1 border bg-white px-3 text-sm text-ink outline-none focus:border-primary',
                    errors?.[i]?.value ? 'border-danger' : 'border-line',
                  )}
                />
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label={t('specs.remove', { n: i + 1 })}
                  className="grid size-11 shrink-0 place-items-center text-muted hover:text-danger"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              {(errors?.[i]?.label || errors?.[i]?.value) && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {fieldError(errors[i].label) ?? fieldError(errors[i].value)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <datalist id={listId}>
        {suggestions.map((label) => (
          <option key={label} value={label} />
        ))}
      </datalist>

      <div className={cn('flex flex-wrap items-center gap-2', fields.length > 0 && 'mt-4')}>
        {missing.length > 0 && <span className="text-xs text-muted">{t('specs.quickAdd')}</span>}
        {missing.map((label) => (
          <button
            key={label}
            type="button"
            onClick={() =>
              append({ label, value: '' }, { focusName: `specs.${fields.length}.value` })
            }
            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs text-ink hover:border-gold hover:text-gold-dark"
          >
            <Plus className="size-3" /> {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => append({ label: '', value: '' })}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-line px-3 py-1.5 text-xs text-muted hover:border-ink hover:text-ink"
        >
          <Plus className="size-3" /> {t('specs.other')}
        </button>
      </div>
    </div>
  );
}
