/**
 * DEMO CATALOG: the starting products of the demo store, matching the
 * storefront's demo products (vastranchalstudio-frontend/src/features/
 * catalog/mockCatalog.js). src/demo/db.js copies them into the demo
 * database, where the admin can then edit them.
 *
 * Photos are written as "demo:p1" (a bundled placeholder photo) so saved
 * data survives rebuilds; uploads are "media:<id>"; real ones will be
 * Cloudinary URLs. <ProductImage> understands all three.
 */
import { SIZE_SETS } from '@/config/catalog';

const FREE_SIZE = SIZE_SETS.free.sizes;
const APPAREL = SIZE_SETS.apparel.sizes;
const LEHENGA = SIZE_SETS.lehenga.sizes;
const WAIST = SIZE_SETS.waist.sizes;

const SAREE_CARE = 'Dry clean only';
const COTTON_CARE = 'Gentle hand wash in cold water, dry in shade';

const p = (slug, name, category, photos, price, mrp, sizes, extra = {}) => ({
  slug,
  name,
  category,
  images: photos.map((key) => ({ url: `demo:${key}`, alt: '' })),
  price,
  mrp,
  sizes,
  colors: extra.colors ?? [],
  badge: extra.badge ?? '',
  bestseller: extra.bestseller ?? false,
  daysAgo: extra.daysAgo ?? 40,
  description:
    extra.description ??
    `${name}, made in small batches by our team. Easy to style and comfortable to wear all day.`,
  specs: extra.specs ?? [],
});

const spec = (label, value) => ({ label, value });

