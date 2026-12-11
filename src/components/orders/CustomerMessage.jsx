import { MessageSquareText } from 'lucide-react';
import { cn } from '@/utils/cn';

/** "Customer gets: …" so the team knows what a button sends out. */
export function CustomerMessage({ text, className }) {
  if (!text) return null;
  return (
    <p
      className={cn(
        'flex gap-2 bg-cream/70 px-3 py-2.5 text-xs leading-relaxed text-muted',
        className,
      )}
    >
      <MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-gold-dark" />
      <span>
        <span className="font-medium text-ink">Customer gets an SMS and WhatsApp:</span> “{text}”
      </span>
    </p>
  );
}
