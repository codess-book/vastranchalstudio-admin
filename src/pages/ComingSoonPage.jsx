import { ArrowRight, Hammer } from 'lucide-react';
import { Link, useMatches } from 'react-router';
import { PageHeader } from '@/components/ui/PageHeader';
import { NAV_ITEMS } from '@/config/navigation';
import { GUIDE_GROUPS } from '@/content/guides';

/** Placeholder for sections still being built: says what the page is for. */
export default function ComingSoonPage() {
  const handle = useMatches().findLast((match) => match.handle)?.handle ?? {};
  const item = NAV_ITEMS.find((i) => i.to === handle.nav);
  const guides = GUIDE_GROUPS.flatMap((g) => g.guides).filter((g) => g.to === handle.nav);

  return (
    <>
      <PageHeader title={item?.label ?? 'Coming soon'} description={item?.hint} />
      <div className="flex flex-col items-center border border-dashed border-line bg-white px-6 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-cream-dark text-gold-dark">
          <Hammer className="size-6" />
        </span>
        <h2 className="mt-5 font-serif text-2xl text-ink">This screen is being built</h2>
        <p className="mt-2 max-w-md text-sm text-muted">
          It’s next on the list. Everything else you see in the menu works the same way once it’s
          ready.
        </p>
        {guides.length > 0 && (
          <div className="mt-8 w-full max-w-md text-left">
            <p className="mb-2 text-[0.6875rem] font-medium tracking-[0.2em] text-muted uppercase">
              What you’ll do here
            </p>
            {guides.map((guide) => (
              <Link
                key={guide.id}
                to={`/help#${guide.id}`}
                className="flex items-center justify-between gap-3 border-t border-line py-3 text-sm text-ink hover:text-gold-dark"
              >
                {guide.title} <ArrowRight className="size-4 shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
