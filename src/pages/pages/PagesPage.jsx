import { ArrowRight, FileText, HelpCircle, Info, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { POLICY_PAGES, usePages } from '@/features/pages/pagesApi';

const updatedOn = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

function Row({ to, icon: Icon, title, what, meta, address }) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-cream/60"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-cream text-gold-dark">
          <Icon className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-ink group-hover:text-gold-dark">{title}</span>
          <span className="block text-xs text-muted">{what}</span>
          {(meta || address) && (
            <span className="mt-0.5 block text-xs text-muted/80">
              {[address, meta].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
        <ArrowRight className="size-4 shrink-0 text-muted group-hover:text-ink" />
      </Link>
    </li>
  );
}

export default function PagesPage() {
  const { data, isPending } = usePages();
  return (
    <>
      <PageHeader
        title="Pages"
        description="About us, FAQs and your policies. Numbers like the return days fill themselves in from Settings, so the pages always match how your store works."
      />
      {isPending ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="About and help" bodyClassName="p-0">
            <ul className="divide-y divide-line">
              <Row
                to="/pages/about"
                icon={Info}
                title="About us"
                what="Your story, a photo and what you stand for."
                address="/pages/about"
              />
              <Row
                to="/pages/faq"
                icon={HelpCircle}
                title="FAQs"
                what={`${data.faq.reduce((n, t) => n + t.items.length, 0)} questions in ${data.faq.length} topics.`}
                address="/pages/faq"
              />
              <Row
                to="/settings"
                icon={Phone}
                title="Contact us"
                what="Fills itself from Settings: phone, WhatsApp, email, hours and the grievance officer."
                address="/pages/contact"
              />
            </ul>
          </Card>
          <Card
            title="Policies"
            description="Linked in the website footer. Payment providers read these before approving your store."
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-line">
              {POLICY_PAGES.map((p) => (
                <Row
                  key={p.slug}
                  to={`/pages/policies/${p.slug}`}
                  icon={FileText}
                  title={p.label}
                  what={p.what}
                  address={`/pages/${p.slug}`}
                  meta={`Updated ${updatedOn(data.policies[p.slug].updated)}`}
                />
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
