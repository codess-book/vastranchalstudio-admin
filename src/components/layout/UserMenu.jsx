import * as Menu from '@radix-ui/react-dropdown-menu';
import { BookOpenText, ChevronDown, ExternalLink, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { env } from '@/config/env';
import { useAdminAuth } from '@/features/auth/session';

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

const item =
  'flex h-10 cursor-pointer items-center gap-3 px-3 text-sm text-ink outline-none data-[highlighted]:bg-cream';

export function UserMenu() {
  const { t } = useTranslation();
  const { user, logout } = useAdminAuth();
  if (!user) return null;
  const role = t(`roles.${user.role}.label`);

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={t('layout.account', { name: user.name })}
        className="flex items-center gap-3 rounded-sm py-1 pr-1 pl-1 transition-colors hover:bg-cream sm:pr-2"
      >
        <span className="grid size-9 place-items-center rounded-full bg-espresso font-serif text-sm text-champagne">
          {initials(user.name)}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-medium text-ink">{user.name}</span>
          <span className="block text-xs text-muted">{role}</span>
        </span>
        <ChevronDown className="hidden size-4 text-muted sm:block" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 border border-line bg-white py-1.5 shadow-lift data-[state=open]:animate-zoom-in"
        >
          <div className="border-b border-line px-3 pt-2 pb-3">
            <p className="text-sm font-medium text-ink">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            <p className="mt-2 inline-block bg-gold-light/60 px-2 py-1 text-[0.6875rem] font-semibold tracking-[0.12em] text-gold-dark uppercase">
              {role}
            </p>
          </div>
          <Menu.Item asChild className={item}>
            <a href={env.storefrontUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4 text-muted" /> {t('layout.viewWebsite')}
            </a>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link to="/help">
              <BookOpenText className="size-4 text-muted" /> {t('nav.items.help.label')}
            </Link>
          </Menu.Item>
          <Menu.Separator className="my-1.5 h-px bg-line" />
          <Menu.Item onSelect={logout} className={`${item} text-danger`}>
            <LogOut className="size-4" /> {t('layout.signOut')}
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
