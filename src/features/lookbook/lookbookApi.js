import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getContent, updateContent } from '@/demo/content';
import { checkLink, text } from '@/features/home/homeApi';
import { ApiError, wait } from '@/demo/http';

/**
 * The Lookbook band on the home page. Mirrors the backend:
 *   GET  /admin/lookbook              PUT    /admin/lookbook (intro words, on/off)
 *   POST /admin/lookbook/looks        PUT    /admin/lookbook/looks/:id
 *   POST /admin/lookbook/looks/:id/move   DELETE /admin/lookbook/looks/:id
 *
 * Lookbook: { visible, eyebrow, heading: [line1, line2], text,
 *             looks: [{ id, title, label, to, image }] }
 */
export const MIN_LOOKS = 3;
export const MAX_LOOKS = 8;

/** Every second look has a rounded (arched) top on the website. */
export const isArch = (index) => index % 2 === 1;

export async function getLookbook() {
  await wait(200);
  return getContent().lookbook;
}

export async function saveIntro(body) {
  await wait(350);
  const line1 = text(body.heading?.[0], 24, 'line1', 'the first line');
  if (!line1) throw new ApiError(422, 'Write the heading.', 'line1');
  const intro = {
    visible: Boolean(body.visible),
    eyebrow: text(body.eyebrow, 40, 'eyebrow', 'the small line'),
    heading: [line1, text(body.heading?.[1], 24, 'line2', 'the second line')],
    text: text(body.text, 200, 'text', 'the description'),
  };
  updateContent((c) => ({ ...c, lookbook: { ...c.lookbook, ...intro } }));
}

function cleanLook(body) {
  const title = text(body.title, 24, 'title', 'the name');
  if (!title) throw new ApiError(422, 'Give the look a name, like “Blush Bridal”.', 'title');
  checkLink(body.to, 'to', 'Choose what the look opens: a category or a product.');
  if (!body.image) throw new ApiError(422, 'Add the photo.', 'image');
  return {
    title,
    label: text(body.label, 24, 'label', 'the small line'),
    to: body.to.trim(),
    image: body.image,
  };
}

export async function saveLook(id, body) {
  await wait(400);
  const { looks } = getContent().lookbook;
  const clean = cleanLook(body);
  if (!id && looks.length >= MAX_LOOKS) {
    throw new ApiError(409, `The Lookbook holds up to ${MAX_LOOKS} looks. Delete one first.`);
  }
  if (id && !looks.some((l) => l.id === id)) throw new ApiError(404, 'This look doesn’t exist.');
  const next = id
    ? looks.map((l) => (l.id === id ? { ...l, ...clean } : l))
    : [...looks, { id: `l${Date.now().toString(36)}`, ...clean }];
  updateContent((c) => ({ ...c, lookbook: { ...c.lookbook, looks: next } }));
  return { id: id ?? next.at(-1).id };
}

export async function moveLook(id, by) {
  await wait(150);
  updateContent((c) => {
    const list = [...c.lookbook.looks];
    const from = list.findIndex((l) => l.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return c;
    [list[from], list[to]] = [list[to], list[from]];
    return { ...c, lookbook: { ...c.lookbook, looks: list } };
  });
}

export async function deleteLook(id) {
  await wait(250);
  const { looks } = getContent().lookbook;
  if (looks.length <= MIN_LOOKS) {
    throw new ApiError(
      409,
      `The Lookbook needs at least ${MIN_LOOKS} looks. Add another first, or turn the whole Lookbook off.`,
    );
  }
  updateContent((c) => ({
    ...c,
    lookbook: { ...c.lookbook, looks: c.lookbook.looks.filter((l) => l.id !== id) },
  }));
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
