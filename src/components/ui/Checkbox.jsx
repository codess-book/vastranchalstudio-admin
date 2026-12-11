import { useId } from 'react';
import { cn } from '@/utils/cn';

export function Checkbox({ label, id, className, ...props }) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <label
      htmlFor={inputId}
      className={cn('inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink', className)}
    >
      <input id={inputId} type="checkbox" className="size-4 accent-primary" {...props} />
      {label}
    </label>
  );
}
