import { CircleHelp, ExternalLink, Menu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { env } from '@/config/env';
import { LanguageSwitch } from './LanguageSwitch';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

export function Topbar({ trail, onOpenMenu }) {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label={t('layout.openMenu')}
        className="-ml-1 grid size-10 place-items-center rounded-sm text-ink hover:bg-cream lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      <p className="min-w-0 flex-1 truncate text-sm text-muted">
        {trail.map((part, index) => (
          <span key={`${index}-${part}`}>
            {index > 0 && <span className="mx-2 text-line">/</span>}
            <span className={index === trail.length - 1 ? 'font-medium text-ink' : undefined}>
              {part}
            </span>
          </span>
        ))}
      </p>

      <a
        href={env.storefrontUrl}
        target="_blank"
        rel="noreferrer"
        className="hidden h-9 items-center gap-2 border border-line px-3 text-xs font-medium tracking-[0.12em] text-ink uppercase transition-colors hover:border-ink md:flex"
      >
        <ExternalLink className="size-3.5" /> {t('layout.viewWebsite')}
      </a>
      <LanguageSwitch />
      <NotificationBell />
      <Link
        to="/help"
        aria-label={t('nav.items.help.label')}
        title={t('nav.items.help.label')}
        className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink"
      >
        <CircleHelp className="size-5" />
      </Link>
      <UserMenu />
    </header>
  );
}
