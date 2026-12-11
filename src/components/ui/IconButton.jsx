import { cn } from '@/utils/cn';

/**
 * Square icon button. `label` is required: icon-only controls need an
 * accessible name. `count` shows a badge (cart / wishlist items).
 */
export function IconButton({
  as: Component = 'button',
  label,
  count,
  className,
  children,
  ...props
}) {
  return (
    <Component
      type={Component === 'button' ? 'button' : undefined}
      aria-label={count ? `${label} (${count})` : label}
      className={cn(
        'relative inline-flex size-10 items-center justify-center rounded-full',
        'transition-colors hover:bg-current/10',
        className,
      )}
      {...props}
    >
      {children}
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] leading-4.5 font-semibold text-white"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Component>
  );
}
