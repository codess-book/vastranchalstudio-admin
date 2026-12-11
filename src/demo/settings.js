import { createPersistentStore } from '@/lib/createPersistentStore';

/**
 * DEMO store settings: business details, shipping and COD, returns, the top
 * bar and customer rules. Seeded with what the storefront uses today
 * (its config/site.js and config/commerce.js). The backend keeps one
 * settings document of the same shape; the storefront, checkout, policy
 * pages and packing slips all read it.
 */
const VERSION = 1;

function seed() {
  return {
    version: VERSION,
    store: {
      name: 'Vastranchal Studio',
      website: 'vastranchalstudio.com',
      phone: '9131198203',
      whatsapp: '9131198203',
      email: '',
      instagram: 'vastranchal.stodio',
      supportHours: 'Mon to Sat, 10 am to 7 pm',
    },
    legal: {
      businessName: 'Vastranchal Studio',
      gstin: '',
      address: { line1: '', line2: '', city: '', state: '', pincode: '' },
      grievanceName: '',
      grievanceEmail: '',
    },
    shipping: {
      freeShippingMin: 999,
      shippingFee: 79,
      codEnabled: true,
      codLimit: 10_000,
      dispatchHours: 24,
      deliveryDays: '3–7',
    },
    returns: {
      returnDays: 7,
      exchanges: true,
      refundDays: '5–7',
    },
    topBar: {
      messages: ['Cash on Delivery available', '100% secure payments'],
    },
    customers: {
      topSpend: 30_000,
    },
  };
}

const store = createPersistentStore('vsa:demo-settings', null);

export function getSettings() {
  let settings = store.get();
  if (!settings || settings.version !== VERSION) {
    settings = seed();
    store.set(settings);
  }
  return settings;
}

export function updateSettings(updater) {
  store.set(updater(getSettings()));
}
