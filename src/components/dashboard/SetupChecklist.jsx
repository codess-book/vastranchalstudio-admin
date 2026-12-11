import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router';
import { Card } from '@/components/ui/PageHeader';
import { can, PERMISSIONS as P } from '@/config/permissions';
import { createPersistentStore } from '@/lib/createPersistentStore';
import { cn } from '@/utils/cn';

/**
 * First-run checklist. Ticks are manual for now; once the API exists each
 * step is marked done from real data (e.g. "has at least one product").
 */
const SETUP_STEPS = [
  {
    id: 'details',
    title: 'Add your store details',
    why: 'Business name, address and GSTIN print on every invoice.',
    to: '/settings?tab=legal',
    permission: P.SETTINGS,
  },
  {
    id: 'categories',
    title: 'Set up categories and their cover photos',
    why: 'They build the menu and the “Shop by category” arches on the home page.',
    to: '/categories',
    permission: P.CATEGORIES,
  },
  {
    id: 'products',
    title: 'Add your first products',
    why: 'Photos, sizes, stock and prices. New ones show in “New arrivals” by themselves.',
    to: '/products',
    permission: P.PRODUCTS,
  },
  {
    id: 'banners',
    title: 'Upload the home page slideshow',
    why: 'The first thing every visitor sees. 3 to 5 of your best photos.',
    to: '/banners',
    permission: P.CONTENT,
  },
  {
    id: 'reels',
    title: 'Add your Instagram reels',
    why: 'Videos for “Watch & shop”, each linked to the products in it.',
    to: '/reels',
    permission: P.CONTENT,
  },
  {
    id: 'pages',
    title: 'Check About us and the policy pages',
    why: 'Payment providers ask for clear return and refund policies.',
    to: '/pages',
    permission: P.CONTENT,
  },
  {
    id: 'team',
    title: 'Invite your team',
    why: 'Give packing staff their own sign-in instead of sharing yours.',
    to: '/team',
    permission: P.TEAM,
  },
];

const doneStore = createPersistentStore('vsa:setup-done', []);

/** Hidden once every step is ticked; returns null for roles with no steps. */
export function SetupChecklist({ user, className }) {
  const done = doneStore.useValue();
  const steps = SETUP_STEPS.filter((step) => can(user, step.permission));
  const finished = steps.filter((step) => done.includes(step.id)).length;
  if (steps.length === 0 || finished === steps.length) return null;

  const toggle = (id) =>
    doneStore.set((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <Card
      title="Set up your store"
      description={`${finished} of ${steps.length} done. Tick a step once it’s finished.`}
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
          return (
            <li key={step.id} className="flex items-start gap-4 px-5 py-4">
              <button
                type="button"
                onClick={() => toggle(step.id)}
                aria-pressed={isDone}
                aria-label={isDone ? `Mark “${step.title}” not done` : `Mark “${step.title}” done`}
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
                  {step.title}
                </p>
                <p className="mt-0.5 text-xs text-muted">{step.why}</p>
              </div>
              {!isDone && (
                <Link
                  to={step.to}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-gold-dark uppercase hover:underline"
                >
                  Start <ArrowRight className="size-3.5" />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
