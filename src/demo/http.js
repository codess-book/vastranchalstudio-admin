import { can, ROLES } from '@/config/permissions';
import { sessionStore } from '@/features/auth/session';
import { ApiError } from '@/services/api/apiError';

/** Pretend network delay, so loading states get exercised in the demo. */
export const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export { ApiError };

/**
 * The demo backend's refusal: fail(422, 'COUPON_CODE_TAKEN', { field: 'code', params })
 * gives the same ApiError the real API client throws.
 */
export const fail = (status, code, { field, params } = {}) =>
  new ApiError({ status, code, field, params });

/** "Neha (Owner)": who did it, for order and return history. The backend takes it from the session. */
export function actor() {
  const user = sessionStore.get().user;
  if (!user) return 'Team';
  return `${user.name.split(' ')[0]} (${ROLES[user.role]?.label ?? 'Team'})`;
}

/** Rows per page in every list, like the backend's default ?limit=. */
export const PAGE_SIZE = 25;

/**
 * One page of a list, the way the backend sends it: the rows plus
 * { page, pageSize, total, pageCount }. A page past the end shows the last one.
 */
export function paginate(list, page = 1, pageSize = PAGE_SIZE) {
  const total = list.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, Math.floor(Number(page)) || 1), pageCount);
  return {
    items: list.slice((current - 1) * pageSize, current * pageSize),
    pagination: { page: current, pageSize, total, pageCount },
  };
}

/** The signed-in team member (the backend reads it from the session cookie). */
export const currentUser = () => sessionStore.get().user;

/** Refuses with 403 unless the signed-in person may do this, like the backend. */
export function requirePermission(permission, code = 'FORBIDDEN') {
  if (!can(currentUser(), permission)) throw fail(403, code);
}
