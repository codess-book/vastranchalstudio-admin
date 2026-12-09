import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Joins class names and resolves Tailwind conflicts, so a caller's
 * className can override a component default: cn('px-4', 'px-6') -> 'px-6'.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
