import { apiClient } from '@/services/api/apiClient';

/**
 * Admin sign-in, against the API (/admin/auth/*). The session itself is an
 * httpOnly cookie the browser JS can't read; session.js keeps only who is
 * signed in, for the screens.
 *
 * Rules the backend enforces:
 *  - one answer for a wrong email or password (no account probing);
 *  - 5 wrong passwords lock the email for 15 minutes;
 *  - only active team members may sign in;
 *  - turning someone off on the Team page signs them out at once.
 */
export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
/** Matches the backend: long rather than complicated. */
export const PASSWORD_MIN = 10;

/**
 * Demo logins, offered on the sign-in page in development only. They exist
 * in a local database after `npm run seed:dev` in the backend.
 */
export const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [
      { role: 'super_admin', email: 'owner@vastranchal.in', password: 'Owner@1234' },
      { role: 'manager', email: 'manager@vastranchal.in', password: 'Manager@1234' },
      { role: 'staff', email: 'staff@vastranchal.in', password: 'Staff@1234' },
    ]
  : [];

/** → { data: { user: { id, name, email, role }, expiresAt } } */
export const loginWithPassword = ({ email, password, remember }) =>
  apiClient.post('/admin/auth/login', { email, password, remember });

export const logout = () => apiClient.post('/admin/auth/logout');

/** Who the cookie belongs to now (their role may have changed). */
export const fetchMe = () => apiClient.get('/admin/auth/me');

/** Always succeeds, so the form can't be used to find out who is on the team. */
export const requestPasswordReset = ({ email }) =>
  apiClient.post('/admin/auth/forgot-password', { email });

export const resetPassword = ({ token, password }) =>
  apiClient.post('/admin/auth/reset-password', { token, password });

/** → { data: { name, email, role } } for the "choose your password" page. */
export const checkInvite = ({ token }) => apiClient.post('/admin/auth/invite', { token });

export const acceptInvite = ({ token, password }) =>
  apiClient.post('/admin/auth/accept-invite', { token, password });
