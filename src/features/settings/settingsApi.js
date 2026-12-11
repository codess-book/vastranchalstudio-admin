import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { INDIAN_STATES } from '@/config/indianStates';
import { PERMISSIONS as P } from '@/config/permissions';
import { requirePermission, wait, fail } from '@/demo/http';
import { getSettings, updateSettings } from '@/demo/settings';

/**
 * Store settings. Mirrors the backend:
 *   GET /admin/settings            (any team member: slips and pages need the details)
 *   PUT /admin/settings/:section   (owner only)
 * Sections: store, legal, shipping, returns, topBar, customers.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Refuses one field of the form. */
const refuse = (field, code, params) => {
  throw fail(422, code, { field, params });
};

const str = (value, max, field, _label) => {
  const v = String(value ?? '').trim();
  if (v.length > max) refuse(field, 'TEXT_TOO_LONG', { max });
  return v;
};

/** "+91 91311 98203" → "9131198203"; anything but 10 digits is refused. */
function mobile(value, field, required = true) {
  const digits = String(value ?? '')
    .replace(/\D/g, '')
    .replace(/^(91|0)(?=\d{10}$)/, '');
  if (!digits && !required) return '';
  if (!/^[6-9]\d{9}$/.test(digits)) refuse(field, 'PHONE_FORMAT');
  return digits;
}

function email(value, field) {
  const v = String(value ?? '')
    .trim()
    .toLowerCase();
  if (v && !EMAIL.test(v)) refuse(field, 'EMAIL_FORMAT');
  return v;
}

/** A whole number between min and max. */
function whole(value, min, max, field, _label) {
  const n = Number(value);
  if (value === '' || !Number.isInteger(n)) refuse(field, 'NUMBER_WHOLE');
  if (n < min || n > max) refuse(field, 'NUMBER_BETWEEN', { min, max });
  return n;
}

/** "3–7" or "5": days shown to shoppers. */
function dayRange(value, field) {
  const v = String(value ?? '')
    .trim()
    .replace(/\s*(-|to|–)\s*/, '–');
  if (!/^\d{1,2}(–\d{1,2})?$/.test(v)) refuse(field, 'DAYS_FORMAT');
  const [a, b] = v.split('–').map(Number);
  if (b !== undefined && b < a) refuse(field, 'DAYS_ORDER');
  return v;
}

