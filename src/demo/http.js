import { ROLES } from '@/config/permissions';
import { sessionStore } from '@/features/auth/session';

/** Pretend network delay, so loading states get exercised in the demo. */
export const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

/** The error shape the real API client will throw: status, message, field. */
export class ApiError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

/** "Neha (Owner)": who did it, for order and return history. The backend takes it from the session. */
export function actor() {
  const user = sessionStore.get().user;
  if (!user) return 'Team';
  return `${user.name.split(' ')[0]} (${ROLES[user.role]?.label ?? 'Team'})`;
}
