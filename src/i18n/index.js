import i18n from 'i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import { initReactI18next } from 'react-i18next';
import { createPersistentStore } from '@/lib/createPersistentStore';

/**
 * Admin languages. English is the source; every key must also exist in Hindi
 * (`npm run i18n:check` fails otherwise). Text is split into one file per
 * section (namespace), loaded only when that section is opened.
 *
 * Shopper-facing text the admin previews (WhatsApp messages, packing slips,
 * what a coupon says in the bag) stays in English: that is what shoppers see.
 */
export const LANGUAGES = [
  { id: 'en', label: 'English', short: 'EN', locale: 'en-IN' },
  { id: 'hi', label: 'हिन्दी', short: 'हि', locale: 'hi-IN' },
];

// Saved per device for now; the backend will keep it on the team member too.
export const languageStore = createPersistentStore('vsa:language', 'en');

const saved = languageStore.get();
const initial = LANGUAGES.some((l) => l.id === saved) ? saved : 'en';

/** 'en-IN' or 'hi-IN', for dates and numbers. Digits stay 0-9 in both. */
export const currentLocale = () =>
  LANGUAGES.find((l) => l.id === i18n.resolvedLanguage)?.locale ?? 'en-IN';

function applyToDocument(lng) {
  document.documentElement.lang = lng;
}

i18n.on('languageChanged', (lng) => {
  applyToDocument(lng);
  languageStore.set(lng);
});

export const i18nReady = i18n
  .use(resourcesToBackend((lng, ns) => import(`../locales/${lng}/${ns}.json`)))
  .use(initReactI18next)
  .init({
    lng: initial,
    fallbackLng: 'en',
    supportedLngs: LANGUAGES.map((l) => l.id),
    ns: ['common', 'errors'],
    defaultNS: 'common',
    fallbackNS: 'common',
    interpolation: { escapeValue: false }, // React already escapes.
    returnNull: false,
    // In development, any text without words shows as a console error.
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: (lngs, ns, key) => console.error(`Missing text: ${ns}:${key} (${lngs})`),
  })
  .then(() => applyToDocument(initial));

export default i18n;

/**
 * A form check's message: an error code (errors.json), with the numbers or
 * names its words need. errorCode('TEXT_TOO_LONG', { max: 120 }).
 */
export const errorCode = (code, params) => (params ? `${code}|${JSON.stringify(params)}` : code);

/** The same for a refusal from the server, to show it under its field. */
export const apiFieldError = (error) => ({ message: errorCode(error.code, error.params) });

/** A form check's message (from errorCode or a zod schema) in the admin language. */
export function fieldError(fieldState) {
  const message = fieldState?.message;
  if (!message) return undefined;
  const bar = message.indexOf('|');
  const code = bar === -1 ? message : message.slice(0, bar);
  const params = bar === -1 ? {} : JSON.parse(message.slice(bar + 1));
  return i18n.t(`errors:${code}`, { ...params, defaultValue: i18n.t('errors:UNKNOWN_ERROR') });
}
