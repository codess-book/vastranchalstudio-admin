import { ArrowRight, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card } from '@/components/ui/PageHeader';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { createPersistentStore } from '@/lib/createPersistentStore';
import { cn } from '@/utils/cn';

/**
 * First-run checklist (words: dashboard:setup.<id>). Ticks are manual for now; once the API exists each
 * step is marked done from real data (e.g. "has at least one product").
 */
const SETUP_STEPS = [
  {
    id: 'details',
    to: '/settings?tab=legal',
    permission: P.SETTINGS,
  },
  {
    id: 'categories',
    to: '/categories',
    permission: P.CATEGORIES,
  },
  {
    id: 'products',
    to: '/products',
    permission: P.PRODUCTS,
  },
  {
    id: 'banners',
    to: '/banners',
    permission: P.CONTENT,
  },
  {
    id: 'reels',
    to: '/reels',
    permission: P.CONTENT,
  },
  {
    id: 'pages',
    to: '/pages',
    permission: P.CONTENT,
  },
  {
    id: 'team',
    to: '/team',
    permission: P.TEAM,
  },
];

const doneStore = createPersistentStore('vsa:setup-done', []);

/** Hidden once every step is ticked; returns null for roles with no steps. */
export function SetupChecklist({ user, className }) {
  const { t } = useTranslation('dashboard');
  const done = doneStore.useValue();
  const steps = SETUP_STEPS.filter((step) => can(user, step.permission));
  const finished = steps.filter((step) => done.includes(step.id)).length;
  if (steps.length === 0 || finished === steps.length) return null;

  const toggle = (id) =>
    doneStore.set((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <Card
      title={t('setup.title')}
      description={t('setup.progress', { done: finished, total: steps.length })}
      bodyClassName="p-0"
      className={className}
      action={
        <span className="mt-1 h-1.5 w-28 shrink-0 overflow-hidden rounded-full bg-cream-dark">
          <span
            className="block h-full bg-gold transition-[width]"
            style={{ width: `${(finished / steps.length) * 100}%` }}
          />
        </span>
      }
    >
      <ol className="divide-y divide-line">
        {steps.map((step) => {
          const isDone = done.includes(step.id);
          const title = t(`setup.${step.id}.title`);
          return (
            <li key={step.id} className="flex items-start gap-4 px-5 py-4">
              <button
                type="button"
                onClick={() => toggle(step.id)}
                aria-pressed={isDone}
                aria-label={t(isDone ? 'setup.markNotDone' : 'setup.markDone', { step: title })}
                className={cn(
                  'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border transition-colors',
                  isDone ? 'border-success bg-success text-white' : 'border-line hover:border-gold',
                )}
              >
                {isDone && <Check className="size-3.5" strokeWidth={3} />}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    'text-sm font-medium',
                    isDone ? 'text-muted line-through' : 'text-ink',
                  )}
                >
                  {title}
                </p>
                <p className="mt-0.5 text-xs text-muted">{t(`setup.${step.id}.why`)}</p>
              </div>
              {!isDone && (
                <Link
                  to={step.to}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-gold-dark uppercase hover:underline"
                >
                  {t('setup.start')} <ArrowRight className="size-3.5" />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
