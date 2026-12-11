import { cn } from '@/utils/cn';
import { Spinner } from './Spinner';

const variants = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: 'border border-primary text-primary hover:bg-primary hover:text-white',
  outline: 'border border-line bg-white text-ink hover:border-ink',
  ghost: 'text-ink hover:bg-cream-dark',
  gold: 'bg-gold text-white hover:bg-gold-dark',
  link: 'h-auto px-0 normal-case tracking-normal text-primary underline-offset-4 hover:underline',
};

const sizes = {
  sm: 'h-9 px-4 text-xs',
  md: 'h-11 px-6 text-[0.8125rem]',
  lg: 'h-13 px-8 text-sm',
};

/**
 * Pass `as={Link}` (with `to`) to render a router link styled as a button.
 */
export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  ...props
}) {
  const isButton = Component === 'button';

  return (
    <Component
      type={isButton ? (props.type ?? 'button') : undefined}
      disabled={isButton ? disabled || loading : undefined}
      aria-disabled={!isButton && disabled ? true : undefined}
      aria-busy={loading || undefined}
      className={cn(
        'relative inline-flex items-center justify-center gap-2 font-medium tracking-[0.12em] uppercase',
        'transition-colors duration-200 select-none',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading && <Spinner className="absolute size-4" />}
      <span className={cn('inline-flex items-center gap-2', loading && 'invisible')}>
        {children}
      </span>
    </Component>
  );
}
