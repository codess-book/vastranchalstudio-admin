import { cn } from '@/utils/cn';

/** Working / Starts later / Ended / Used up / Turned off. */
export function CouponStatePill({ state }) {
  return (
    <span
      className={cn(
        'inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        state.live
          ? 'bg-success/10 text-success'
          : state.id === 'scheduled'
            ? 'bg-info/10 text-info'
            : 'bg-cream-dark text-ink',
      )}
    >
      {state.label}
    </span>
  );
}
