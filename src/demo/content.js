import { createPersistentStore } from '@/lib/createPersistentStore';
import { SEED_ABOUT, SEED_FAQ, SEED_POLICIES } from './pagesSeed';

/**
 * DEMO website content: categories, home banners, reels, lookbook and pages.
 * Seeded to match what the storefront shows today (its src/pages/home/
 * homeContent.js, size charts and policies), so the admin edits exactly what
 * shoppers see. Kept apart from the orders database so editing content never
 * reseeds sales data. The backend stores the same shapes.
 */
const VERSION = 5;

const table = (title, columns, rows) => ({ title, columns, rows });

const TOPWEAR = table(
  'Topwear',
  ['Bust', 'Shoulder', 'Waist', 'Hip', 'Sleeve Length'],
  [
    ['XS', 36, 14, 33, 40, 17],
    ['S', 38, 14.5, 35, 42, 17],
    ['M', 40, 15, 37, 44, 17.5],
    ['L', 42, 15.5, 39, 46, 17.5],
    ['XL', 44, 16, 41, 48, 18],
    ['XXL', 46, 16.5, 43, 50, 18],
  ],
);
const PANT = table(
  'Pant',
  ['All-round Waist', 'Hip', 'Inseam', 'Length'],
  [
    ['XS', 28, 38, 27.5, 39],
    ['S', 30, 40, 27, 39],
    ['M', 32, 42, 26.5, 39],
    ['L', 34, 44, 26.5, 39],
    ['XL', 36, 46, 26, 39],
    ['XXL', 38, 48, 26, 39],
  ],
);
const DRESS = table(
  'Dress',
  ['Bust', 'Shoulder', 'Waist', 'Hip', 'Length'],
  [
    ['XS', 34, 13.5, 28, 37, 48],
    ['S', 36, 14, 30, 39, 48],
    ['M', 38, 14.5, 32, 41, 49],
    ['L', 40, 15, 34, 43, 49],
    ['XL', 42, 15.5, 36, 45, 50],
    ['XXL', 44, 16, 38, 47, 50],
  ],
);
const LEHENGA = table(
  'Lehenga & Blouse',
  ['Blouse Bust (max)', 'Lehenga Waist (max)', 'Hip', 'Lehenga Length'],
  [
    ['S', 36, 30, 40, 42],
    ['M', 38, 32, 42, 42],
    ['L', 40, 34, 44, 43],
    ['XL', 42, 36, 46, 43],
  ],
);
const TROUSER = table(
  'Trousers',
  ['Waist', 'Hip', 'Rise', 'Inseam', 'Length'],
  [
    ['26', 26, 36, 11.5, 29, 40],
    ['28', 28, 38, 12, 29, 40],
    ['30', 30, 40, 12, 29.5, 41],
    ['32', 32, 42, 12.5, 29.5, 41],
    ['34', 34, 44, 13, 30, 41],
  ],
);

const category = (id, label, group, sizeSet, extra = {}) => ({
  id,
  label,
  group,
  sizeSet,
  description: '',
  cover: null,
  visible: true,
  onHome: false,
  sizeChart: { note: '', tables: [] },
  ...extra,
});

const cover = (key, alt) => ({ url: `demo:${key}`, alt });

