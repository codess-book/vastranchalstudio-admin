import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getContent, updateContent } from '@/demo/content';
import { getDb } from '@/demo/db';
import { ApiError, wait } from '@/demo/http';

/**
 * "Watch & shop" reels on the home page. Mirrors the backend:
 *   GET    /admin/reels
 *   POST   /admin/reels             PUT    /admin/reels/:id
 *   POST   /admin/reels/:id/move    DELETE /admin/reels/:id
 *
 * Reel: { id, video: { url, width, height, duration, size },
 *         poster: { url, alt, width, height }, caption, instagramUrl,
 *         productIds, visible }
 */
export const MAX_REELS = 12;
export const MAX_TAGS = 4;

/** What a reel video may be. The backend checks the same. */
export const VIDEO_RULES = {
  types: ['video/mp4', 'video/webm', 'video/quicktime'],
  maxMb: 100,
  maxSeconds: 60,
  minWidth: 720,
};

/** Plain-words problems with a video's shape (never blocks saving). */
export function videoWarnings(video) {
  if (!video?.width || !video?.height) return [];
  const warnings = [];
  const ratio = video.width / video.height;
  if (ratio >= 1) {
    warnings.push(
      'This video is not vertical. Reels show tall (9:16), so the sides will be cut off: check the preview.',
    );
  } else if (Math.abs(ratio - 9 / 16) / (9 / 16) > 0.12) {
    warnings.push('A little of the edges will be cut off to fit 9:16. Check the preview.');
  }
  if (video.width < VIDEO_RULES.minWidth) {
    warnings.push(`Small video (${video.width} px wide), it may look blurry.`);
  }
  return warnings;
}

const INSTAGRAM = /^https:\/\/(www\.)?instagram\.com\/\S+$/;

/** Tagged products with their name, photo and price; missing or hidden ones flagged. */
function withProducts(reel, products) {
  return {
    ...reel,
    products: reel.productIds.map((id) => {
      const p = products.get(id);
      if (!p) return { id, missing: true, name: 'Deleted product' };
      return {
        id,
        slug: p.slug,
        name: p.name,
        image: p.images[0]?.url ?? null,
        price: p.price,
        hidden: p.status !== 'active',
      };
    }),
  };
}

export async function listReels() {
  await wait(200);
  const products = new Map(getDb().products.map((p) => [p.id, p]));
  return getContent().reels.map((r) => withProducts(r, products));
}

function cleanReel(body) {
  if (!body.video?.url) throw new ApiError(422, 'Add the video.', 'video');
  if (body.video.duration > VIDEO_RULES.maxSeconds) {
    throw new ApiError(
      422,
      `Reels can be up to ${VIDEO_RULES.maxSeconds} seconds. Trim this video first.`,
      'video',
    );
  }
  if (body.video.size > VIDEO_RULES.maxMb * 1024 * 1024) {
    throw new ApiError(422, `The video is over ${VIDEO_RULES.maxMb} MB.`, 'video');
  }
  const caption = (body.caption ?? '').trim();
  if (!caption) throw new ApiError(422, 'Write a short line about the video.', 'caption');
  if (caption.length > 80) throw new ApiError(422, 'Keep the line under 80 letters.', 'caption');
  const instagramUrl = (body.instagramUrl ?? '').trim();
  if (instagramUrl && !INSTAGRAM.test(instagramUrl)) {
    throw new ApiError(
      422,
      'Paste the full Instagram link, like https://www.instagram.com/reel/…',
      'instagramUrl',
    );
  }
  const productIds = [...new Set(body.productIds ?? [])];
  if (productIds.length === 0) {
    throw new ApiError(422, 'Tag at least one product shown in the video.', 'productIds');
  }
  if (productIds.length > MAX_TAGS) {
    throw new ApiError(422, `Tag up to ${MAX_TAGS} products.`, 'productIds');
  }
  const known = new Set(getDb().products.map((p) => p.id));
  if (productIds.some((id) => !known.has(id))) {
    throw new ApiError(
      422,
      'A tagged product was deleted. Remove it and save again.',
      'productIds',
    );
  }
  return {
    video: body.video,
    poster: body.poster ?? null,
    caption,
    instagramUrl,
    productIds,
    visible: Boolean(body.visible),
  };
}

export async function saveReel(id, body) {
  await wait(400);
  const { reels } = getContent();
  const clean = cleanReel(body);
  if (!id && reels.length >= MAX_REELS) {
    throw new ApiError(409, `You can have up to ${MAX_REELS} reels. Delete an old one first.`);
  }
  if (id && !reels.some((r) => r.id === id)) throw new ApiError(404, 'This reel doesn’t exist.');
  const next = id
    ? reels.map((r) => (r.id === id ? { ...r, ...clean } : r))
    : [...reels, { id: `r${Date.now().toString(36)}`, ...clean }];
  updateContent((c) => ({ ...c, reels: next }));
  return { id: id ?? next.at(-1).id };
}

export async function moveReel(id, by) {
  await wait(150);
  updateContent((c) => {
    const list = [...c.reels];
    const from = list.findIndex((r) => r.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return c;
    [list[from], list[to]] = [list[to], list[from]];
    return { ...c, reels: list };
  });
}

export async function deleteReel(id) {
  await wait(250);
  updateContent((c) => ({ ...c, reels: c.reels.filter((r) => r.id !== id) }));
}

/* ---------- React Query hooks ---------- */

export const reelKeys = { all: ['reels'] };

export const useReels = () => useQuery({ queryKey: reelKeys.all, queryFn: listReels });

function useReelMutation(fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reelKeys.all }),
  });
}

export const useSaveReel = () => useReelMutation(({ id, ...body }) => saveReel(id, body));
export const useMoveReel = () => useReelMutation(({ id, by }) => moveReel(id, by));
export const useDeleteReel = () => useReelMutation((id) => deleteReel(id));
