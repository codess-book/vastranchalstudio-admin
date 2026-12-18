import { useTranslation } from 'react-i18next';

/**
 * Step-by-step guides for the store team, in plain words. This file keeps
 * the order and where each guide's "Take me there" goes; the words (title
 * and steps, naming the exact buttons on screen) are in
 * locales/<lang>/guides.json under groups.<group> and items.<guide>.
 * When a screen changes, update its guide there, in both languages.
 */
export const GUIDE_GROUPS = [
  {
    id: 'website',
    guides: [
      { id: 'slideshow', to: '/banners' },
      { id: 'reel', to: '/reels' },
      { id: 'lookbook', to: '/lookbook' },
      { id: 'pages', to: '/pages' },
      { id: 'category-photo', to: '/categories' },
      { id: 'contact', to: '/settings' },
      { id: 'store-rules', to: '/settings?tab=shipping' },
    ],
  },
  {
    id: 'products',
    guides: [
      { id: 'add-product', to: '/products' },
      { id: 'price', to: '/products' },
      { id: 'stock', to: '/products?stock=out' },
      { id: 'reviews', to: '/reviews' },
    ],
  },
  {
    id: 'orders',
    guides: [
      { id: 'ship', to: '/orders' },
      { id: 'return', to: '/returns' },
      { id: 'stuck-refund', to: '/returns?status=completed' },
      { id: 'messages', to: '/messages' },
      { id: 'customer', to: '/customers' },
      { id: 'coupon', to: '/coupons' },
    ],
  },
  {
    id: 'team',
    guides: [{ id: 'team', to: '/team' }],
  },
];

/** The guides with their words in the admin language. */
export function useGuides() {
  const { t } = useTranslation('guides');
  return GUIDE_GROUPS.map((group) => ({
    id: group.id,
    title: t(`groups.${group.id}`),
    guides: group.guides.map((guide) => ({
      ...guide,
      title: t(`items.${guide.id}.title`),
      steps: t(`items.${guide.id}.steps`, { returnObjects: true }),
    })),
  }));
}
