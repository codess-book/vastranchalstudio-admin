import { useEffect } from 'react';
import { createPersistentStore } from '@/lib/createPersistentStore';
import { queryClient } from '@/lib/queryClient';
import { fetchMe, logout } from './authApi';

/**
 * The signed-in team member. The session itself is an httpOnly cookie set
 * by the API, which the browser JS can't read; this store only keeps who is
 * signed in (for the UI) and when the server will end the session.
 *
 * Value: { user, expiresAt } while signed in, or { user: null, reason }
 * after signing out ('signed_out' | 'expired').
 */
export const SESSION_HOURS = 8;
export const REMEMBER_DAYS = 7;

/** Fired by the API client when the server says the session is over. */
export const SESSION_EXPIRED_EVENT = 'auth:session-expired';

export const sessionStore = createPersistentStore('vsa:session', { user: null, reason: null });

export function startSession(user, expiresAt) {
  sessionStore.set({ user, expiresAt: Date.parse(expiresAt), reason: null });
}

export function endSession(reason = 'signed_out') {
  if (!sessionStore.get().user) return;
  sessionStore.set({ user: null, reason });
  // The next person on this computer must not see the last one's data.
  queryClient.clear();
}

/** Ends the session on the server too; signs out here even if that fails. */
export async function signOut() {
  try {
    await logout();
  } finally {
    endSession('signed_out');
  }
}

const isExpired = (session) => Boolean(session.user) && Date.now() >= session.expiresAt;

export function useAdminAuth() {
  const session = sessionStore.useValue();
  return {
    user: session.user,
    isLoggedIn: Boolean(session.user),
    /** Why the last session ended, for the login page message. */
    reason: session.reason,
    logout: signOut,
  };
}

/** Takes the latest name and role from the server (an owner may have changed them). */
async function refreshUser() {
  try {
    const { data } = await fetchMe();
    if (sessionStore.get().user) startSession(data.user, data.expiresAt);
  } catch {
    // A 401 already ended the session (SESSION_EXPIRED_EVENT); keep the
    // screen as it is for network trouble.
  }
}

/**
 * Keeps the session honest: checks with the server on load and whenever the
 * tab comes back into view, ends it when the server says so, and when its
 * time is up (checked every minute; timers sleep in background tabs).
 */
export function useSessionExpiry() {
  useEffect(() => {
    const expire = () => endSession('expired');
    const check = () => {
      if (isExpired(sessionStore.get())) expire();
    };
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      check();
      if (sessionStore.get().user) refreshUser();
    };
    check();
    refreshUser();
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(SESSION_EXPIRED_EVENT, expire);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
    };
  }, []);
}

/** Only same-app paths: never redirect to another site after login. */
export function safeRedirect(from) {
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';
}
