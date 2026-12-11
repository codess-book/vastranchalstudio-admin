import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

const when = (ms) =>
  formatDate(ms, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/**
 * Steps with a dot each: done (gold tick), current (ring) and still to come
 * (grey). steps: [{ key, label, at?, by?, tone? }]
 */
export function Timeline({ steps }) {
  return (
    <ol className="relative">
      {steps.map((step, i) => {
        const done = Boolean(step.at);
        const last = i === steps.length - 1;
        return (
          <li key={step.key} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!last && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-6 left-[0.6875rem] h-[calc(100%-1.25rem)] w-px',
                  done && steps[i + 1]?.at ? 'bg-gold' : 'bg-line',
                )}
              />
            )}
            <span
              className={cn(
                'relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border',
                step.tone === 'danger'
                  ? 'border-danger bg-danger text-white'
                  : done
                    ? 'border-gold bg-gold text-white'
                    : 'border-line bg-white',
              )}
            >
              {done && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <div className="min-w-0">
              <p className={cn('text-sm', done ? 'font-medium text-ink' : 'text-muted')}>
                {step.label}
              </p>
              {done && (
                <p className="text-xs text-muted">
                  {when(step.at)}
                  {step.by && ` · ${step.by}`}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
