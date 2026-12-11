import { createPersistentStore } from '@/lib/createPersistentStore';

/**
 * DEMO website content: categories, home banners, reels, lookbook and pages.
 * Seeded to match what the storefront shows today (its src/pages/home/
 * homeContent.js, size charts and policies), so the admin edits exactly what
 * shoppers see. Kept apart from the orders database so editing content never
 * reseeds sales data. The backend stores the same shapes.
 */
const VERSION = 1;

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
  return { version: VERSION, categories };
}

const store = createPersistentStore('vsa:demo-content', null);

/** The demo website content, seeded on first use. */
export function getContent() {
  let content = store.get();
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
