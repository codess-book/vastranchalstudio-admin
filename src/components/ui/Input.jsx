import { useId } from 'react';
import { cn } from '@/utils/cn';

/**
 * Text input with label, hint and error. Works with react-hook-form:
 * spread `register('email')` onto it (React 19 passes `ref` as a prop).
 *
 * variant "box" (default) is the bordered field used across the admin;
 * "line" is a borderless underline field for the dark sign-in screens.
 */
export function Input({
  label,
  hint,
  error,
  leftIcon,
  rightSlot,
  id,
  className,
  inputClassName,
  labelClassName,
  variant = 'box',
  ...props
}) {
  const line = variant === 'line';
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn(
            line
              ? 'text-[0.6875rem] font-medium tracking-[0.22em] text-cream/60 uppercase'
              : 'text-xs font-medium tracking-wide text-ink',
            labelClassName,
          )}
        >
          {label}
        </label>
      )}
      <div className={cn('group/field relative flex items-center', line && 'mt-1')}>
        {leftIcon && (
          <span
            className={cn(
              'pointer-events-none absolute [&>svg]:size-4.5',
              line
                ? 'left-0 text-cream/45 transition-colors group-focus-within/field:text-champagne'
                : 'left-3.5 text-muted',
            )}
          >
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            line
              ? [
                  'h-12 w-full rounded-none border-0 border-b bg-transparent px-0 text-base text-cream placeholder:text-cream/30',
                  'transition-colors outline-none focus-visible:outline-none',
                  error
                    ? 'border-danger'
                    : 'border-cream/25 hover:border-cream/45 focus:border-champagne',
                  leftIcon && 'pl-8',
                  rightSlot && 'pr-11',
                  // Keep browser autofill on the dark background.
                  '[&:-webkit-autofill]:[-webkit-text-fill-color:var(--color-cream)] [&:-webkit-autofill]:[transition:background-color_9999s]',
                ]
              : [
                  'h-12 w-full border bg-white px-4 text-[0.9375rem] text-ink placeholder:text-muted/70',
                  'transition-colors outline-none focus:border-primary',
                  error ? 'border-danger' : 'border-line hover:border-muted/50',
                  leftIcon && 'pl-10',
                  rightSlot && 'pr-12',
                  'disabled:cursor-not-allowed disabled:bg-cream-dark',
                ],
            inputClassName,
          )}
          {...props}
        />
        {rightSlot && (
          <span
            className={cn(
              'absolute',
              line ? 'right-0 [&_button]:text-cream/55 [&_button:hover]:text-cream' : 'right-2',
            )}
          >
            {rightSlot}
          </span>
        )}
        {/* Underline that grows from the left on focus. */}
        {line && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-champagne transition-transform duration-500 ease-out group-focus-within/field:scale-x-100"
          />
        )}
      </div>
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${inputId}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
