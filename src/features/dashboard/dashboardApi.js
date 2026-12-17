import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * Dashboard numbers: GET /admin/dashboard?range=7d. The server sums them in
 * India time; sales, average order and category money come only for people
 * who may see sales (the page hides those cards for everyone else).
 */

/** Big cash-on-delivery orders worth a quick confirmation call (same as the server). */
export const COD_CALL_ABOVE = 5000;

/** Date ranges; their words are dashboard:ranges.<id> and dashboard:compare.<id>. */
export const RANGES = ['today', '7d', '30d', '90d'];

const ms = (iso) => (iso ? Date.parse(iso) : null);

export async function fetchDashboard(range) {
  const { data } = await apiClient.get('/admin/dashboard', { params: { range } });
  return {
    ...data,
    series: data.series.map((b) => ({ ...b, start: ms(b.start), end: ms(b.end) })),
    // Category names as they were when each order was placed (the store's own words).
    recentOrders: data.recentOrders.map((o) => ({ ...o, placedAt: ms(o.placedAt) })),
    generatedAt: ms(data.generatedAt),
  };
}

export function useDashboard(range) {
  return useQuery({
    queryKey: ['dashboard', range],
    queryFn: () => fetchDashboard(range),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}
