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
  Map,
  Package,
  RotateCcw,
  Settings,
  Shirt,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PERMISSIONS as P } from './permissions';

/**
 * Sidebar, grouped by job, in plain words. Each item's permission decides
 * who sees it; the same permission guards its route. `hint` is the one-line
 * explanation shown in the sidebar tooltip and on the page header.
 */
export const NAV_GROUPS = [
  {
    label: null,
    items: [
      {
        label: 'Dashboard',
        to: '/',
        icon: LayoutDashboard,
        permission: P.DASHBOARD,
        hint: 'Today’s sales, orders to pack and things that need you.',
      },
    ],
  },
  {
    label: 'Sales',
    items: [
      {
        label: 'Orders',
        to: '/orders',
        icon: Package,
        permission: P.ORDERS,
        hint: 'Confirm, pack and ship orders, and add tracking numbers.',
      },
      {
        label: 'Returns',
        to: '/returns',
        icon: RotateCcw,
        permission: P.RETURNS,
        hint: 'Approve return and exchange requests and send refunds.',
      },
      {
        label: 'Customers',
        to: '/customers',
        icon: Users,
        permission: P.CUSTOMERS,
        hint: 'Who bought what, their addresses and order history.',
      },
      {
        label: 'Coupons',
        to: '/coupons',
        icon: BadgePercent,
        permission: P.COUPONS,
        hint: 'Discount codes like WELCOME10 for the checkout.',
      },
    ],
  },
  {
    label: 'Catalog',
    items: [
      {
        label: 'Products',
        to: '/products',
        icon: Shirt,
        permission: P.PRODUCTS,
        hint: 'Add products with photos, sizes, stock and prices.',
      },
      {
        label: 'Categories',
        to: '/categories',
        icon: FolderTree,
        permission: P.CATEGORIES,
        hint: 'Sarees, Kurta Sets and others, with their cover photos.',
      },
      {
        label: 'Stock alerts',
        to: '/stock-alerts',
        icon: BellRing,
        permission: P.PRODUCTS,
        hint: 'Shoppers waiting for a sold-out size to come back.',
      },
    ],
  },
  {
    label: 'Website',
    items: [
      {
        label: 'Your website',
        to: '/website',
        icon: Map,
        permission: P.CONTENT,
        hint: 'A map of every photo and text on the website, and where to change it.',
      },
      {
        label: 'Home banners',
        to: '/banners',
        icon: GalleryHorizontalEnd,
        permission: P.CONTENT,
        hint: 'The big photos on the home page: slideshow, edits and brand story.',
      },
      {
        label: 'Reels',
        to: '/reels',
        icon: Clapperboard,
        permission: P.CONTENT,
        hint: 'Videos for the “Watch & shop” section of the home page.',
      },
      {
        label: 'Lookbook',
        to: '/lookbook',
        icon: Images,
        permission: P.CONTENT,
        hint: 'The six styled looks in the dark Lookbook section of the home page.',
      },
      {
        label: 'Pages',
        to: '/pages',
        icon: FileText,
        permission: P.CONTENT,
        hint: 'About us, policies and FAQs.',
      },
    ],
  },
  {
    label: 'Admin',
    items: [
      {
        label: 'Team',
        to: '/team',
        icon: ShieldCheck,
        permission: P.TEAM,
        hint: 'Who can sign in to this admin and what they can do.',
      },
      {
        label: 'Settings',
        to: '/settings',
        icon: Settings,
        permission: P.SETTINGS,
        hint: 'Store details, contact numbers, social links and the top bar text.',
      },
      {
        label: 'Help & guide',
        to: '/help',
        icon: BookOpenText,
        permission: null,
        hint: 'How to do common jobs, step by step.',
      },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);
