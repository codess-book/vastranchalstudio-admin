import { ArrowRight, ChevronDown, Camera, Map, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { PHOTO_TIPS } from '@/config/websiteMap';
import { GUIDE_GROUPS } from '@/content/guides';

/** Links like /help#reel open that guide and scroll to it. */
function Guide({ guide, initiallyOpen }) {
  return (
    <details
      id={guide.id}
      open={initiallyOpen || undefined}
      className="group scroll-mt-24 border border-line bg-white open:shadow-soft"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{guide.title}</span>
        <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-line px-5 py-5">
        <ol className="space-y-3">
          {guide.steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm leading-relaxed text-ink">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cream-dark text-xs font-semibold">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <Link
          to={guide.to}
          className="mt-5 inline-flex items-center gap-2 text-xs font-medium tracking-[0.15em] text-gold-dark uppercase hover:underline"
        >
          Take me there <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </details>
  );
}

export default function HelpPage() {
  const [query, setQuery] = useState('');
  const { hash } = useLocation();
  const target = hash.slice(1);

  useEffect(() => {
    if (target) document.getElementById(target)?.scrollIntoView({ block: 'start' });
  }, [target]);
  const term = query.trim().toLowerCase();
  const groups = GUIDE_GROUPS.map((group) => ({
    ...group,
    guides: group.guides.filter(
      (guide) =>
        !term ||
        guide.title.toLowerCase().includes(term) ||
        guide.steps.some((step) => step.toLowerCase().includes(term)),
    ),
  })).filter((group) => group.guides.length > 0);

  return (
    <>
      <PageHeader
        title="Help & guide"
        description="How to do the common jobs, step by step. Tap a question to open it."
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <label className="relative mb-8 block">
            <span className="sr-only">Search the guide</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search, e.g. “photo”, “refund”, “stock”"
              className="h-12 w-full border border-line bg-white pr-4 pl-11 text-[0.9375rem] outline-none focus:border-primary"
            />
          </label>

          {groups.length === 0 && (
            <p className="border border-line bg-white p-6 text-sm text-muted">
              Nothing matches “{query}”. Try a simpler word, like “photo” or “order”.
            </p>
          )}

          <div className="space-y-10">
            {groups.map((group) => (
              <section key={group.title}>
                <h2 className="mb-4 font-serif text-2xl text-ink">{group.title}</h2>
                <div className="space-y-2">
                  {group.guides.map((guide) => (
                    <Guide key={guide.id} guide={guide} initiallyOpen={guide.id === target} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <Map className="size-5 text-gold-dark" />
            <h2 className="mt-3 text-sm font-medium text-ink">Where does this photo come from?</h2>
            <p className="mt-1 text-sm text-muted">
              See your home page part by part, and where to change each photo, video and text.
            </p>
            <Link
              to="/website"
              className="mt-4 inline-flex items-center gap-2 text-xs font-medium tracking-[0.15em] text-gold-dark uppercase hover:underline"
            >
              Open the website map <ArrowRight className="size-3.5" />
            </Link>
          </Card>
          <Card>
            <Camera className="size-5 text-gold-dark" />
            <h2 className="mt-3 text-sm font-medium text-ink">Photo tips</h2>
            <ul className="mt-3 space-y-2.5">
              {PHOTO_TIPS.map((tip) => (
                <li key={tip} className="flex gap-2 text-sm leading-relaxed text-muted">
                  <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-gold" />
                  {tip}
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}
