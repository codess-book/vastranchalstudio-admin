import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getContent, updateContent } from '@/demo/content';
import { ApiError, wait } from '@/demo/http';
import { unknownFillIns } from '@/features/pages/pageText';

/**
 * About us, FAQs and the policy pages. Mirrors the backend:
 *   GET /admin/pages                 PUT /admin/pages/about
 *   PUT /admin/pages/faq             PUT /admin/pages/policies/:slug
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

const fail = (field, message) => {
  throw new ApiError(422, message, field);
};

const str = (value, max, field, label, required) => {
  const v = String(value ?? '').trim();
  if (required && !v) fail(field, `Write ${label}.`);
  if (v.length > max) fail(field, `Keep ${label} under ${max} letters.`);
  return v;
};

/** Refuses misspelled fill-ins, which would show to shoppers as {returnday}. */
function checkFillIns(text, field) {
  const bad = unknownFillIns(text);
  if (bad.length) {
    fail(
      field,
      `{${bad[0]}} isn’t a fill-in. Pick one from the list, or remove the curly brackets.`,
    );
  }
  return text;
}

const today = () => new Date().toISOString().slice(0, 10);
const newId = (prefix) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export async function getPages() {
  await wait(200);
  return getContent().pages;
}

export async function saveAbout(body) {
  await wait(400);
  if (!body.image) fail('image', 'Add a photo.');
  const values = (body.values ?? []).map((v, i) => ({
    title: str(v.title, 40, `values.${i}.title`, 'the heading', true),
    text: str(v.text, 160, `values.${i}.text`, 'the text', true),
  }));
  const about = {
    eyebrow: str(body.eyebrow, 40, 'eyebrow', 'the small line'),
    heading: str(body.heading, 80, 'heading', 'the heading', true),
    text: str(body.text, 1500, 'text', 'your story', true),
    image: body.image,
    values,
    closing: {
      heading: str(body.closing?.heading, 60, 'closing.heading', 'the heading', true),
      text: str(body.closing?.text, 160, 'closing.text', 'the text'),
    },
  };
  updateContent((c) => ({ ...c, pages: { ...c.pages, about } }));
  return about;
}

export async function saveFaq(topics) {
  await wait(400);
  if (!topics.length) fail('topics', 'Add at least one topic.');
  const clean = topics.map((t, i) => {
    const topic = str(t.topic, 40, `${i}.topic`, 'the topic name', true);
    if (!t.items.length) fail(`${i}.topic`, `Add a question to “${topic}”, or remove the topic.`);
    return {
      id: t.id ?? newId('t'),
      topic,
      items: t.items.map((item, k) => ({
        id: item.id ?? newId('q'),
        q: str(item.q, 160, `${i}.${k}.q`, 'the question', true),
        a: checkFillIns(str(item.a, 800, `${i}.${k}.a`, 'the answer', true), `${i}.${k}.a`),
      })),
    };
  });
  updateContent((c) => ({ ...c, pages: { ...c.pages, faq: clean } }));
  return clean;
}

export async function savePolicy(slug, body) {
  await wait(400);
  if (!POLICY_PAGES.some((p) => p.slug === slug)) throw new ApiError(404, 'No such page.');
  if (!body.sections?.length) fail('sections', 'Add at least one part.');
  const policy = {
    title: str(body.title, 30, 'title', 'the title', true),
    emphasis: str(body.emphasis, 30, 'emphasis', 'the second word'),
    intro: checkFillIns(str(body.intro, 240, 'intro', 'the opening line'), 'intro'),
    // The date shoppers see as "Last updated": set by every save.
    updated: today(),
    sections: body.sections.map((s, i) => ({
      id: s.id ?? newId('s'),
      title: checkFillIns(str(s.title, 80, `${i}.title`, 'the heading', true), `${i}.title`),
      text: checkFillIns(str(s.text, 3000, `${i}.text`, 'the text', true), `${i}.text`),
    })),
  };
  updateContent((c) => ({
    ...c,
    pages: { ...c.pages, policies: { ...c.pages.policies, [slug]: policy } },
  }));
  return policy;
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
