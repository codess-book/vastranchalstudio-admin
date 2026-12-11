import { useEffect } from 'react';
import { createPersistentStore } from '@/lib/createPersistentStore';

/**
 * The signed-in team member. With the real backend the session itself is an
 * httpOnly cookie the browser JS can't read; this store only keeps who is
 * signed in (for the UI) and when the session ends.
 *
 * Value: { user, expiresAt } while signed in, or { user: null, reason }
 * after signing out ('signed_out' | 'expired').
 */
export const SESSION_HOURS = 8;
export const REMEMBER_DAYS = 7;

export const sessionStore = createPersistentStore('vsa:session', { user: null, reason: null });

export function startSession(user, { remember = false } = {}) {
  const ms = remember ? REMEMBER_DAYS * 86_400_000 : SESSION_HOURS * 3_600_000;
  sessionStore.set({ user, expiresAt: Date.now() + ms, reason: null });
}

export function endSession(reason = 'signed_out') {
  sessionStore.set({ user: null, reason });
}

const isExpired = (session) => Boolean(session.user) && Date.now() >= session.expiresAt;

export function useAdminAuth() {
  const session = sessionStore.useValue();
  return {
    user: session.user,
    isLoggedIn: Boolean(session.user),
    /** Why the last session ended, for the login page message. */
    reason: session.reason,
    logout: () => endSession('signed_out'),
  };
}

/**
 * Ends the session when it expires, checked on load, every minute and when
 * the tab comes back into view (timers sleep in background tabs).
 */
export function useSessionExpiry() {
  useEffect(() => {
    const check = () => {
      if (isExpired(sessionStore.get())) endSession('expired');
    };
    check();
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
}

/** Only same-app paths: never redirect to another site after login. */
export function safeRedirect(from) {
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';
}
