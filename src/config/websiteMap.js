import { useTranslation } from 'react-i18next';

/**
 * Where every photo, video and text on the storefront comes from, for the
 * store owner. Drives the 'Your website' map and the Help page. Keep it in
 * step with the storefront's home page (vastranchalstudio-frontend/src/pages/home).
 *
 * This file keeps the order and the links; the words (title, what it is,
 * best size, where to change it) are in locales/<lang>/websiteMap.json,
 * keyed by id, in both languages.
 *
 * kind: 'photo' | 'video' | 'text' | 'auto' (fills itself from other data)
 * editTo: the admin page where it is changed.
 */
export const HOME_SECTIONS = [
  {
    id: 'topbar',
    kind: 'text',
    editTo: '/settings?tab=topBar',
    sized: false,
  },
  {
    id: 'menu',
    kind: 'auto',
    editTo: '/categories',
    sized: false,
  },
  {
    id: 'slideshow',
    kind: 'photo',
    editTo: '/banners',
    sized: true,
  },
  {
    id: 'ticker',
    kind: 'auto',
    editTo: '/categories',
    sized: false,
  },
  {
    id: 'brandline',
    kind: 'photo',
    editTo: '/banners?tab=brand',
    sized: true,
  },
  {
    id: 'categories',
    kind: 'photo',
    editTo: '/categories',
    sized: true,
  },
  {
    id: 'new',
    kind: 'auto',
    editTo: '/products',
    sized: false,
  },
  {
    id: 'bags',
    kind: 'auto',
    editTo: '/banners?tab=bags',
    sized: true,
  },
  {
    id: 'reels',
    kind: 'video',
    editTo: '/reels',
    sized: true,
  },
  {
    id: 'lookbook',
    kind: 'photo',
    editTo: '/lookbook',
    sized: true,
  },
  {
    id: 'edits',
    kind: 'photo',
    editTo: '/banners',
    sized: true,
  },
  {
    id: 'story',
    kind: 'photo',
    editTo: '/banners',
    sized: true,
  },
  {
    id: 'promises',
    kind: 'auto',
    editTo: '/settings?tab=returns',
    sized: false,
  },
  {
    id: 'footer',
    kind: 'text',
    editTo: '/settings',
    sized: false,
  },
];

export const OTHER_PAGES = [
  {
    id: 'category-page',
    example: '/collections/sarees',
    items: [
      {
        to: '/categories',
      },
      {
        to: '/products',
      },
      {
        to: null,
      },
    ],
  },
  {
    id: 'product-page',
    example: '/products/…',
    items: [
      {
        to: '/products',
      },
      {
        to: '/products',
      },
      {
        to: '/categories',
      },
      {
        to: null,
      },
    ],
  },
  {
    id: 'shop-pages',
    example: '/cart',
    items: [
      {
        to: null,
      },
      {
        to: '/settings?tab=shipping',
      },
      {
        to: '/coupons',
      },
    ],
  },
  {
    id: 'info-pages',
    example: '/pages/about',
    items: [
      {
        to: '/pages',
      },
      {
        to: '/pages',
      },
      {
        to: '/pages',
      },
    ],
  },
  {
    id: 'invoice',
    example: null,
    items: [
      {
        to: '/settings?tab=legal',
      },
    ],
  },
];

export const KINDS = ['photo', 'video', 'text', 'auto'];

/** The map with its words in the admin language. */
export function useWebsiteMap() {
  const { t } = useTranslation('websiteMap');
  return {
    home: HOME_SECTIONS.map(({ sized, ...s }) => ({
      ...s,
      title: t(`home.${s.id}.title`),
      what: t(`home.${s.id}.what`),
      size: sized ? t(`home.${s.id}.size`) : null,
      editLabel: t(`home.${s.id}.editLabel`),
    })),
    other: OTHER_PAGES.map((page) => ({
      ...page,
      title: t(`other.${page.id}.title`),
      items: page.items.map((item, i) => ({
        ...item,
        text: t(`other.${page.id}.items.${i}.text`),
        from: t(`other.${page.id}.items.${i}.from`),
      })),
    })),
    kindLabel: (kind) => t(`kinds.${kind}`),
    photoTips: t('photoTips', { returnObjects: true }),
  };
}
