import { Trans, useTranslation } from 'react-i18next';
import { ArrowRight, ExternalLink, Image, Lightbulb, Play, Sparkles, Type } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { env } from '@/config/env';
import { useWebsiteMap } from '@/config/websiteMap';
import { cn } from '@/utils/cn';

const KIND_STYLES = {
  photo: { icon: Image, className: 'bg-gold-light/60 text-gold-dark' },
  video: { icon: Play, className: 'bg-rose/10 text-rose' },
  text: { icon: Type, className: 'bg-info/10 text-info' },
  auto: { icon: Sparkles, className: 'bg-success/10 text-success' },
};

function KindChip({ kind }) {
  const { kindLabel } = useWebsiteMap();
  const { icon: Icon, className } = KIND_STYLES[kind];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-1 text-[0.6875rem] font-semibold tracking-[0.1em] uppercase',
        className,
      )}
    >
      <Icon className="size-3" /> {kindLabel(kind)}
    </span>
  );
}

/* A tiny drawing of each home page section, so it is easy to recognise. */
const bar = 'block rounded-full bg-current';
const WIRES = {
  topbar: () => (
    <div className="flex h-3 items-center justify-center bg-espresso text-cream/50">
      <span className={cn(bar, 'h-0.5 w-16')} />
    </div>
  ),
  menu: () => (
    <div className="flex h-6 items-center justify-between bg-white px-2 text-ink/25">
      <span className="size-3 rounded-full bg-gold/60" />
      <span className="flex gap-1.5">
        {[10, 10, 12, 10].map((w, i) => (
          <span key={i} className={cn(bar, 'h-0.5')} style={{ width: w }} />
        ))}
      </span>
      <span className={cn(bar, 'h-1 w-5')} />
    </div>
  ),
  slideshow: () => (
    <div className="flex h-28 flex-col justify-end gap-1.5 bg-gradient-to-tr from-espresso to-gold/60 p-3 text-cream/80">
      <span className={cn(bar, 'h-1.5 w-20')} />
      <span className={cn(bar, 'h-1.5 w-14')} />
      <span className="mt-1 h-2.5 w-10 bg-cream/80" />
    </div>
  ),
  ticker: () => (
    <div className="flex h-4 items-center gap-2 overflow-hidden bg-cream-dark px-2 text-ink/20">
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} className={cn(bar, 'h-0.5 w-6 shrink-0')} />
      ))}
    </div>
  ),
  brandline: () => (
    <div className="flex h-10 flex-col items-center justify-center gap-1 bg-cream text-ink/25">
      <span className={cn(bar, 'h-1 w-28')} />
      <span className={cn(bar, 'h-1 w-20')} />
    </div>
  ),
  categories: () => (
    <div className="flex h-16 items-end justify-center gap-1.5 bg-cream px-2 pb-2">
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className="h-11 w-5 rounded-t-full bg-gold/45" />
      ))}
    </div>
  ),
  new: () => (
    <div className="flex h-16 items-center justify-center gap-1.5 bg-white px-2">
      {Array.from({ length: 4 }, (_, i) => (
        <span key={i} className="flex h-12 w-8 flex-col gap-0.5">
          <span className="flex-1 bg-cream-dark" />
          <span className="h-0.5 w-6 bg-ink/20" />
        </span>
      ))}
    </div>
  ),
  bags: () => (
    <div className="flex h-18 items-center justify-center gap-1 bg-cream-dark px-2">
      {[0.6, 0.8, 1, 0.8, 0.6].map((scale, i) => (
        <span
          key={i}
          style={{ transform: `scale(${scale})` }}
          className={cn(
            'h-12 w-8 rounded-t-lg bg-gold/40',
            scale === 1 && 'bg-gold/70 shadow-soft',
          )}
        />
      ))}
    </div>
  ),
  reels: () => (
    <div className="flex h-20 items-center justify-center gap-1.5 bg-cream px-2">
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={cn(
            'grid h-15 w-8 place-items-center bg-espresso-soft text-cream/70',
            i % 2 && 'mt-3',
          )}
        >
          <Play className="size-2.5 fill-current" />
        </span>
      ))}
    </div>
  ),
  lookbook: () => (
    <div className="flex h-20 items-center gap-1.5 bg-espresso px-3">
      <span className="flex w-10 flex-col gap-1 text-champagne/70">
        <span className={cn(bar, 'h-1 w-9')} />
        <span className={cn(bar, 'h-1 w-6')} />
      </span>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={cn('h-13 w-7 bg-champagne/30', i % 2 && 'rounded-t-full')} />
      ))}
    </div>
  ),
  edits: () => (
    <div className="grid h-20 grid-cols-2 gap-1 bg-cream p-1.5">
      <span className="bg-gold/40" />
      <span className="bg-ink/20" />
    </div>
  ),
  story: () => (
    <div className="flex h-16 items-center gap-2 bg-cream px-3">
      <span className="h-12 w-10 rounded-t-full bg-gold/40" />
      <span className="flex flex-1 flex-col gap-1 text-ink/20">
        <span className={cn(bar, 'h-1 w-16')} />
        <span className={cn(bar, 'h-0.5 w-20')} />
        <span className={cn(bar, 'h-0.5 w-14')} />
      </span>
    </div>
  ),
  promises: () => (
    <div className="flex h-7 items-center justify-around bg-cream-dark px-3">
      {Array.from({ length: 4 }, (_, i) => (
        <span key={i} className="size-2.5 rounded-full border border-gold-dark/50" />
      ))}
    </div>
  ),
  footer: () => (
    <div className="grid h-14 grid-cols-4 gap-2 bg-espresso p-2.5 text-cream/30">
      {Array.from({ length: 4 }, (_, i) => (
        <span key={i} className="flex flex-col gap-1">
          <span className={cn(bar, 'h-1 w-8')} />
          <span className={cn(bar, 'h-0.5 w-6')} />
          <span className={cn(bar, 'h-0.5 w-7')} />
        </span>
      ))}
    </div>
  ),
};

