import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';
import { withFieldNames } from '@/services/api/fieldNames';

/**
 * "Watch & shop" reels on the home page, from the API:
 *   GET    /admin/reels
 *   POST   /admin/reels             PUT    /admin/reels/:id
 *   POST   /admin/reels/:id/move    DELETE /admin/reels/:id
 *
 * Reel: { id, video: { url, width, height, duration, size },
 *         poster: { url, alt, width, height }, caption, instagramUrl,
 *         productIds, products, visible }
 * products: the tagged ones with name, photo and price; deleted ones come
 * back as { missing: true }, hidden ones with hidden: true.
 * The video is on Cloudinary, which also makes the phone-sized copy shoppers
 * play (see sizedVideo in features/media/mediaApi.js).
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

export async function listReels() {
  const { data } = await apiClient.get('/admin/reels');
  return data;
}

const reelBody = (r) => ({
  video: r.video ?? null,
  poster: r.poster ?? null,
  caption: r.caption ?? '',
  instagramUrl: r.instagramUrl ?? '',
  productIds: r.productIds ?? [],
  visible: Boolean(r.visible),
});

/** "productIds.2" (one tag) is shown under the whole tag picker. */
const reelFields = (field) => field.replace(/^productIds\..*$/, 'productIds');

export async function saveReel(id, body) {
  const request = id
    ? apiClient.put(`/admin/reels/${encodeURIComponent(id)}`, reelBody(body))
    : apiClient.post('/admin/reels', reelBody(body));
  const { data } = await withFieldNames(request, reelFields);
  return { id: data.id };
}

export async function moveReel(id, by) {
  await apiClient.post(`/admin/reels/${encodeURIComponent(id)}/move`, { by });
}

export async function deleteReel(id) {
  await apiClient.delete(`/admin/reels/${encodeURIComponent(id)}`);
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
