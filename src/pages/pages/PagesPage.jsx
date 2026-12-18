import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('sitePages');
  const { data, isPending } = usePages();
  return (
    <>
      <PageHeader title={t('sitePages:pages')} description={t('sitePages:aboutUsFaqsAndYour')} />
      {isPending ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title={t('sitePages:aboutAndHelp')} bodyClassName="p-0">
            <ul className="divide-y divide-line">
              <Row
                to="/pages/about"
                icon={Info}
                title={t('sitePages:aboutUs')}
                what={t('sitePages:yourStoryAPhotoAnd')}
                address="/pages/about"
              />
              <Row
                to="/pages/faq"
                icon={HelpCircle}
                title={t('sitePages:faqs')}
                what={t('sitePages:faqCount', {
                  questions: data.faq.reduce((n, topic) => n + topic.items.length, 0),
                  count: data.faq.length,
                })}
                address="/pages/faq"
              />
              <Row
                to="/settings"
                icon={Phone}
                title={t('sitePages:contactUs')}
                what={t('sitePages:fillsItselfFromSettingsPhone')}
                address="/pages/contact"
              />
            </ul>
          </Card>
          <Card
            title={t('sitePages:policies')}
            description={t('sitePages:linkedInTheWebsiteFooter')}
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-line">
              {POLICY_PAGES.map((p) => (
                <Row
                  key={p.slug}
                  to={`/pages/policies/${p.slug}`}
                  icon={FileText}
                  title={t(`sitePages:policy.${p.slug}.label`)}
                  what={t(`sitePages:policy.${p.slug}.what`)}
                  address={`/pages/${p.slug}`}
                  meta={t('sitePages:updated', { date: updatedOn(data.policies[p.slug].updated) })}
                />
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
