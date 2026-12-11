import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getContent, updateContent } from '@/demo/content';
import { wait, fail } from '@/demo/http';

/**
 * Home page banners. Mirrors the backend:
 *   GET    /admin/home
 *   POST   /admin/home/slides            PUT /admin/home/slides/:id
 *   POST   /admin/home/slides/:id/move   DELETE /admin/home/slides/:id
 *   PUT    /admin/home/brand-line        PUT /admin/home/edits   PUT /admin/home/story
 */
export const MAX_SLIDES = 6;

const today = () => new Date().toISOString().slice(0, 10);

/** Whether a slide shows right now, and why not. */
export function slideState(slide, on = today()) {
  if (!slide.visible) return { live: false, label: 'Off' };
  if (slide.startsOn && on < slide.startsOn) return { live: false, label: 'Starts later' };
  if (slide.endsOn && on > slide.endsOn) return { live: false, label: 'Ended' };
  return { live: true, label: 'Showing' };
}

const liveCount = (slides) => slides.filter((s) => slideState(s).live).length;

/** "/collections/sarees" or "https://…". Anything else is a typo. Shared by every content editor. */
export function checkLink(to, field = 'to', missing = 'LINK_REQUIRED') {
  if (!to) throw fail(422, missing, { field });
  if (!to.startsWith('/') && !/^https:\/\//.test(to)) {
    throw fail(422, 'LINK_FORMAT', { field: field });
  }
}

/** Trimmed text, refused when longer than max. */
export const text = (value, max, field, _label) => {
  const v = (value ?? '').trim();
  if (v.length > max) throw fail(422, 'TEXT_TOO_LONG', { field, params: { max } });
  return v;
};

export async function getHome() {
  await wait(200);
  return getContent().home;
}

function cleanSlide(body) {
  const line1 = text(body.lines?.[0], 24, 'line1', 'the first line');
  const line2 = text(body.lines?.[1], 24, 'line2', 'the second line');
  if (!line1) throw fail(422, 'HEADING_REQUIRED', { field: 'line1' });
  const cta = text(body.cta, 28, 'cta', 'the button text');
  if (!cta) throw fail(422, 'BUTTON_TEXT_REQUIRED', { field: 'cta' });
  checkLink(body.to);
  if (!body.image) throw fail(422, 'DESKTOP_PHOTO_REQUIRED', { field: 'image' });
  if (body.startsOn && body.endsOn && body.endsOn < body.startsOn) {
    throw fail(422, 'END_BEFORE_START', { field: 'endsOn' });
  }
  return {
    eyebrow: text(body.eyebrow, 40, 'eyebrow', 'the small line'),
    lines: [line1, line2],
    cta,
    to: body.to.trim(),
    image: body.image,
    mobileImage: body.mobileImage ?? null,
    visible: Boolean(body.visible),
    startsOn: body.startsOn || null,
    endsOn: body.endsOn || null,
  };
}

export async function saveSlide(id, body) {
  await wait(400);
  const { slides } = getContent().home;
  const clean = cleanSlide(body);
  if (!id && slides.length >= MAX_SLIDES) {
    throw fail(409, 'SLIDES_FULL', { params: { max: MAX_SLIDES } });
  }
  const next = id
    ? slides.map((s) => (s.id === id ? { ...s, ...clean } : s))
    : [...slides, { id: `s${Date.now().toString(36)}`, ...clean }];
  if (id && !slides.some((s) => s.id === id)) throw fail(404, 'SLIDE_NOT_FOUND');
  if (liveCount(next) === 0) {
    throw fail(409, 'SLIDE_NEED_ONE_LIVE', { field: 'visible' });
  }
  updateContent((c) => ({ ...c, home: { ...c.home, slides: next } }));
  return { id: id ?? next.at(-1).id };
}

export async function moveSlide(id, by) {
  await wait(150);
  updateContent((c) => {
    const list = [...c.home.slides];
    const from = list.findIndex((s) => s.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return c;
    [list[from], list[to]] = [list[to], list[from]];
    return { ...c, home: { ...c.home, slides: list } };
  });
}

export async function deleteSlide(id) {
  await wait(250);
  const next = getContent().home.slides.filter((s) => s.id !== id);
  if (liveCount(next) === 0) {
    throw fail(409, 'SLIDE_LAST_LIVE');
  }
  updateContent((c) => ({ ...c, home: { ...c.home, slides: next } }));
}

export async function saveBrandLine(body) {
  await wait(300);
  const line = text(body.text, 180, 'text', 'the sentence');
  if (!line) throw fail(422, 'SENTENCE_REQUIRED', { field: 'text' });
  const brandLine = { eyebrow: text(body.eyebrow, 50, 'eyebrow', 'the small line'), text: line };
  updateContent((c) => ({ ...c, home: { ...c.home, brandLine } }));
}

export async function saveEdits(edits) {
  await wait(400);
  const clean = edits.map((e, i) => {
    const f = (name) => `${i}.${name}`;
    const title = text(e.title, 30, f('title'), 'the heading');
    if (!title) throw fail(422, 'HEADING_REQUIRED', { field: f('title') });
    checkLink(e.to, f('to'));
    if (!e.image) throw fail(422, 'PHOTO_REQUIRED', { field: f('image') });
    return {
      id: e.id,
      eyebrow: text(e.eyebrow, 40, f('eyebrow'), 'the small line'),
      title,
      emphasis: text(e.emphasis, 30, f('emphasis'), 'the highlighted words'),
      text: text(e.text, 160, f('text'), 'the description'),
      to: e.to.trim(),
      image: e.image,
    };
  });
  updateContent((c) => ({ ...c, home: { ...c.home, edits: clean } }));
}

export async function saveStory(body) {
  await wait(400);
  const heading = text(body.heading, 80, 'heading', 'the heading');
  if (!heading) throw fail(422, 'HEADING_REQUIRED', { field: 'heading' });
  const paragraph = text(body.text, 500, 'text', 'the text');
  if (!paragraph) throw fail(422, 'STORY_TEXT_REQUIRED', { field: 'text' });
  checkLink(body.to);
  if (!body.image) throw fail(422, 'PHOTO_REQUIRED', { field: 'image' });
  const story = {
    eyebrow: text(body.eyebrow, 40, 'eyebrow', 'the small line'),
    heading,
    text: paragraph,
    cta: text(body.cta, 28, 'cta', 'the button text') || 'Discover our story',
    to: body.to.trim(),
    image: body.image,
  };
  updateContent((c) => ({ ...c, home: { ...c.home, story } }));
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