function seed() {
  const categories = [
    category('sarees', 'Sarees', 'Ethnic', 'free', {
      description: 'Silk, georgette and chiffon drapes for every occasion.',
      cover: cover('cat-sarees', 'Silk saree draped in the traditional style'),
      onHome: true,
      sizeChart: {
        note: 'Sarees are free size: 5.5 m of fabric plus a 0.8 m unstitched blouse piece, so the blouse can be tailored to your exact measurements.',
        tables: [],
      },
    }),
    category('kurtis', 'Kurtis & Kurta Sets', 'Ethnic', 'apparel', {
      description: 'Everyday cotton and festive kurta sets.',
      cover: cover('cat-kurta-sets', 'Block print kurta set'),
      onHome: true,
      sizeChart: { note: '', tables: [TOPWEAR, PANT] },
    }),
    category('suits', 'Suits & Salwar', 'Ethnic', 'apparel', {
      sizeChart: { note: '', tables: [TOPWEAR, PANT] },
    }),
    category('lehengas', 'Lehengas', 'Ethnic', 'lehenga', {
      description: 'Bridal and occasion lehengas, made to be remembered.',
      cover: cover('cat-lehengas', 'Embroidered lehenga in a palace doorway'),
      onHome: true,
      sizeChart: {
        note: 'The blouse is semi-stitched with extra margin, so it can be altered up to the size shown.',
        tables: [LEHENGA],
      },
    }),
    category('dupattas', 'Dupattas', 'Ethnic', 'free'),
    category('tops', 'Tops & Shirts', 'Western', 'apparel', {
      description: 'Easy tops and shirts for work and weekends.',
      cover: cover('cat-western', 'Woman in a western outfit'),
      onHome: true,
      sizeChart: { note: '', tables: [TOPWEAR] },
    }),
    category('dresses', 'Dresses', 'Western', 'apparel', {
      description: 'From breezy day dresses to evening gowns.',
      cover: cover('cat-dresses', 'Linen dress'),
      onHome: true,
      sizeChart: { note: '', tables: [DRESS] },
    }),
    category('co-ords', 'Co-ord Sets', 'Western', 'apparel', {
      description: 'Matching sets that do the styling for you.',
      cover: cover('cat-co-ords', 'Floral printed co-ord set'),
      onHome: true,
      sizeChart: { note: '', tables: [TOPWEAR, PANT] },
    }),
    category('bottoms', 'Jeans & Trousers', 'Western', 'waist', {
      sizeChart: { note: '', tables: [TROUSER] },
    }),
    category('skirts', 'Skirts', 'Western', 'apparel'),
  ];
  return {
    version: VERSION,
    categories,
    home: seedHome(),
    reels: seedReels(),
    lookbook: seedLookbook(),
    pages: seedPages(),
  };
}

const photo = (key, alt, width = 1200, height = 1600) => ({
  url: `demo:${key}`,
  alt,
  width,
  height,
});

/** The home page banners, as the storefront shows them today (homeContent.js). */
function seedHome() {
  const slide = (id, eyebrow, lines, cta, to, key, alt) => ({
    id,
    eyebrow,
    lines,
    cta,
    to,
    image: photo(key, alt, 1920, 1080),
    mobileImage: null,
    visible: true,
    startsOn: null,
    endsOn: null,
  });
  return {
    slides: [
      slide(
        's1',
        'Festive Edit 2026',
        ['The Silk', 'Story'],
        'Shop sarees',
        '/collections/sarees',
        'hero-saree',
        'Woman in a teal silk saree with temple jewellery',
      ),
      slide(
        's2',
        'Bridal & Occasion',
        ['Wedding', 'Season'],
        'Shop lehengas',
        '/collections/lehengas',
        'hero-lehenga',
        'Woman in a blush pink embroidered lehenga',
      ),
      slide(
        's3',
        'Western Wear',
        ['New', 'Collection'],
        'Shop western wear',
        '/collections/western',
        'hero-western',
        'Woman in an ivory draped gown',
      ),
    ],
    brandLine: {
      eyebrow: 'A silhouette for every story',
      text: 'From the first light of a festive morning to quiet everyday moments, dressed in *tradition* and *ease*.',
    },
    edits: [
      {
        id: 'ethnic',
        eyebrow: 'The Ethnic Edit',
        title: 'Heritage,',
        emphasis: 'reimagined',
        text: 'Silks, zari and rich jewel tones for festivals, weddings and every celebration in between.',
        to: '/collections/ethnic',
        image: photo('edit-ethnic', 'Woman in an ethnic outfit', 1200, 1500),
      },
      {
        id: 'western',
        eyebrow: 'The Western Edit',
        title: 'Effortless',
        emphasis: 'modern',
        text: 'Clean lines and easy silhouettes that move from workdays to weekends.',
        to: '/collections/western',
        image: photo('edit-western', 'Woman in a western outfit', 1200, 1500),
      },
    ],
    story: {
      eyebrow: 'Our story',
      heading: 'Woven with *intention*, worn with grace.',
      text: 'Vastranchal brings together the drape of tradition and the ease of modern dressing. From occasion-ready sarees and lehengas to everyday kurtis and effortless western wear, every piece is chosen by hand for its fabric, fit and finish.',
      cta: 'Discover our story',
      to: '/pages/about',
      image: photo('story', 'Vastranchal studio', 1200, 1500),
    },
  };
}

