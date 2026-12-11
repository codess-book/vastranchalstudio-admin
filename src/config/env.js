/**
 * Single source of truth for environment configuration.
 * Fails fast at startup if a required variable is missing, instead of
 * failing later with a confusing network error.
 *
 * Only VITE_* variables reach the browser bundle: never put secrets here.
 */
const required = ['VITE_APP_NAME', 'VITE_APP_ENV', 'VITE_API_BASE_URL', 'VITE_STOREFRONT_URL'];

const missing = required.filter((key) => !import.meta.env[key]);
if (missing.length > 0) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

export const env = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME,
  appEnv: import.meta.env.VITE_APP_ENV,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  /** The customer-facing store, for "View store" and product links. */
  storefrontUrl: import.meta.env.VITE_STOREFRONT_URL.replace(/\/$/, ''),
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
});
