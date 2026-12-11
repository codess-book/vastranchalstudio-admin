/**
 * Where every photo, video and text on the storefront comes from, in plain
 * words for the store owner. Drives the "Your website" map and the "Where
 * does this show?" notes in each editor. Keep it in step with the
 * storefront's home page (vastranchalstudio-frontend/src/pages/home).
 *
 * kind: 'photo' | 'video' | 'text' | 'auto' (fills itself from other data)
 * editTo / editLabel: the admin page where it is changed.
 * size: the best upload size, when it is a photo or video.
 */
export const HOME_SECTIONS = [
  {
    id: 'topbar',
    title: 'Top bar',
    kind: 'text',
    what: 'The thin dark strip at the very top of every page, e.g. “Cash on delivery available · 100% secure payments”.',
    editTo: '/settings?tab=topBar',
    editLabel: 'Settings → Top bar',
  },
  {
    id: 'menu',
    title: 'Logo and menu',
    kind: 'auto',
    what: 'The menu (Ethnic, Western, New arrivals…) is built from your categories. Add or rename a category and the menu changes by itself.',
    editTo: '/categories',
    editLabel: 'Categories',
  },
  {
    id: 'slideshow',
    title: 'Slideshow',
    kind: 'photo',
    what: 'The big photos at the top of the home page that change every few seconds, each with a heading and a button like “Shop sarees”.',
    size: 'Computer: 1920 × 1080 (landscape). Phone: 1080 × 1350 (portrait). 3 to 5 slides.',
    editTo: '/banners',
    editLabel: 'Home banners → Slideshow',
  },
  {
    id: 'ticker',
    title: 'Moving category names',
    kind: 'auto',
    what: 'The strip of category names that slowly scrolls sideways. It uses your category names.',
    editTo: '/categories',
    editLabel: 'Categories',
  },
  {
    id: 'brandline',
    title: 'Brand line',
    kind: 'text',
    what: 'One large sentence about your brand, under the slideshow.',
    editTo: '/banners',
    editLabel: 'Home banners → Brand line',
  },
  {
    id: 'categories',
    title: 'Shop by category',
    kind: 'photo',
    what: 'Arch-shaped photos, one for each category. Each category’s cover photo is shown here and at the top of its category page.',
    size: 'Portrait 1200 × 1700. Keep the face and outfit in the middle: the top is rounded.',
    editTo: '/categories',
    editLabel: 'Categories → Cover photo',
  },
  {
    id: 'new',
    title: 'New arrivals',
    kind: 'auto',
    what: 'Your newest products, picked automatically. The photo shown is each product’s first photo.',
    editTo: '/products',
    editLabel: 'Products → Photos',
  },
  {
    id: 'reels',
    title: 'Watch & shop (reels)',
    kind: 'video',
    what: 'Short vertical videos, like your Instagram reels. Shoppers tap a video, watch it and buy the products you tag in it.',
    size: 'Vertical 9:16 (1080 × 1920), MP4, up to 60 seconds and 100 MB.',
    editTo: '/reels',
    editLabel: 'Reels',
  },
  {
    id: 'lookbook',
    title: 'Lookbook',
    kind: 'photo',
    what: 'The dark section with six styled looks that slide sideways as people scroll. Each look links to a category or product.',
    size: 'Portrait 1200 × 1600.',
    editTo: '/lookbook',
    editLabel: 'Lookbook',
  },
  {
    id: 'edits',
    title: 'Ethnic & Western edits',
    kind: 'photo',
    what: 'Two big photos side by side, one for ethnic and one for western wear, each with a short line and a button.',
    size: 'Portrait 1200 × 1500, one for each side.',
    editTo: '/banners',
    editLabel: 'Home banners → Edits',
  },
  {
    id: 'story',
    title: 'Brand story',
    kind: 'photo',
    what: 'A photo with a few lines about who you are, near the end of the home page.',
    size: 'Portrait 1200 × 1500.',
    editTo: '/banners',
    editLabel: 'Home banners → Brand story',
  },
  {
    id: 'promises',
    title: 'Promises strip',
    kind: 'auto',
    what: 'Cash on delivery, easy returns, secure payments. It follows your store rules, such as the return days.',
    editTo: '/settings?tab=returns',
    editLabel: 'Settings → Returns, Delivery & COD',
  },
  {
    id: 'footer',
    title: 'Footer',
    kind: 'text',
    what: 'The dark bottom of every page: phone number, WhatsApp, Instagram and links to your policy pages.',
    editTo: '/settings',
    editLabel: 'Settings → Store details',
  },
];

export const OTHER_PAGES = [
  {
    id: 'category-page',
    title: 'Category pages',
    example: '/collections/sarees',
    items: [
      { text: 'Photo and name at the top', from: 'Categories', to: '/categories' },
      { text: 'Product photos in the grid', from: 'Products → Photos', to: '/products' },
      { text: 'Filters (size, colour, price)', from: 'Automatic, from your products', to: null },
    ],
  },
  {
    id: 'product-page',
    title: 'Product pages',
    example: '/products/…',
    items: [
      { text: 'Photo gallery (up to 6 photos)', from: 'Products → Photos', to: '/products' },
      { text: 'Price, sizes and stock', from: 'Products', to: '/products' },
      { text: 'Size chart', from: 'Categories → Size chart', to: '/categories' },
      { text: 'Reviews', from: 'Written by customers', to: null },
    ],
  },
  {
    id: 'shop-pages',
    title: 'Bag, checkout and account',
    example: '/cart',
    items: [
      { text: 'Product photos and prices', from: 'Automatic, from Products', to: null },
      {
        text: 'Delivery charge and free-delivery limit',
        from: 'Settings → Delivery & COD',
        to: '/settings?tab=shipping',
      },
      { text: 'Coupon codes', from: 'Coupons', to: '/coupons' },
    ],
  },
  {
    id: 'info-pages',
    title: 'About, policies and FAQs',
    example: '/pages/about',
    items: [
      { text: 'About us text and photo', from: 'Pages → About us', to: '/pages' },
      { text: 'Shipping, returns, privacy, terms', from: 'Pages → Policies', to: '/pages' },
      { text: 'FAQs', from: 'Pages → FAQs', to: '/pages' },
    ],
  },
  {
    id: 'invoice',
    title: 'Invoices and order messages',
    example: null,
    items: [
      {
        text: 'Business name, address and GSTIN',
        from: 'Settings → Business & GST',
        to: '/settings?tab=legal',
      },
    ],
  },
];

export const KIND_LABELS = {
  photo: 'Photo',
  video: 'Video',
  text: 'Text',
  auto: 'Fills itself',
};

/** Same rules for every upload; shown in the Help guide and upload boxes. */
export const PHOTO_TIPS = [
  'JPG, PNG or WebP, up to 10 MB. We resize and compress them for you.',
  'Use daylight or a softbox; avoid harsh shadows and yellow room light.',
  'Product photos: standing (portrait, 3:4), ideally 1200 × 1600 px, the same background for every product.',
  'First product photo = full outfit, front. Then back, close-up of fabric or work, and the dupatta or blouse.',
  'Keep text off photos: headings are added by the website so they stay sharp on phones.',
];
