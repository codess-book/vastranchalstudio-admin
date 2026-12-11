import { cn } from '@/utils/cn';

/** Friendly message for empty cart, wishlist, search with no results... */
export function EmptyState({ icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-16 text-center', className)}>
      {icon && (
        <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-cream-dark text-gold-dark [&>svg]:size-7">
          {icon}
        </div>
      )}
      <h3 className="text-2xl text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
