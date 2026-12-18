import {
  BadgePercent,
  BellRing,
  BookOpenText,
  Clapperboard,
  FileText,
  FolderTree,
  GalleryHorizontalEnd,
  Images,
  LayoutDashboard,
  Mail,
  Map,
  Package,
  RotateCcw,
  Settings,
  Shirt,
  Star,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PERMISSIONS as P } from './permissions';

/**
 * Sidebar, grouped by job. Each item's permission decides who sees it; the
 * same permission guards its route. The words live in locales/<lang>/common.json:
 * nav.groups.<group> and nav.items.<key>.label / .hint (the one-line
 * explanation shown in the sidebar tooltip and on the page header).
 */
export const NAV_GROUPS = [
  {
    key: null,
    items: [{ key: 'dashboard', to: '/', icon: LayoutDashboard, permission: P.DASHBOARD }],
  },
  {
    key: 'sales',
    items: [
      { key: 'orders', to: '/orders', icon: Package, permission: P.ORDERS },
      { key: 'returns', to: '/returns', icon: RotateCcw, permission: P.RETURNS },
      { key: 'customers', to: '/customers', icon: Users, permission: P.CUSTOMERS },
      { key: 'messages', to: '/messages', icon: Mail, permission: P.CUSTOMERS },
      { key: 'coupons', to: '/coupons', icon: BadgePercent, permission: P.COUPONS },
    ],
  },
  {
    key: 'catalog',
    items: [
      { key: 'products', to: '/products', icon: Shirt, permission: P.PRODUCTS },
      { key: 'categories', to: '/categories', icon: FolderTree, permission: P.CATEGORIES },
      { key: 'stockAlerts', to: '/stock-alerts', icon: BellRing, permission: P.PRODUCTS },
      { key: 'reviews', to: '/reviews', icon: Star, permission: P.PRODUCTS },
    ],
  },
  {
    key: 'website',
    items: [
      { key: 'website', to: '/website', icon: Map, permission: P.CONTENT },
      { key: 'banners', to: '/banners', icon: GalleryHorizontalEnd, permission: P.CONTENT },
      { key: 'reels', to: '/reels', icon: Clapperboard, permission: P.CONTENT },
      { key: 'lookbook', to: '/lookbook', icon: Images, permission: P.CONTENT },
      { key: 'pages', to: '/pages', icon: FileText, permission: P.CONTENT },
    ],
  },
  {
    key: 'admin',
    items: [
      { key: 'team', to: '/team', icon: ShieldCheck, permission: P.TEAM },
      { key: 'settings', to: '/settings', icon: Settings, permission: P.SETTINGS },
      { key: 'help', to: '/help', icon: BookOpenText, permission: null },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);
