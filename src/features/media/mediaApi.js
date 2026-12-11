import { useEffect, useState } from 'react';

/**
 * Photo and video uploads.
 *
 * Demo: files are shrunk in the browser and kept in IndexedDB, and the
 * saved address is "media:<id>". With the backend, uploadImage() asks it
 * for a signed Cloudinary upload, sends the file straight to Cloudinary
 * and returns the https URL; nothing else changes.
 *
 * Saved addresses: "demo:p1" (bundled placeholder photo), "demo:reels/p1"
 * (bundled placeholder video), "media:<id>" (demo upload) or a plain URL.
 */
const bundled = {
  ...import.meta.glob('/src/assets/demo/*.webp', { eager: true, import: 'default' }),
  ...import.meta.glob('/src/assets/demo/reels/*.mp4', { eager: true, import: 'default' }),
};
const MAX_EDGE = 2000;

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

/** Reads width and height, and shrinks very large photos to save space. */
async function prepare(file) {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  if (scale === 1 && file.type === 'image/webp') {
    bitmap.close();
    return { blob: file, width, height };
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
  return { blob, width, height };
}

/** Uploads a photo and returns { url, width, height } (the original size). */
export async function uploadImage(file) {
  const { blob, width, height } = await prepare(file);
  const id = crypto.randomUUID();
  await idb('readwrite', (store) => store.put(blob, id));
  return { url: `media:${id}`, width, height };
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