/**
 * The "Watch & shop" reels, as the storefront shows them today (reelsApi.js).
 * Product ids are those the demo database gives the seed products
 * (p2001 + their place in src/demo/catalog.js); importing that file here
 * would make a circular import.
 */
function seedReels() {
  const reel = (id, clip, caption, productIds, duration = 9) => ({
    id,
    video: { url: `demo:reels/${clip}`, width: 540, height: 960, duration, size: 700_000 },
    poster: { url: `demo:${clip}`, alt: '', width: null, height: null },
    caption,
    instagramUrl: '',
    productIds,
    visible: true,
  });
  return [
    reel('r1', 'hero-saree', 'Temple-border silk, draped for the festive season', [
      'p2003',
      'p2007',
    ]),
    reel('r2', 'hero-lehenga', 'Bridal blush, in motion', ['p2013']),
    reel('r3', 'p3', 'Block print, two ways: workday to weekend', ['p2009', 'p2011']),
    reel('r4', 'hero-western', 'The ivory gown for evening plans', ['p2019']),
    reel('r5', 'p4', 'Linen co-ords for slow summer days', ['p2015', 'p2016']),
    reel('r6', 'p1', 'Plum Kanjivaram, every zari detail', ['p2001']),
  ];
}

/** The dark Lookbook band on the home page, as the storefront shows it today. */
function seedLookbook() {
  const look = (id, title, label, to, key, alt) => ({
    id,
    title,
    label,
    to,
    image: { url: `demo:${key}`, alt, width: null, height: null },
  });
  return {
    visible: true,
    eyebrow: 'The Lookbook · Festive ’26',
    heading: ['The art', 'of *drape*'],
    text: 'Six looks, from bridal blush to easy weekend linen. Each one styled head to toe and ready to shop.',
    looks: [
      look(
        'l1',
        'Blush Bridal',
        'Lehengas',
        '/collections/lehengas',
        'hero-lehenga',
        'Blush pink bridal lehenga',
      ),
      look(
        'l2',
        'Garden Party',
        'Co-ord Sets',
        '/collections/co-ords',
        'cat-co-ords',
        'Floral printed co-ord set',
      ),
      look(
        'l3',
        'Temple Gold',
        'Sarees',
        '/collections/sarees',
        'cat-sarees',
        'Silk saree draped in the traditional style',
      ),
      look(
        'l4',
        'Ivory Evening',
        'Dresses',
        '/collections/dresses',
        'hero-western',
        'Ivory draped evening gown',
      ),
      look(
        'l5',
        'Courtyard Story',
        'Lehengas',
        '/collections/lehengas',
        'cat-lehengas',
        'Embroidered lehenga in a palace doorway',
      ),
      look(
        'l6',
        'Everyday Ease',
        'Kurta Sets',
        '/collections/kurtis',
        'p3',
        'Block print cotton kurta set',
      ),
    ],
  };
}

/** About us, FAQs and policies (see pagesSeed.js). */
const seedPages = () => ({ about: SEED_ABOUT, faq: SEED_FAQ, policies: SEED_POLICIES });

/** Older saved content gains the parts added since, keeping what was edited. */
function upgrade(content) {
  let next = content;
  if (next.version === 1) next = { ...next, version: 2, home: seedHome() };
  if (next.version === 2) next = { ...next, version: 3, reels: seedReels() };
  if (next.version === 3) next = { ...next, version: 4, lookbook: seedLookbook() };
  if (next.version === 4) next = { ...next, version: 5, pages: seedPages() };
  return next;
}

const store = createPersistentStore('vsa:demo-content', null);

/** The demo website content, seeded on first use. */
export function getContent() {
  let content = store.get();
  if (content && content.version < VERSION) {
    content = upgrade(content);
    store.set(content);
  }
  if (!content || content.version !== VERSION) {
    content = seed();
    store.set(content);
  }
  return content;
}

/** Saves a change: updateContent((c) => ({ ...c, categories })). */
export function updateContent(updater) {
  store.set(updater(getContent()));
}
