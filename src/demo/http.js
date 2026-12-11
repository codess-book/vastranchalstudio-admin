import { can, ROLES } from '@/config/permissions';
import { sessionStore } from '@/features/auth/session';

/** Pretend network delay, so loading states get exercised in the demo. */
export const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

/** The error shape the real API client will throw: status, message, field. */
export class ApiError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
    // 4xx: the request itself was wrong, so retrying never helps.
    this.isClientError = status >= 400 && status < 500;
  }
}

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
export function requirePermission(permission, message = 'You don’t have access to this.') {
  if (!can(currentUser(), permission)) throw new ApiError(403, message);
}
