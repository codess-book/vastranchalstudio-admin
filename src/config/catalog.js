/**
 * Catalog rules shared by the product screens. Keep in step with the
 * storefront (src/features/catalog/mockCatalog.js and src/config/commerce.js)
 * until both read them from the backend.
 */

import { queryClient } from '@/lib/queryClient';

/**
 * The category list comes from the API (Categories page). The admin frame
 * loads it once (useCategories in AdminLayout), so these can read it
 * synchronously for names and rules; screens that show the list use
 * useCategories() so they refresh.
 */
export const allCategories = () => queryClient.getQueryData(['categories', 'list']) ?? [];
export const findCategory = (id) => allCategories().find((c) => c.id === id) ?? null;
/** null when the product has no category (screens show “No category” in the admin language). */
export const categoryLabel = (id) => findCategory(id)?.label ?? null;

/** Ready-made size lists; the team can still add or remove sizes. Names in common:sizeSets. */
export const SIZE_SETS = {
  free: { sizes: ['Free Size'] },
  apparel: { sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  lehenga: { sizes: ['S', 'M', 'L', 'XL'] },
  waist: { sizes: ['26', '28', '30', '32', '34'] },
};

/** The colour dots shoppers filter by. The names are what shoppers see; admin words in common:colours. */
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

/** The small label on the photo's corner, as shoppers see it ('' for none). */
export const BADGES = ['', 'New', 'Sale', 'Limited'];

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