const CLEAN = {
  store(b) {
    const name = str(b.name, 60, 'name', 'the name');
    if (!name) refuse('name', 'STORE_NAME_REQUIRED');
    const website = str(b.website, 80, 'website', 'the address')
      .replace(/^https?:\/\//, '')
      .replace(/\/+$/, '')
      .toLowerCase();
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(website)) {
      refuse('website', 'WEBSITE_FORMAT');
    }
    const instagram = str(b.instagram, 120, 'instagram', 'the handle')
      .replace(/^https?:\/\/(www\.)?instagram\.com\//, '')
      .replace(/^@/, '')
      .replace(/\/.*$/, '');
    if (instagram && !/^[a-zA-Z0-9._]{1,30}$/.test(instagram)) {
      refuse('instagram', 'INSTAGRAM_HANDLE');
    }
    return {
      name,
      website,
      phone: mobile(b.phone, 'phone'),
      whatsapp: mobile(b.whatsapp, 'whatsapp'),
      email: email(b.email, 'email'),
      instagram,
      supportHours: str(b.supportHours, 60, 'supportHours', 'the hours'),
    };
  },

  legal(b) {
    const businessName = str(b.businessName, 100, 'businessName', 'the name');
    if (!businessName) refuse('businessName', 'BUSINESS_NAME_REQUIRED');
    const gstin = str(b.gstin, 15, 'gstin', 'the GSTIN').toUpperCase();
    if (gstin && !GSTIN.test(gstin)) {
      refuse('gstin', 'GSTIN_FORMAT');
    }
    const a = b.address ?? {};
    const address = {
      line1: str(a.line1, 100, 'line1', 'the address'),
      line2: str(a.line2, 100, 'line2', 'the address'),
      city: str(a.city, 50, 'city', 'the city'),
      state: a.state ?? '',
      pincode: String(a.pincode ?? '').trim(),
    };
    if (address.state && !INDIAN_STATES.includes(address.state)) refuse('state', 'STATE_REQUIRED');
    if (address.pincode && !/^[1-9]\d{5}$/.test(address.pincode)) {
      refuse('pincode', 'PINCODE_FORMAT');
    }
    const started = Object.values(address).some(Boolean);
    if (started) {
      if (!address.line1) refuse('line1', 'ADDRESS_LINE_REQUIRED');
      if (!address.city) refuse('city', 'CITY_REQUIRED');
      if (!address.state) refuse('state', 'STATE_REQUIRED');
      if (!address.pincode) refuse('pincode', 'PINCODE_REQUIRED');
    }
    if (gstin && address.state) {
      // The first two digits of a GSTIN are the state's GST code.
      const code = STATE_CODES[address.state];
      if (code && gstin.slice(0, 2) !== code) {
        refuse('gstin', 'GSTIN_STATE', { state: address.state, code });
      }
    }
    return {
      businessName,
      gstin,
      address,
      grievanceName: str(b.grievanceName, 60, 'grievanceName', 'the name'),
      grievanceEmail: email(b.grievanceEmail, 'grievanceEmail'),
    };
  },

  shipping(b) {
    return {
      freeShippingMin: whole(b.freeShippingMin, 0, 100_000, 'freeShippingMin', 'the amount'),
      shippingFee: whole(b.shippingFee, 0, 1000, 'shippingFee', 'the delivery charge'),
      codEnabled: Boolean(b.codEnabled),
      codLimit: whole(b.codLimit, 500, 100_000, 'codLimit', 'the COD limit'),
      dispatchHours: whole(b.dispatchHours, 1, 168, 'dispatchHours', 'the hours'),
      deliveryDays: dayRange(b.deliveryDays, 'deliveryDays'),
    };
  },

  returns(b) {
    return {
      returnDays: whole(b.returnDays, 1, 30, 'returnDays', 'the days'),
      exchanges: Boolean(b.exchanges),
      refundDays: dayRange(b.refundDays, 'refundDays'),
    };
  },

  topBar(b) {
    const messages = (b.messages ?? []).map((m, i) => str(m, 60, `messages.${i}`, 'each message'));
    const empty = messages.findIndex((m) => !m);
    if (empty >= 0) refuse(`messages.${empty}`, 'TOPBAR_MESSAGE_EMPTY');
    if (messages.length === 0) refuse('messages', 'TOPBAR_MESSAGE_REQUIRED');
    if (messages.length > 4) refuse('messages', 'TOPBAR_MESSAGES_MAX', { max: 4 });
    return { messages };
  },

  customers(b) {
    return { topSpend: whole(b.topSpend, 1000, 10_00_000, 'topSpend', 'the amount') };
  },
};

/** First two digits of a GSTIN, by state (GST state codes). */
const STATE_CODES = {
  'Jammu and Kashmir': '01',
  'Himachal Pradesh': '02',
  Punjab: '03',
  Chandigarh: '04',
  Uttarakhand: '05',
  Haryana: '06',
  Delhi: '07',
  Rajasthan: '08',
  'Uttar Pradesh': '09',
  Bihar: '10',
  Sikkim: '11',
  'Arunachal Pradesh': '12',
  Nagaland: '13',
  Manipur: '14',
  Mizoram: '15',
  Tripura: '16',
  Meghalaya: '17',
  Assam: '18',
  'West Bengal': '19',
  Jharkhand: '20',
  Odisha: '21',
  Chhattisgarh: '22',
  'Madhya Pradesh': '23',
  Gujarat: '24',
  'Dadra and Nagar Haveli and Daman and Diu': '26',
  Maharashtra: '27',
  Karnataka: '29',
  Goa: '30',
  Lakshadweep: '31',
  Kerala: '32',
  'Tamil Nadu': '33',
  Puducherry: '34',
  'Andaman and Nicobar Islands': '35',
  Telangana: '36',
  'Andhra Pradesh': '37',
  Ladakh: '38',
};

export const SECTIONS = Object.keys(CLEAN);

export async function fetchSettings() {
  await wait(150);
  const { version: _version, ...settings } = getSettings();
  return settings;
}

export async function saveSettings(section, body) {
  await wait(350);
  requirePermission(P.SETTINGS, 'SETTINGS_OWNER_ONLY');
  if (!CLEAN[section]) throw fail(404, 'SETTINGS_SECTION_UNKNOWN');
  const clean = CLEAN[section](body);
  updateSettings((s) => ({ ...s, [section]: clean }));
  return clean;
}

/** What's still missing before the store can go live (shown on the settings page). */
export function missingForLaunch(settings) {
  const { store, legal } = settings;
  return [
    !store.email && { section: 'store', label: 'Support email' },
    !legal.address.line1 && { section: 'legal', label: 'Business address' },
    !legal.gstin && { section: 'legal', label: 'GSTIN' },
    !(legal.grievanceName && legal.grievanceEmail) && {
      section: 'legal',
      label: 'Grievance officer',
    },
  ].filter(Boolean);
}

/** "9131198203" → "+91 91311 98203". */
export const formatPhone = (digits) =>
  digits ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : '';

/* ---------- React Query hooks ---------- */

export const settingsKeys = { all: ['settings'] };

export const useSettings = () =>
  useQuery({ queryKey: settingsKeys.all, queryFn: fetchSettings, staleTime: 5 * 60_000 });

export function useSaveSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ section, body }) => saveSettings(section, body),
    // Customer tags and other screens read these rules too.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
