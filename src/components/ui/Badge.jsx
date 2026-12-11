import { cn } from '@/utils/cn';

const variants = {
  primary: 'bg-primary text-white',
  gold: 'bg-gold text-white',
  neutral: 'bg-white text-ink ring-1 ring-line',
  soft: 'bg-gold-light/60 text-gold-dark',
  success: 'bg-success/10 text-success',
  danger: 'bg-danger text-white',
};

export function Badge({ variant = 'primary', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-1 text-[0.6875rem] leading-none font-semibold tracking-[0.12em] uppercase',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
