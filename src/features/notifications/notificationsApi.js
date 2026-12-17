import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * The bell: GET /admin/notifications (newest 30 + how many are unread for me)
 * POST /admin/notifications/read { ids? } (none: all of mine) and
 * POST /admin/notifications/dismiss { ids? } (clears them from my list only).
 * Checked every 30 seconds, also while the tab is in the background, so a
 * new order is noticed even when the team is on another tab.
 */
export const POLL_MS = 30_000;
export const notificationKeys = { all: ['notifications'] };

const toItem = (n) => ({ ...n, createdAt: Date.parse(n.createdAt) });

export async function fetchNotifications() {
  const { data } = await apiClient.get('/admin/notifications');
  return { ...data, items: data.items.map(toItem) };
}

export async function markNotificationsRead(ids) {
  const { data } = await apiClient.post('/admin/notifications/read', ids ? { ids } : {});
  return { ...data, items: data.items.map(toItem) };
}

export async function dismissNotifications(ids) {
  const { data } = await apiClient.post('/admin/notifications/dismiss', ids ? { ids } : {});
  return { ...data, items: data.items.map(toItem) };
}

export const useNotifications = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: notificationKeys.all,
    queryFn: fetchNotifications,
    enabled,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: true,
    // A missed check is fine: the next one comes in 30 seconds.
    retry: false,
  });

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: (data) => queryClient.setQueryData(notificationKeys.all, data),
  });
}

export function useDismiss() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: dismissNotifications,
    onSuccess: (data) => queryClient.setQueryData(notificationKeys.all, data),
  });
}
