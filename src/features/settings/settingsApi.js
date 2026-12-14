import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { apiClient } from '@/services/api/apiClient';
import { withFieldNames } from '@/services/api/fieldNames';

/**
 * Store settings, from the API:
 *   GET /admin/settings            (any team member: slips and pages need the details)
 *   PUT /admin/settings/:section   (owner only; the server checks and tidies every field)
 * Sections: store, legal, shipping, returns, topBar, customers.
 */
export const SECTIONS = ['store', 'legal', 'shipping', 'returns', 'topBar', 'customers'];

export async function fetchSettings() {
  const { data } = await apiClient.get('/admin/settings');
  return data;
}

/** The form calls the address boxes "line1", "city"…; the API "address.line1". */
export async function saveSettings(section, body) {
  const { data } = await withFieldNames(
    apiClient.put(`/admin/settings/${encodeURIComponent(section)}`, body),
    (field) => field.replace(/^address\./, ''),
  );
  return data;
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

/** The settings outside React (demo sections still read them): cached, fetched once. */
export const loadSettings = () =>
  queryClient.ensureQueryData({ queryKey: settingsKeys.all, queryFn: fetchSettings });

export function useSaveSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ section, body }) => saveSettings(section, body),
    // Customer tags and other screens read these rules too.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
