import { gstRateFor } from '@/config/catalog';

/**
 * The price helper on the product page: from "how much I want to keep for
 * one piece" to the selling price, using the costs in Settings → Price helper
 * (backend config/settings.js `pricing`):
 *
 *   price = what the customer pays (GST included)
 *   keep  = price − Razorpay fee − GST (only if the store has a GSTIN)
 *               − shipping − packing
 *
 * GST on clothes depends on the price itself (5% up to ₹2,500 a piece, 18%
 * above), so the price is worked out twice to settle the rate. The delivery
 * charge some customers pay and the COD charge are left out on purpose: the
 * helper plans for the worst case (free delivery, paid online).
 */
export const DEFAULT_PRICING = Object.freeze({
  gatewayPercent: 2.36,
  shipCost: 70,
  packCost: 20,
  roundTo: '49',
});

/** Where each rupee of `price` goes, for one piece. */
export function breakdown(price, pricing = DEFAULT_PRICING, { gst = false } = {}) {
  const fee = Math.round((price * pricing.gatewayPercent) / 100);
  const rate = gstRateFor(price);
  const tax = gst ? Math.round(price - price / (1 + rate)) : 0;
  const keep = price - fee - tax - pricing.shipCost - pricing.packCost;
  return {
    price,
    fee,
    tax,
    rate,
    ship: pricing.shipCost,
    pack: pricing.packCost,
    keep,
  };
}

/** Up to the next price ending in 99 (₹1,699), 49 or 99 (₹1,649), or the rupee. */
export function roundUp(value, roundTo) {
  const n = Math.ceil(value);
  if (roundTo === '99') return Math.ceil((n + 1) / 100) * 100 - 1;
  if (roundTo === '49') return Math.ceil((n + 1) / 50) * 50 - 1;
  return n;
}

/** The lowest nice price that still leaves `keep` for one piece. */
export function suggestPrice(keep, pricing = DEFAULT_PRICING, { gst = false } = {}) {
  if (!Number.isFinite(keep) || keep <= 0) return null;
  const share = 1 - pricing.gatewayPercent / 100;
  const base = (keep + pricing.shipCost + pricing.packCost) / share;
  let price = base;
  if (gst) {
    // The rate depends on the price: settle it, then check once more.
    for (let i = 0; i < 3; i += 1) price = base * (1 + gstRateFor(price));
  }
  let rounded = roundUp(price, pricing.roundTo);
  // Rounding of the fee or tax can leave a rupee short: step up to the next price.
  while (breakdown(rounded, pricing, { gst }).keep < keep) {
    rounded = roundUp(rounded + 1, pricing.roundTo);
  }
  return rounded;
}
