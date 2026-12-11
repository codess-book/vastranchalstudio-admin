import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

const sides = {
  left: 'inset-y-0 left-0 h-full w-[88vw] max-w-sm data-[state=closed]:animate-slide-out-left data-[state=open]:animate-slide-in-left',
  right:
    'inset-y-0 right-0 h-full w-[92vw] max-w-md data-[state=closed]:animate-slide-out-right data-[state=open]:animate-slide-in-right',
  bottom:
    'inset-x-0 bottom-0 max-h-[85vh] w-full data-[state=closed]:animate-slide-out-bottom data-[state=open]:animate-slide-in-bottom',
};

/**
 * Side panel: mobile menu (left), cart (right), filters (bottom on mobile).
 * Same accessibility as Modal. `footer` stays pinned at the bottom.
 */
export function Drawer({ open, onOpenChange, side = 'right', title, children, footer, className }) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className={cn('fixed z-50 flex flex-col bg-white shadow-lift', sides[side], className)}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
            <Dialog.Title className="font-serif text-xl font-medium text-ink">{title}</Dialog.Title>
            <Dialog.Description className="sr-only">{title}</Dialog.Description>
            <Dialog.Close
              aria-label={t('actions.close')}
              className="-mr-2 flex size-10 items-center justify-center rounded-full text-muted hover:bg-cream-dark hover:text-ink"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto">{children}</div>
          {footer && (
            <div className="shrink-0 border-t border-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
