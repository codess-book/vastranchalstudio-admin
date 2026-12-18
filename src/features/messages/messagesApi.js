import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * Messages from the shop's Contact page (people who handle customers):
 *   GET /admin/messages?status=&page=
 *   GET /admin/messages/:number
 *   PUT /admin/messages/:number/status { status: new | replied | closed }
 * Each one is also emailed to the store's email, where "Reply" answers the shopper.
 */
export const MESSAGE_TABS = ['new', 'replied', 'closed', ''];

const ms = (iso) => (iso ? Date.parse(iso) : null);
const toMessage = (m) => ({
  ...m,
  createdAt: ms(m.createdAt),
  handledBy: m.handledBy && { ...m.handledBy, at: ms(m.handledBy.at) },
});

export async function listMessages({ status = 'new', page = 1 } = {}) {
  const { data } = await apiClient.get('/admin/messages', { params: { status, page } });
  return { ...data, items: data.items.map(toMessage) };
}

export async function getMessage(id) {
  const { data } = await apiClient.get(`/admin/messages/${encodeURIComponent(id)}`);
  return toMessage(data);
}

export async function setMessageStatus(id, status) {
  const { data } = await apiClient.put(`/admin/messages/${encodeURIComponent(id)}/status`, {
    status,
  });
  return toMessage(data);
}

export const messageKeys = {
  all: ['messages'],
  list: (filters) => ['messages', 'list', filters],
  detail: (id) => ['messages', 'detail', id],
};

export const useMessages = (filters) =>
  useQuery({
    queryKey: messageKeys.list(filters),
    queryFn: () => listMessages(filters),
    placeholderData: keepPreviousData,
  });

export const useMessage = (id) =>
  useQuery({
    queryKey: messageKeys.detail(id),
    queryFn: () => getMessage(id),
    enabled: Boolean(id),
    retry: (count, error) => error?.status !== 404 && count < 2,
  });

export function useSetMessageStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => setMessageStatus(id, status),
    onSuccess: (data) => {
      queryClient.setQueryData(messageKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: messageKeys.all });
    },
  });
}
