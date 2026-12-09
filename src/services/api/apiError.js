/**
 * Normalised error thrown by every API call, so UI code never has to
 * inspect raw axios errors.
 *
 * Backend error contract:
 *   { success: false, error: { code: string, message: string, details?: any } }
 */
export class ApiError extends Error {
  constructor({ message, status = 0, code = 'UNKNOWN_ERROR', details = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isNetworkError() {
    return this.status === 0;
  }

  get isClientError() {
    return this.status >= 400 && this.status < 500;
  }
}

export function toApiError(error) {
  if (error instanceof ApiError) return error;

  if (error?.response) {
    const { status, data } = error.response;
    return new ApiError({
      status,
      code: data?.error?.code ?? `HTTP_${status}`,
      message: data?.error?.message ?? 'Something went wrong. Please try again.',
      details: data?.error?.details ?? null,
    });
  }

  if (error?.code === 'ECONNABORTED') {
    return new ApiError({ code: 'TIMEOUT', message: 'The request timed out. Please try again.' });
  }

  return new ApiError({
    code: 'NETWORK_ERROR',
    message: 'Unable to reach the server. Check your internet connection.',
  });
}
