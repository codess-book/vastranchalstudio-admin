import axios from 'axios';
import { env } from '@/config/env';
import { toApiError } from './apiError';

/**
 * The team's session is an httpOnly cookie set by the API, so the browser
 * sends it by itself: `withCredentials` is required, and no token is ever
 * kept in localStorage where a script could read it.
 */
const api = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiError(error);
    // The server ended the session (expired, signed out elsewhere, sign-in
    // turned off): let the auth layer send the person to the login page.
    if (apiError.status === 401 && apiError.code === 'SESSION_EXPIRED') {
      window.dispatchEvent(new CustomEvent('auth:session-expired'));
    }
    return Promise.reject(apiError);
  },
);

export default api;