export const SEED_PRODUCTS = [
  p(
    'kanjivaram-silk-saree-plum',
    'Plum Kanjivaram Silk Saree',
    'sarees',
    ['p1', 'edit-ethnic'],
    4299,
    6499,
    FREE_SIZE,
    {
      colors: ['Purple', 'Maroon'],
      badge: 'New',
      bestseller: true,
      daysAgo: 3,
      description:
        'A deep plum Kanjivaram woven with a broad antique-gold zari border and a rich, heavy pallu. Comes with an unstitched blouse piece in matching silk.',
      specs: [
        spec('Saree Fabric', 'Kanjivaram Silk'),
        spec('Saree Length', '5.5 m'),
        spec('Blouse Piece', '0.8 m, unstitched'),
        spec('Occasion', 'Wedding, Festive'),
        spec('Wash Care', SAREE_CARE),
      ],
    },
  ),
  p(
    'banarasi-tissue-saree-rose',
    'Rose Gold Banarasi Tissue Saree',
    'sarees',
    ['p2'],
    3799,
    4999,
    FREE_SIZE,
    {
      colors: ['Rose'],
      daysAgo: 12,
      specs: [spec('Saree Fabric', 'Banarasi Tissue'), spec('Wash Care', SAREE_CARE)],
    },
  ),
  p(
    'temple-border-silk-saree-teal',
    'Teal Temple Border Silk Saree',
    'sarees',
    ['hero-saree'],
    5499,
    7999,
    FREE_SIZE,
    {
      colors: ['Teal'],
      bestseller: true,
      specs: [spec('Saree Fabric', 'Art Silk'), spec('Wash Care', SAREE_CARE)],
    },
  ),
  p('tie-dye-chiffon-saree', 'Tie-Dye Chiffon Saree', 'sarees', ['p7'], 2499, 3299, FREE_SIZE, {
    colors: ['Pink', 'Mustard'],
    badge: 'Sale',
    specs: [spec('Saree Fabric', 'Chiffon')],
  }),
  p('printed-georgette-saree', 'Printed Georgette Saree', 'sarees', ['p8'], 1999, 2799, FREE_SIZE, {
    colors: ['Blue'],
    specs: [spec('Saree Fabric', 'Georgette')],
  }),
  p(
    'bandhani-silk-saree-red',
    'Red Bandhani Silk Saree',
    'sarees',
    ['cat-sarees'],
    3299,
    4699,
    FREE_SIZE,
    {
      colors: ['Red'],
      daysAgo: 20,
    },
  ),
  p(
    'purple-zari-silk-saree',
    'Purple Zari Weave Silk Saree',
    'sarees',
    ['edit-ethnic'],
    6299,
    8999,
    FREE_SIZE,
    {
      colors: ['Purple'],
    },
  ),
  p(
    'ivory-organza-saree',
    'Ivory Embroidered Organza Saree',
    'sarees',
    ['story'],
    4599,
    5999,
    FREE_SIZE,
    {
      colors: ['Ivory'],
      badge: 'New',
      daysAgo: 6,
    },
  ),
  p(
    'block-print-kurta-set-ivory',
    'Ivory Block Print Kurta Pant Set',
    'kurtis',
    ['p3'],
    1899,
    2599,
    APPAREL,
    {
      colors: ['Ivory', 'Blue'],
      bestseller: true,
      specs: [spec('Fabric', 'Cotton'), spec('Wash Care', COTTON_CARE)],
    },
  ),
  p(
    'floral-anarkali-kurta-set-pink',
    'Pink Floral Kurta Pant Dupatta Set',
    'kurtis',
    ['cat-kurta-sets'],
    2299,
    3199,
    APPAREL,
    {
      colors: ['Pink'],
      daysAgo: 9,
      specs: [spec('Fabric', 'Rayon')],
    },
  ),
  p(
    'mul-cotton-straight-kurta',
    'Mul Cotton Straight Kurta',
    'kurtis',
    ['p3'],
    999,
    1499,
    APPAREL,
    {
      colors: ['Ivory'],
      specs: [spec('Fabric', 'Mul Cotton'), spec('Wash Care', COTTON_CARE)],
    },
  ),
  p(
    'embroidered-lehenga-marigold',
    'Marigold Embroidered Lehenga Set',
    'lehengas',
    ['p5'],
    8999,
    12999,
    LEHENGA,
    {
      colors: ['Mustard'],
      daysAgo: 15,
    },
  ),
  p(
    'blush-bridal-lehenga',
    'Blush Sequin Bridal Lehenga',
    'lehengas',
    ['hero-lehenga', 'cat-lehengas'],
    18999,
    24999,
    LEHENGA,
    {
      colors: ['Rose'],
      badge: 'New',
      daysAgo: 2,
    },
  ),
  p(
    'courtyard-velvet-lehenga',
    'Velvet Mirror-Work Lehenga Set',
    'lehengas',
    ['cat-lehengas'],
    14499,
    18999,
    LEHENGA,
    {
      colors: ['Maroon'],
    },
  ),
  p(
    'printed-co-ord-set-aqua',
    'Aqua Printed Linen Co-ord Set',
    'co-ords',
    ['p4'],
    2199,
    2199,
    APPAREL,
    {
      colors: ['Teal'],
      bestseller: true,
      specs: [spec('Fabric', 'Linen blend')],
    },
  ),
  p(
    'floral-co-ord-set-red',
    'Red Floral Resort Co-ord Set',
    'co-ords',
    ['cat-co-ords'],
    2499,
    3299,
    APPAREL,
    {
      colors: ['Red'],
      daysAgo: 25,
    },
  ),
  p('boxy-linen-dress-black', 'Black Boxy Linen Dress', 'dresses', ['p6'], 1699, 2299, APPAREL, {
    colors: ['Black'],
  }),
  p(
    'ruffle-maxi-dress-black',
    'Black Ruffle Maxi Dress',
    'dresses',
    ['cat-dresses'],
    2799,
    3799,
    APPAREL,
    {
      colors: ['Black'],
      daysAgo: 18,
    },
  ),
  p(
    'ivory-draped-evening-gown',
    'Ivory Draped Evening Gown',
    'dresses',
    ['hero-western'],
    5999,
    7499,
    APPAREL,
    {
      colors: ['Ivory'],
      badge: 'New',
      daysAgo: 4,
    },
  ),
  p(
    'oversized-trench-blazer',
    'Camel Oversized Blazer',
    'tops',
    ['cat-western'],
    3499,
    4499,
    APPAREL,
    {
      colors: ['Beige'],
    },
  ),
  p(
    'feather-trim-tuxedo-blazer',
    'Feather Trim Tuxedo Blazer',
    'tops',
    ['edit-western'],
    4299,
    5499,
    APPAREL,
    {
      colors: ['Black'],
    },
  ),
  p(
    'relaxed-wide-leg-trousers',
    'Relaxed Wide-Leg Trousers',
    'bottoms',
    ['cat-western'],
    1599,
    1999,
    WAIST,
    {
      colors: ['Beige', 'Black'],
    },
  ),
];
