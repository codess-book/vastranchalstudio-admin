import { useId } from 'react';
import { cn } from '@/utils/cn';

/**
 * Multi-line text with label, hint, error and a character count when it has
 * maxLength (counted from value; pass count when the field is uncontrolled).
 */
export function Textarea({ label, hint, error, count, maxLength, id, className, ...props }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium tracking-wide text-ink">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-32 w-full resize-y border bg-white px-4 py-3 text-[0.9375rem] leading-relaxed text-ink placeholder:text-muted/70',
          'transition-colors outline-none focus:border-primary',
          error ? 'border-danger' : 'border-line hover:border-muted/50',
        )}
        {...props}
      />
      <div className="flex justify-between gap-3 text-xs">
        {error ? (
          <p id={`${inputId}-error`} role="alert" className="text-danger">
            {error}
          </p>
        ) : (
          <p id={`${inputId}-hint`} className="text-muted">
            {hint}
          </p>
        )}
        {maxLength && (
          <span className="shrink-0 text-muted tabular-nums">
            {count ?? (typeof props.value === 'string' ? props.value.length : 0)} / {maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
