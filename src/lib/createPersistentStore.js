import { useSyncExternalStore } from 'react';

/**
 * Tiny external store saved in localStorage and kept in sync across tabs.
 * Used for the admin session and UI preferences.
 *
 *   const store = createPersistentStore('vs:cart', []);
 *   const items = store.useValue();
 *   store.set((items) => [...items, item]);
 */
export function createPersistentStore(key, fallback) {
  const listeners = new Set();

  const read = () => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  };

  let value = read();
  const notify = () => listeners.forEach((listener) => listener());

  const get = () => value;

  const set = (updater) => {
    value = typeof updater === 'function' ? updater(value) : updater;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked (private mode): keep the in-memory value.
    }
    notify();
  };

  const onStorage = (event) => {
    if (event.key === key) {
      value = read();
      notify();
    }
  };

  const subscribe = (listener) => {
    if (listeners.size === 0) window.addEventListener('storage', onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener('storage', onStorage);
    };
  };

  const useValue = () => useSyncExternalStore(subscribe, get);

  return { get, set, useValue };
}
