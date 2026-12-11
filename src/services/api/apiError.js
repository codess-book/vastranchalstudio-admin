import i18n from '@/i18n';

/**
 * Normalised error thrown by every API call (and by the demo backend), so UI
 * code never has to inspect raw axios errors.
 *
 * Backend error contract:
 *   { success: false, error: { code, message, field?, params?, details? } }
 *
 * `code` (like COUPON_CODE_TAKEN) picks the words from locales/<lang>/errors.json,
 * filled in with `params`, so the team reads errors in their own language.
 * The server's English `message` is only used for a code the admin doesn't
 * know yet. `field` names the form field the error belongs to.
 */
export class ApiError extends Error {
  constructor({ status = 0, code = 'UNKNOWN_ERROR', message, field, params, details = null }) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
    this.params = params ?? {};
    this.details = details;
    this.serverMessage = message;
    // Read the words at display time, so they follow a language switch.
    Object.defineProperty(this, 'message', {
      get: () =>
        i18n.exists(`errors:${this.code}`)
          ? i18n.t(`errors:${this.code}`, this.params)
          : (this.serverMessage ?? i18n.t('errors:UNKNOWN_ERROR')),
    });
  }

  get isNetworkError() {
    return this.status === 0;
  }

  /** 4xx: the request itself was wrong, so retrying never helps. */
  get isClientError() {
    return this.status >= 400 && this.status < 500;
  }
}

export function toApiError(error) {
  if (error instanceof ApiError) return error;

  if (error?.response) {
    const { status, data } = error.response;
    const body = data?.error ?? {};
    return new ApiError({
      status,
      code: body.code ?? `HTTP_${status}`,
      message: body.message,
      field: body.field,
      params: body.params,
      details: body.details ?? null,
    });
  }

  if (error?.code === 'ECONNABORTED') return new ApiError({ code: 'TIMEOUT' });
  return new ApiError({ code: 'NETWORK_ERROR' });
}
