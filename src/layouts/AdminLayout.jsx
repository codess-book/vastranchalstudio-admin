import { X } from 'lucide-react';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { SidebarBrand, Sidebar, SidebarNav } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { NAV_GROUPS } from '@/config/navigation';
import { can } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';
import { useCategories } from '@/features/categories/categoriesApi';
import { createPersistentStore } from '@/lib/createPersistentStore';
import ForbiddenPage from '@/pages/ForbiddenPage';

const collapsedStore = createPersistentStore('vsa:sidebar-collapsed', false);

/** "Website / Reels / Reel" for the top bar, from the route's nav entry and page. */
function trailFor(t, { nav, page }) {
  const trail = [];
  for (const group of NAV_GROUPS) {
    const item = group.items.find((i) => i.to === nav);
    if (!item) continue;
    if (group.key) trail.push(t(`nav.groups.${group.key}`));
    trail.push(t(`nav.items.${item.key}.label`));
  }
  if (page) trail.push(t(`trail.${page}`));
  return trail;
}

/**
 * Signed-in shell: sidebar, top bar and the page. Routes declare
 * handle: { nav: '/orders' }; that nav entry's permission guards the page.
 */
export function AdminLayout() {
  const { t } = useTranslation();
  // Category names show on many screens; load them once for the whole admin.
  useCategories();
  const { user } = useAdminAuth();
  const collapsed = collapsedStore.useValue();
  const [menuOpen, setMenuOpen] = useState(false);

  const handle = useMatches().findLast((match) => match.handle)?.handle ?? {};
  const navItem = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === handle.nav);
  const allowed = !navItem || can(user, navItem.permission);

  return (
    <div className="flex min-h-dvh">
      <Sidebar collapsed={collapsed} onToggle={() => collapsedStore.set((c) => !c)} />

      <Drawer
        open={menuOpen}
        onOpenChange={setMenuOpen}
        side="left"
        title={t('layout.menu')}
        className="bg-espresso [&>div:first-child]:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="relative">
            <SidebarBrand />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label={t('layout.closeMenu')}
              className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full text-cream/60 hover:bg-cream/10 hover:text-cream"
            >
              <X className="size-5" />
            </button>
          </div>
          <SidebarNav onNavigate={() => setMenuOpen(false)} />
        </div>
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar trail={trailFor(t, handle)} onOpenMenu={() => setMenuOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {/* A section's words load the first time it opens. */}
          <Suspense
            fallback={
              <div className="grid place-items-center py-24">
                <Spinner className="size-6 text-gold" />
              </div>
            }
          >
            {allowed ? <Outlet /> : <ForbiddenPage />}
          </Suspense>
        </main>
      </div>
      <ScrollRestoration />
    </div>
  );
}
