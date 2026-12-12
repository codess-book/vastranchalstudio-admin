import { useEffect, useState } from 'react';

import { apiClient } from '@/services/api/apiClient';
import { ApiError } from '@/services/api/apiError';

/**
 * Photo and video uploads.
 *
 * Photos: uploadImage() asks the API for a one-time signature, then sends the
 * file straight to Cloudinary (it never passes through our server) and
 * returns { url, publicId, width, height }.
 *
 * Videos are still the demo (kept in this browser, "media:<id>") until the
 * Reels section moves to the API.
 *
 * Saved addresses: a Cloudinary https URL, or in demo sections "demo:p1"
 * (bundled placeholder), "demo:reels/p1" or "media:<id>" (demo upload).
 */
const bundled = {
  ...import.meta.glob('/src/assets/demo/*.webp', { eager: true, import: 'default' }),
  ...import.meta.glob('/src/assets/demo/reels/*.mp4', { eager: true, import: 'default' }),
};

const DB_NAME = 'vsa-media';
const STORE = 'files';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idb(mode, run) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = run(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
  });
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
  const [{ data: signed }, size] = await Promise.all([
    apiClient.post('/admin/media/sign', { kind: 'image', purpose }),
    measure(file),
  ]);
  const form = new FormData();
  for (const [key, value] of Object.entries(signed.fields)) form.append(key, value);
  form.append('file', file);

  const res = await fetch(signed.uploadUrl, { method: 'POST', body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError({ status: res.status, code: 'UPLOAD_FAILED', message: body.error?.message });
  }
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

/** Reads a video's length and size, and takes a cover frame from it. */
function readVideo(file) {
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
 * Uploads a video and returns { video: { url, width, height, duration, size },
 * poster: { url, width, height } }, the poster being a frame from the video.
 * With the backend the video goes to Cloudinary, which makes the poster.
 */
export async function uploadVideo(file) {
  const { width, height, duration, frame } = await readVideo(file);
  const id = crypto.randomUUID();
  const posterId = crypto.randomUUID();
  await idb('readwrite', (store) => store.put(file, id));
  await idb('readwrite', (store) => store.put(frame, posterId));
  return {
    video: { url: `media:${id}`, width, height, duration: Math.round(duration), size: file.size },
    poster: { url: `media:${posterId}`, width, height },
  };
}

const objectUrls = new Map();

async function resolveMedia(id) {
  if (!objectUrls.has(id)) {
    objectUrls.set(
      id,
      idb('readonly', (store) => store.get(id)).then((blob) =>
        blob ? URL.createObjectURL(blob) : null,
      ),
    );
  }
  return objectUrls.get(id);
}

/** Turns a saved photo or video address into something an <img> or <video> can show. */
export function useImageSrc(url) {
  const sync = !url?.startsWith('media:');
  const [loaded, setLoaded] = useState({ url: null, src: null });

  useEffect(() => {
    if (sync) return undefined;
    let live = true;
    resolveMedia(url.slice(6)).then((src) => live && setLoaded({ url, src }));
    return () => {
      live = false;
    };
  }, [url, sync]);

  if (!url) return null;
  if (url.startsWith('demo:')) {
    const key = `/src/assets/demo/${url.slice(5)}`;
    return bundled[`${key}.webp`] ?? bundled[`${key}.mp4`] ?? null;
  }
  if (sync) return url;
  return loaded.url === url ? loaded.src : null;
}
