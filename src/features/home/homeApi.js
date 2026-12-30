import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';
import { lineField, withFieldNames } from '@/services/api/fieldNames';

/**
 * Home page banners, from the API:
 *   GET    /admin/home
 *   POST   /admin/home/slides            PUT /admin/home/slides/:id
 *   POST   /admin/home/slides/:id/move   DELETE /admin/home/slides/:id
 *   PUT    /admin/home/brand-line        PUT /admin/home/edits   PUT /admin/home/story
 *
 * Home: { slides: [{ id, eyebrow, lines: [l1, l2], cta, to, image,
 *   mobileImage, visible, startsOn, endsOn }], brandLine: { eyebrow, text, photos },
 *   edits: [{ id, eyebrow, title, emphasis, text, to, image }],
 *   story: { eyebrow, heading, text, cta, to, image } }
 * The server checks every rule (one slide must always show, at most six…).
 */
export const MAX_SLIDES = 6;

/** Today in India, as "2026-12-25": slide dates are Indian calendar days, as on the server. */
const today = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Whether a slide shows right now, and why not. */
export function slideState(slide, on = today()) {
  // Words in banners:state.<id>.
  if (!slide.visible) return { id: 'off', live: false };
  if (slide.startsOn && on < slide.startsOn) return { id: 'scheduled', live: false };
  if (slide.endsOn && on > slide.endsOn) return { id: 'ended', live: false };
  return { id: 'live', live: true };
}

export async function getHome() {
  const { data } = await apiClient.get('/admin/home');
  return data;
}

const slideBody = (s) => ({
  eyebrow: s.eyebrow ?? '',
  lines: [s.lines?.[0] ?? '', s.lines?.[1] ?? ''],
  cta: s.cta ?? '',
  to: s.to ?? '',
  image: s.image ?? null,
  mobileImage: s.mobileImage ?? null,
  visible: Boolean(s.visible),
  startsOn: s.startsOn || null,
  endsOn: s.endsOn || null,
});

const slideFields = lineField('lines');

export async function saveSlide(id, body) {
  const request = id
    ? apiClient.put(`/admin/home/slides/${encodeURIComponent(id)}`, slideBody(body))
    : apiClient.post('/admin/home/slides', slideBody(body));
  const { data } = await withFieldNames(request, slideFields);
  return { id: data.id };
}

export async function moveSlide(id, by) {
  await apiClient.post(`/admin/home/slides/${encodeURIComponent(id)}/move`, { by });
}

export async function deleteSlide(id) {
  await apiClient.delete(`/admin/home/slides/${encodeURIComponent(id)}`);
}

export async function saveBrandLine(body) {
  await apiClient.put('/admin/home/brand-line', {
    eyebrow: body.eyebrow ?? '',
    text: body.text,
    photos: (body.photos ?? []).filter(Boolean),
  });
}

export async function saveBags({ visible, eyebrow, heading, text }) {
  await apiClient.put('/admin/home/bags', { visible, eyebrow, heading, text });
}

export async function saveEdits(edits) {
  await apiClient.put(
    '/admin/home/edits',
    edits.map(({ id, eyebrow, title, emphasis, text, to, image }) => ({
      id,
      eyebrow,
      title,
      emphasis,
      text,
      to,
      image: image ?? null,
    })),
  );
}

export async function saveStory(body) {
  const { eyebrow, heading, text, cta, to, image } = body;
  await apiClient.put('/admin/home/story', {
    eyebrow,
    heading,
    text,
    cta,
    to,
    image: image ?? null,
  });
}

/* ---------- React Query hooks ---------- */

export const homeKeys = { all: ['home'] };

export const useHome = () => useQuery({ queryKey: homeKeys.all, queryFn: getHome });

function useHomeMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: homeKeys.all }),
  });
}

export const useSaveSlide = () => useHomeMutation(({ id, ...body }) => saveSlide(id, body));
export const useMoveSlide = () => useHomeMutation(({ id, by }) => moveSlide(id, by));
export const useDeleteSlide = () => useHomeMutation((id) => deleteSlide(id));
export const useSaveBrandLine = () => useHomeMutation(saveBrandLine);
export const useSaveEdits = () => useHomeMutation(saveEdits);
export const useSaveStory = () => useHomeMutation(saveStory);
export const useSaveBags = () => useHomeMutation(saveBags);
