import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { cn } from '@/utils/cn';

/** Native select (best on phones) styled like Input. Works with register(). */
export function Select({ label, hint, error, id, className, selectClassName, children, ...props }) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const describedBy = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={selectId} className="text-xs font-medium tracking-wide text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-12 w-full appearance-none border bg-white pr-10 pl-4 text-[0.9375rem] text-ink',
            'transition-colors outline-none focus:border-primary',
            error ? 'border-danger' : 'border-line hover:border-muted/50',
            selectClassName,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" />
      </div>
      {error ? (
        <p id={`${selectId}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${selectId}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
