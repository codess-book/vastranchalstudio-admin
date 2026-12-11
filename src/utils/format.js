const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const count = new Intl.NumberFormat('en-IN');

/** ₹1,23,456 */
export const formatPrice = (value) => inr.format(value);

/** ₹1.2L, ₹45K: for chart axes and tight spaces. */
export const formatPriceShort = (value) => `₹${compact.format(value)}`;

/** 1,234 */
export const formatCount = (value) => count.format(value);

/** "just now", "12 min ago", "3 hr ago", "yesterday", "4 Dec". */
export function timeAgo(ms, now = Date.now()) {
  const minutes = Math.round((now - ms) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const today = new Date(now).setHours(0, 0, 0, 0);
  if (ms >= today - 86_400_000) return 'yesterday';
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** 75 → "1:15" (a video's length). */
export const formatDuration = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
