import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

/**
 * Accessible centred dialog: focus is trapped inside, Esc and the overlay
 * close it, and page scroll is locked while open.
 */
export function Modal({ open, onOpenChange, title, description, children, className }) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className={cn(
            'fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto',
            'bg-white p-6 shadow-lift sm:p-8',
            'data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
            className,
          )}
        >
          <Dialog.Title className="pr-8 font-serif text-2xl font-medium text-ink">
            {title}
          </Dialog.Title>
          {description ? (
            <Dialog.Description className="mt-1.5 text-sm text-muted">
              {description}
            </Dialog.Description>
          ) : (
            <Dialog.Description className="sr-only">{title}</Dialog.Description>
          )}
          <div className="mt-6">{children}</div>
          <Dialog.Close
            aria-label={t('actions.close')}
            className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full text-muted hover:bg-cream-dark hover:text-ink"
          >
            <X className="size-5" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
