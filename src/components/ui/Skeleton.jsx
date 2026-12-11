import { cn } from '@/utils/cn';

export function Skeleton({ className }) {
  return <div aria-hidden="true" className={cn('animate-pulse bg-cream-dark', className)} />;
}