function PageDrawing({ selected, onSelect }) {
  const { home } = useWebsiteMap();
  return (
    <div className="mx-auto w-full max-w-72 border border-line bg-white p-2 shadow-soft">
      <div className="mb-2 flex items-center gap-1 px-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 rounded-full bg-line" />
        ))}
        <span className="ml-2 h-2.5 flex-1 rounded-full bg-cream" />
      </div>
      <ol className="space-y-1">
        {home.map((section, index) => {
          const Wire = WIRES[section.id];
          const active = selected === section.id;
          return (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => onSelect(section.id)}
                aria-label={`${index + 1}. ${section.title}`}
                aria-pressed={active}
                className={cn(
                  'group relative block w-full text-left ring-gold transition',
                  active ? 'ring-2' : 'hover:ring-1',
                )}
              >
                <Wire />
                <span
                  className={cn(
                    'absolute top-1/2 -left-1 grid size-5 -translate-x-full -translate-y-1/2 place-items-center rounded-full text-[0.6875rem] font-semibold transition-colors',
                    active
                      ? 'bg-gold text-white'
                      : 'bg-cream-dark text-muted group-hover:bg-gold-light',
                  )}
                >
                  {index + 1}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function SectionCard({ section, index, active, onSelect }) {
  const { t } = useTranslation('website');
  return (
    <li
      id={`section-${section.id}`}
      className={cn(
        'scroll-mt-24 border bg-white transition-colors',
        active ? 'border-gold shadow-soft' : 'border-line',
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(section.id)}
        className="flex w-full items-start gap-4 p-5 text-left"
      >
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium',
            active ? 'bg-gold text-white' : 'bg-cream-dark text-ink',
          )}
        >
          {index + 1}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-base font-medium text-ink">{section.title}</span>
            <KindChip kind={section.kind} />
          </span>
          <span className="mt-1.5 block text-sm leading-relaxed text-muted">{section.what}</span>
        </span>
      </button>
      {active && (
        <div className="space-y-4 border-t border-line bg-cream/40 px-5 py-4 sm:pl-17">
          {section.size && (
            <p className="text-sm text-ink">
              <span className="font-medium">{t('website:bestSize')} </span>
              {section.size}
            </p>
          )}
          {section.kind === 'auto' && (
            <p className="text-sm text-ink">
              <Trans
                t={t}
                i18nKey="website:nothingToUploadHereIt"
                values={{ place: section.editLabel }}
                components={{ b: <span className="font-medium" /> }}
              />
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button as={Link} to={section.editTo} size="sm">
              {section.kind === 'auto' ? t('website:open') : t('website:changeIt')}:{' '}
              {section.editLabel}
              <ArrowRight className="size-3.5" />
            </Button>
            <Button
              as="a"
              href={env.storefrontUrl}
              target="_blank"
              rel="noreferrer"
              size="sm"
              variant="outline"
            >
              {t('website:seeItLive')} <ExternalLink className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function WebsitePage() {
  const { t } = useTranslation('website');
  const { home, other } = useWebsiteMap();
  const [selected, setSelected] = useState(home[2].id);

  const select = (id) => {
    setSelected(id);
    document
      .getElementById(`section-${id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <>
      <PageHeader
        title={t('website:yourWebsite')}
        description={t('website:everyPhotoVideoAndText')}
        actions={
          <Button
            as="a"
            href={env.storefrontUrl}
            target="_blank"
            rel="noreferrer"
            variant="outline"
          >
            {t('website:openWebsite')} <ExternalLink className="size-4" />
          </Button>
        }
      />

      <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-2 border border-line bg-white px-5 py-3 text-xs text-muted">
        <span className="font-medium text-ink">{t('website:key')}</span>
        {Object.keys(KIND_STYLES).map((kind) => (
          <span key={kind} className="flex items-center gap-2">
            <KindChip kind={kind} />
            {
              {
                photo: t('website:youUploadAPhoto'),
                video: t('website:youUploadAVideo'),
                text: t('website:youTypeTheWords'),
                auto: t('website:updatesByItself'),
              }[kind]
            }
          </span>
        ))}
      </div>

      <h2 className="mb-5 font-serif text-2xl text-ink">{t('website:homePageTopToBottom')}</h2>
      <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] xl:gap-12">
        <div className="pl-6 lg:sticky lg:top-24 lg:self-start">
          <PageDrawing selected={selected} onSelect={select} />
        </div>
        <ol className="space-y-3">
          {home.map((section, index) => (
            <SectionCard
              key={section.id}
              section={section}
              index={index}
              active={selected === section.id}
              onSelect={select}
            />
          ))}
        </ol>
      </div>

      <h2 className="mt-16 mb-2 font-serif text-2xl text-ink">{t('website:otherPages')}</h2>
      <p className="mb-6 text-sm text-muted">{t('website:thesePagesMostlyFillThemselves')}</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {other.map((page) => (
          <section key={page.id} className="border border-line bg-white p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-base font-medium text-ink">{page.title}</h3>
              {page.example && (
                <a
                  href={env.storefrontUrl + (page.example.includes('…') ? '' : page.example)}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 font-mono text-[0.6875rem] text-muted hover:text-gold-dark"
                >
                  {page.example}
                </a>
              )}
            </div>
            <ul className="mt-4 divide-y divide-line">
              {page.items.map((item) => (
                <li key={item.text} className="py-2.5 text-sm">
                  <p className="text-ink">{item.text}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {t('website:comesFrom')}{' '}
                    {item.to ? (
                      <Link to={item.to} className="font-medium text-gold-dark hover:underline">
                        {item.from}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink">{item.from}</span>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-10 flex gap-4 border border-gold/40 bg-gold-light/30 p-5 text-sm text-ink">
        <Lightbulb className="mt-0.5 size-5 shrink-0 text-gold-dark" />
        <p>
          <span className="font-medium">{t('website:tip')}</span>{' '}
          {t('website:changesShowOnTheWebsite')}{' '}
          <Link
            to="/help"
            className="font-medium text-gold-dark underline-offset-4 hover:underline"
          >
            {t('website:helpGuide')}
          </Link>
          .
        </p>
      </div>
    </>
  );
}
