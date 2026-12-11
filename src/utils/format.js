import i18n, { currentLocale } from '@/i18n';

// Formatters follow the admin language (English or Hindi month names);
// digits stay 0-9 in both. Rebuilt when the language changes.
let formatters;
function fmt() {
  const locale = currentLocale();
  if (formatters?.locale !== locale) {
    formatters = {
      locale,
      inr: new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }),
      compact: new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }),
      count: new Intl.NumberFormat(locale),
    };
  }
  return formatters;
}

/** ₹1,23,456 */
export const formatPrice = (value) => fmt().inr.format(value);

/** ₹1.2L, ₹45K: for chart axes and tight spaces. */
export const formatPriceShort = (value) => `₹${fmt().compact.format(value)}`;

/** 1,234 */
export const formatCount = (value) => fmt().count.format(value);

/**
 * A date in the admin language. Pass a Date, a timestamp or "2026-12-31".
 * formatDate(d) → "4 Dec 2026"; formatDate(d, { day: 'numeric', month: 'short' }) → "4 Dec".
 */
export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const date =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00`)
      : new Date(value);
  return date.toLocaleDateString(currentLocale(), options);
}

/** "10:30 am" */
export const formatTime = (value) =>
  new Date(value).toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit' });

/** "just now", "12 min ago", "3 hr ago", "yesterday", "4 Dec". */
export function timeAgo(ms, now = Date.now()) {
  const minutes = Math.round((now - ms) / 60_000);
  if (minutes < 1) return i18n.t('common:time.justNow');
  if (minutes < 60) return i18n.t('common:time.minutesAgo', { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return i18n.t('common:time.hoursAgo', { count: hours });
  const today = new Date(now).setHours(0, 0, 0, 0);
  if (ms >= today - 86_400_000) return i18n.t('common:time.yesterday');
  return formatDate(ms, { day: 'numeric', month: 'short' });
}

/** 75 → "1:15" (a video's length). */
export const formatDuration = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
