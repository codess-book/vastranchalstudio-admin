import { apiClient } from '@/services/api/apiClient';
import { ApiError } from '@/services/api/apiError';

/**
 * Photo and video uploads, straight from the browser to Cloudinary: the API
 * gives a one-time signature, and the file never passes through our server.
 *
 * Photos come back as { url, publicId, width, height }. Reel videos as
 * { url, publicId, width, height, duration, size }, with a cover photo taken
 * from one of their frames.
 *
 * Saved addresses: a Cloudinary https URL, or "demo:p1" (a bundled
 * placeholder) in sections still on demo data.
 */
const bundled = {
  ...import.meta.glob('/src/assets/demo/*.webp', { eager: true, import: 'default' }),
  ...import.meta.glob('/src/assets/demo/reels/*.mp4', { eager: true, import: 'default' }),
};

/** Signs, then sends one file to Cloudinary; returns Cloudinary's answer. */
async function send(file, kind, purpose) {
  const { data: signed } = await apiClient.post('/admin/media/sign', { kind, purpose });
  const form = new FormData();
  for (const [key, value] of Object.entries(signed.fields)) form.append(key, value);
  form.append('file', file);

  const res = await fetch(signed.uploadUrl, { method: 'POST', body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError({ status: res.status, code: 'UPLOAD_FAILED', message: body.error?.message });
  }
  return body;
}

/** Width and height of a photo, read in the browser. */
async function measure(file) {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

/**
 * Uploads a photo to Cloudinary and returns { url, publicId, width, height }.
 * purpose: where it is used (products, categories, banners, reels, lookbook,
 * pages), which picks its folder and the permission needed.
 * The original goes up untouched (best quality); Cloudinary scales very
 * large ones down to 2400 px and serves each screen the size it needs.
 */
export async function uploadImage(file, { purpose = 'products' } = {}) {
  const [body, size] = await Promise.all([send(file, 'image', purpose), measure(file)]);
  return {
    url: body.secure_url,
    publicId: body.public_id,
    width: body.width ?? size.width,
    height: body.height ?? size.height,
  };
}

/**
 * A Cloudinary address resized for the screen: the best format for this
 * browser (WebP/AVIF), smart compression, and at most `width` pixels wide.
 * Other addresses are returned as they are.
 */
export function sized(url, width) {
  if (
    typeof url !== 'string' ||
    !url.includes('res.cloudinary.com/') ||
    !url.includes('/upload/')
  ) {
    return url;
  }
  const steps = ['f_auto', 'q_auto', ...(width ? [`c_limit,w_${Math.round(width)}`] : [])];
  return url.replace('/upload/', `/upload/${steps.join(',')}/`);
}

/** How reels play: the phone-sized MP4 Cloudinary makes on upload (the server's REEL_VIDEO). */
const REEL_VIDEO = 'c_limit,h_1280,q_auto,vc_auto,w_720';

/** A Cloudinary video address as shoppers get it: 720 px wide, compressed, MP4. */
export function sizedVideo(url) {
  if (
    typeof url !== 'string' ||
    !url.includes('res.cloudinary.com/') ||
    !url.includes('/video/upload/')
  ) {
    return url;
  }
  return url.replace('/upload/', `/upload/${REEL_VIDEO}/`).replace(/\.\w+$/, '.mp4');
}

/**
 * Reads a video in the browser before it is uploaded: its shape and length
 * (so a too-long one is refused straight away) and a cover frame.
 */
export function inspectVideo(file) {
  return new Promise((resolve, reject) => {
    const src = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    const done = (fn) => (value) => {
      URL.revokeObjectURL(src);
      video.removeAttribute('src');
      fn(value);
    };
    const fail = done(reject);
    const ok = done(resolve);
    video.onerror = () => fail(new Error('unreadable'));
    video.onloadedmetadata = () => {
      if (!video.videoWidth || !Number.isFinite(video.duration)) {
        fail(new Error('unreadable'));
        return;
      }
      // A frame a little way in: the very first one is often black.
      video.currentTime = Math.min(1, video.duration / 3);
    };
    video.onseeked = async () => {
      const width = video.videoWidth;
      const height = video.videoHeight;
      const scale = Math.min(1, 1080 / width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.84));
      ok({ width, height, duration: video.duration, frame });
    };
    video.src = src;
  });
}

/**
 * Uploads a reel video and its cover (the frame from inspectVideo) and
 * returns { video: { url, publicId, width, height, duration, size },
 * poster: { url, publicId, width, height } }.
 */
export async function uploadVideo(file, { frame }) {
  const body = await send(file, 'video', 'reels');
  const poster = await uploadImage(new File([frame], 'cover.webp', { type: 'image/webp' }), {
    purpose: 'reels',
  });
  return {
    video: {
      url: body.secure_url,
      publicId: body.public_id,
      width: body.width,
      height: body.height,
      duration: Math.round(body.duration ?? 0),
      size: body.bytes ?? file.size,
    },
    poster,
  };
}

/** Turns a saved photo or video address into something an <img> or <video> can show. */
export function useImageSrc(url) {
  if (!url) return null;
  if (url.startsWith('demo:')) {
    const key = `/src/assets/demo/${url.slice(5)}`;
    return bundled[`${key}.webp`] ?? bundled[`${key}.mp4`] ?? null;
  }
  return url;
}
