import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';
import { withFieldNames } from '@/services/api/fieldNames';

/**
 * About us, FAQs and the policy pages, from the API:
 *   GET /admin/pages                 PUT /admin/pages/about
 *   PUT /admin/pages/faq             PUT /admin/pages/policies/:slug
 *
 * Until the team saves a page, the server sends its starting wording.
 * Misspelled {fill-ins} are refused there (FILL_IN_UNKNOWN).
 */

/** The policy pages, in the order the storefront lists them. */
export const POLICY_PAGES = [
  { slug: 'shipping', label: 'Shipping', what: 'Delivery charges, times, tracking and COD.' },
  {
    slug: 'returns',
    label: 'Returns & exchange',
    what: 'The return window, conditions and how refunds work.',
  },
  {
    slug: 'cancellation',
    label: 'Cancellation & refunds',
    what: 'Cancelling before shipping and refund times.',
  },
  { slug: 'privacy', label: 'Privacy', what: 'What customer data you keep and why.' },
  { slug: 'terms', label: 'Terms & conditions', what: 'The rules for using the store.' },
];

export async function getPages() {
  const { data } = await apiClient.get('/admin/pages');
  return data;
}

export async function saveAbout(body) {
  const { eyebrow, heading, text, image, values, closing } = body;
  const { data } = await apiClient.put('/admin/pages/about', {
    eyebrow,
    heading,
    text,
    image: image ?? null,
    values: values ?? [],
    closing,
  });
  return data;
}

/** The form calls a question "2.0.q" (topic 2, question 0); the API "2.items.0.q". */
export async function saveFaq(topics) {
  const { data } = await withFieldNames(apiClient.put('/admin/pages/faq', topics), (field) =>
    field.replace(/^(\d+)\.items\./, '$1.'),
  );
  return data;
}

/** The form calls a part's box "1.text"; the API "sections.1.text". */
export async function savePolicy(slug, body) {
  const { title, emphasis, intro, sections } = body;
  const { data } = await withFieldNames(
    apiClient.put(`/admin/pages/policies/${encodeURIComponent(slug)}`, {
      title,
      emphasis,
      intro,
      sections,
    }),
    (field) => field.replace(/^sections\./, ''),
  );
  return data;
}

/* ---------- React Query hooks ---------- */

export const pageKeys = { all: ['pages'] };

export const usePages = () => useQuery({ queryKey: pageKeys.all, queryFn: getPages });

function usePagesMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pageKeys.all }),
  });
}

export const useSaveAbout = () => usePagesMutation(saveAbout);
export const useSaveFaq = () => usePagesMutation(saveFaq);
export const useSavePolicy = () => usePagesMutation(({ slug, ...body }) => savePolicy(slug, body));
