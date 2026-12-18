import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * Shoppers' reviews (people who manage products):
 *   GET /admin/reviews?status=&page=        pending first, oldest first
 *   PUT /admin/reviews/:id { status }       approved | rejected | pending
 * Only approved reviews show on the product page and count in its stars.
 */
export const REVIEW_TABS = ['pending', 'approved', 'rejected', ''];

const toReview = (r) => ({ ...r, createdAt: Date.parse(r.createdAt) });

export async function listReviews({ status = 'pending', page = 1 } = {}) {
  const { data } = await apiClient.get('/admin/reviews', { params: { status, page } });
  return { ...data, items: data.items.map(toReview) };
}

export async function setReviewStatus(id, status) {
  const { data } = await apiClient.put(`/admin/reviews/${encodeURIComponent(id)}`, { status });
  return toReview(data);
}

export const reviewKeys = { all: ['reviews'], list: (f) => ['reviews', 'list', f] };

export const useReviews = (filters) =>
  useQuery({
    queryKey: reviewKeys.list(filters),
    queryFn: () => listReviews(filters),
    placeholderData: keepPreviousData,
  });

export function useSetReviewStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => setReviewStatus(id, status),
    onSettled: () => queryClient.invalidateQueries({ queryKey: reviewKeys.all }),
  });
}
