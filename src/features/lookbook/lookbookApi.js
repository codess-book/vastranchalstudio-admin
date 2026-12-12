import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';
import { lineField, withFieldNames } from '@/services/api/fieldNames';

/**
 * The Lookbook band on the home page, from the API:
 *   GET  /admin/lookbook              PUT    /admin/lookbook (intro words, on/off)
 *   POST /admin/lookbook/looks        PUT    /admin/lookbook/looks/:id
 *   POST /admin/lookbook/looks/:id/move   DELETE /admin/lookbook/looks/:id
 *
 * Lookbook: { visible, eyebrow, heading: [line1, line2], text,
 *             looks: [{ id, title, label, to, image }] }
 * It can only be turned on with at least three looks, and keeps three while on.
 */
export const MIN_LOOKS = 3;
export const MAX_LOOKS = 8;

/** Every second look has a rounded (arched) top on the website. */
export const isArch = (index) => index % 2 === 1;

export async function getLookbook() {
  const { data } = await apiClient.get('/admin/lookbook');
  return data;
}

export async function saveIntro(body) {
  await withFieldNames(
    apiClient.put('/admin/lookbook', {
      visible: Boolean(body.visible),
      eyebrow: body.eyebrow ?? '',
      heading: [body.heading?.[0] ?? '', body.heading?.[1] ?? ''],
      text: body.text ?? '',
    }),
    lineField('heading'),
  );
}

const lookBody = ({ title, label, to, image }) => ({ title, label, to, image: image ?? null });

export async function saveLook(id, body) {
  const { data } = id
    ? await apiClient.put(`/admin/lookbook/looks/${encodeURIComponent(id)}`, lookBody(body))
    : await apiClient.post('/admin/lookbook/looks', lookBody(body));
  return { id: data.id };
}

export async function moveLook(id, by) {
  await apiClient.post(`/admin/lookbook/looks/${encodeURIComponent(id)}/move`, { by });
}

export async function deleteLook(id) {
  await apiClient.delete(`/admin/lookbook/looks/${encodeURIComponent(id)}`);
}

/* ---------- React Query hooks ---------- */

export const lookbookKeys = { all: ['lookbook'] };

export const useLookbook = () => useQuery({ queryKey: lookbookKeys.all, queryFn: getLookbook });

function useLookbookMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: lookbookKeys.all }),
  });
}

export const useSaveIntro = () => useLookbookMutation(saveIntro);
export const useSaveLook = () => useLookbookMutation(({ id, ...body }) => saveLook(id, body));
export const useMoveLook = () => useLookbookMutation(({ id, by }) => moveLook(id, by));
export const useDeleteLook = () => useLookbookMutation((id) => deleteLook(id));
