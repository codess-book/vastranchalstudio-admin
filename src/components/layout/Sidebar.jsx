import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { Logo } from '@/components/brand/Logo';
import { NAV_GROUPS } from '@/config/navigation';
import { can } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';
import { cn } from '@/utils/cn';

/**
 * Main navigation. Shows only what the signed-in role may use. `collapsed`
 * (desktop only) leaves icons with their names as tooltips.
 */
export function SidebarNav({ collapsed = false, onNavigate }) {
  const { t } = useTranslation();
  const { user } = useAdminAuth();

  return (
    <nav aria-label={t('layout.adminMenu')} className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group, index) => {
        const items = group.items.filter((item) => can(user, item.permission));
        if (items.length === 0) return null;
        return (
          <div key={group.key ?? index}>
            {group.key &&
              (collapsed ? (
                <span aria-hidden="true" className="mx-3 mb-3 block h-px bg-cream/10" />
              ) : (
                <p className="mb-2 px-3 text-[0.6875rem] font-medium tracking-[0.24em] text-cream/40 uppercase">
                  {t(`nav.groups.${group.key}`)}
                </p>
              ))}
            <ul className="space-y-0.5">
              {items.map(({ key, to, icon: Icon }) => {
                const label = t(`nav.items.${key}.label`);
                const hint = t(`nav.items.${key}.hint`);
                return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={to === '/'}
                      onClick={onNavigate}
                      title={collapsed ? `${label}: ${hint}` : hint}
                      className={({ isActive }) =>
                        cn(
                          'relative flex h-9 items-center gap-3 rounded-sm px-3 text-sm transition-colors',
                          collapsed && 'justify-center px-0',
                          isActive
                            ? 'bg-cream/10 text-champagne'
                            : 'text-cream/70 hover:bg-cream/5 hover:text-cream',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gold"
                            />
                          )}
                          <Icon className="size-4.5 shrink-0" />
                          <span className={cn('truncate', collapsed && 'sr-only')}>{label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function SidebarBrand({ collapsed = false }) {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        'flex h-16 shrink-0 items-center gap-3 border-b border-cream/10',
        collapsed ? 'justify-center' : 'px-6',
      )}
    >
      <Logo tone="light" height={30} />
      {!collapsed && (
        <span className="leading-none">
          <span className="block font-serif text-xl text-cream">Vastranchal</span>
          <span className="mt-1 block text-[0.625rem] tracking-[0.3em] text-champagne/80 uppercase">
            {t('layout.studioAdmin')}
          </span>
        </span>
      )}
    </div>
  );
}

/** Desktop sidebar (the phone menu reuses SidebarNav inside a drawer). */
export function Sidebar({ collapsed, onToggle }) {
  const { t } = useTranslation();
  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col bg-espresso transition-[width] duration-200 lg:flex',
        collapsed ? 'w-18' : 'w-64',
      )}
    >
      <SidebarBrand collapsed={collapsed} />
      <SidebarNav collapsed={collapsed} />
      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? t('layout.expandMenu') : t('layout.collapseMenu')}
        aria-expanded={!collapsed}
        className={cn(
          'flex h-12 shrink-0 items-center gap-3 border-t border-cream/10 text-xs text-cream/50 transition-colors hover:text-cream',
          collapsed ? 'justify-center' : 'px-6',
        )}
      >
        {collapsed ? (
          <PanelLeftOpen className="size-4.5" />
        ) : (
          <>
            <PanelLeftClose className="size-4.5" /> {t('layout.collapseMenu')}
          </>
        )}
      </button>
    </aside>
  );
}
