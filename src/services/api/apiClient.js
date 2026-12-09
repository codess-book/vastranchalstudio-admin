import api from './axiosInstance';

/**
 * Thin wrapper that returns the response body instead of the axios response.
 *
 * Backend success contract:
 *   { success: true, data: <payload>, meta?: { page, limit, total, ... } }
 *
 * Errors are always thrown as ApiError (see apiError.js).
 */
const unwrap = (promise) => promise.then((response) => response.data);

export const apiClient = {
  get: (url, config) => unwrap(api.get(url, config)),
  post: (url, data, config) => unwrap(api.post(url, data, config)),
  put: (url, data, config) => unwrap(api.put(url, data, config)),
  patch: (url, data, config) => unwrap(api.patch(url, data, config)),
  delete: (url, config) => unwrap(api.delete(url, config)),
};
