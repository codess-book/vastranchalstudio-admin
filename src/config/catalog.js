/**
 * Catalog rules shared by the product screens. Keep in step with the
 * storefront (src/features/catalog/mockCatalog.js and src/config/commerce.js)
 * until both read them from the backend.
 */

/** Categories as the storefront menu groups them. Managed in step 6 (Categories). */
export const CATEGORIES = {
  sarees: { label: 'Sarees', group: 'Ethnic', sizeSet: 'free' },
  kurtis: { label: 'Kurtis & Kurta Sets', group: 'Ethnic', sizeSet: 'apparel' },
  suits: { label: 'Suits & Salwar', group: 'Ethnic', sizeSet: 'apparel' },
  lehengas: { label: 'Lehengas', group: 'Ethnic', sizeSet: 'lehenga' },
  dupattas: { label: 'Dupattas', group: 'Ethnic', sizeSet: 'free' },
  tops: { label: 'Tops & Shirts', group: 'Western', sizeSet: 'apparel' },
  dresses: { label: 'Dresses', group: 'Western', sizeSet: 'apparel' },
  'co-ords': { label: 'Co-ord Sets', group: 'Western', sizeSet: 'apparel' },
  bottoms: { label: 'Jeans & Trousers', group: 'Western', sizeSet: 'waist' },
  skirts: { label: 'Skirts', group: 'Western', sizeSet: 'apparel' },
};

export const categoryLabel = (id) => CATEGORIES[id]?.label ?? 'No category';

/** Ready-made size lists; the team can still add or remove sizes. */
export const SIZE_SETS = {
  free: { label: 'One size (Free Size)', sizes: ['Free Size'] },
  apparel: { label: 'XS to XXL', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  lehenga: { label: 'S to XL', sizes: ['S', 'M', 'L', 'XL'] },
  waist: { label: 'Waist 26 to 34', sizes: ['26', '28', '30', '32', '34'] },
};

/** The colour dots shoppers filter by. */
export const COLORS = {
  Maroon: '#7b1e2b',
  Red: '#b8322f',
  Pink: '#d9668f',
  Rose: '#d8a1a8',
  Purple: '#6b3b78',
  Blue: '#2f4f86',
  Teal: '#1f6f6b',
  Green: '#4c6b3c',
  Mustard: '#cf9b2e',
  Beige: '#cdb79e',
  Ivory: '#efe5d2',
  Black: '#1d1a1a',
};

/** The small label on the photo's corner. */
export const BADGES = [
  { id: '', label: 'None' },
  { id: 'New', label: 'New' },
  { id: 'Sale', label: 'Sale' },
  { id: 'Limited', label: 'Limited' },
];

/** Suggested "Product details" rows per category; any other row can be added. */
export const SPEC_SUGGESTIONS = {
  sarees: [
    'Saree Fabric',
    'Blouse Fabric',
    'Saree Length',
    'Blouse Piece',
    'Weave / Pattern',
    'Occasion',
    'Wash Care',
  ],
  lehengas: ['Lehenga Fabric', 'Blouse Fabric', 'Dupatta Fabric', 'Work', 'Occasion', 'Wash Care'],
  default: ['Fabric', 'Fit', 'Length', 'Sleeves', 'Neck', 'Occasion', 'Wash Care'],
};

/** Stock at or under this shows as "running low". */
export const LOW_STOCK = 2;

/**
 * GST on apparel (rates from 22 Sep 2025): 5% up to ₹2,500 a piece, 18%
 * above. Prices on the site include GST.
 * TODO(client's CA): confirm the rates and HSN codes before launch.
 */
export const GST = { lowRate: 0.05, highRate: 0.18, threshold: 2500 };
export const gstRateFor = (price) => (price > GST.threshold ? GST.highRate : GST.lowRate);

/** Photos: what the storefront shows, and what fits it best. */
export const PHOTO_RULES = {
  max: 6,
  maxMb: 10,
  types: ['image/jpeg', 'image/png', 'image/webp'],
  bestSize: '1200 × 1600 px',
  ratio: 3 / 4,
  minWidth: 900,
};

/** Storefront rules (frontend src/features/catalog/catalogApi.js). */
export const NEW_WITHIN_DAYS = 30; // "New arrivals" shows products added in the last 30 days
export const SALE_MIN_OFF = 20; // "Sale" page shows products at least 20% off MRP
export const discountPercent = (price, mrp) =>
  mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
