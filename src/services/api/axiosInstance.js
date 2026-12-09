import axios from 'axios';
import { env } from '@/config/env';
import { toApiError } from './apiError';

/**
 * Auth uses httpOnly cookies (access + refresh token), so the browser
 * sends them automatically: `withCredentials` is required, and tokens
 * are never stored in localStorage.
 */
const api = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

const REFRESH_URL = '/auth/refresh';
const NO_REFRESH_URLS = [REFRESH_URL, '/auth/login', '/auth/logout'];

// One shared refresh request, so parallel 401s trigger a single refresh.
let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const shouldRefresh =
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !NO_REFRESH_URLS.some((url) => original.url?.startsWith(url));

    if (!shouldRefresh) {
      return Promise.reject(toApiError(error));
    }

    original._retry = true;
    try {
      refreshPromise ??= api.post(REFRESH_URL).finally(() => {
        refreshPromise = null;
      });
      await refreshPromise;
      return api(original);
    } catch (refreshError) {
      // Session is gone: let the auth layer clear user state.
      window.dispatchEvent(new CustomEvent('auth:session-expired'));
      return Promise.reject(toApiError(refreshError));
    }
  },
);

export default api;
