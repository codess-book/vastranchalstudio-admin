import { getTeam, setTeam } from '@/demo/team';
import { createPersistentStore } from '@/lib/createPersistentStore';

/**
 * Admin sign-in. DEMO: mimics the backend (latency, error statuses and
 * messages) until the auth API exists; then each function becomes one
 * apiClient call, e.g. apiClient.post('/admin/auth/login', body), and the
 * server sets the httpOnly session cookie.
 *
 * Rules the backend will enforce the same way:
 *  - one generic message for a wrong email or password (no account probing);
 *  - 5 failed attempts lock the email for 15 minutes;
 *  - only active team members (with a role) may sign in.
 */

export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

/** Demo accounts. Shown on the login page in development only. */
export const DEMO_ACCOUNTS = [
  {
    id: 'a_owner',
    name: 'Neha Kapoor',
    email: 'owner@vastranchal.in',
    password: 'Owner@1234',
    role: 'super_admin',
  },
  {
    id: 'a_manager',
    name: 'Riya Mehta',
    email: 'manager@vastranchal.in',
    password: 'Manager@1234',
    role: 'manager',
  },
  {
    id: 'a_staff',
    name: 'Aman Verma',
    email: 'staff@vastranchal.in',
    password: 'Staff@1234',
    role: 'staff',
  },
];

// Not shown as demo logins: they exist to show the refusal messages.
const OTHER_ACCOUNTS = [
  { email: 'former@vastranchal.in', password: 'Former@1234', role: 'staff', active: false },
  { email: 'demo@vastranchal.in', password: 'Demo@1234', role: null },
];

const attemptsStore = createPersistentStore('vsa:login-attempts', {});

const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

const fail = (status, message, extra = {}) => {
  const error = new Error(message);
  error.status = status;
  Object.assign(error, extra);
  return error;
};

const minutesLeft = (until) => Math.max(1, Math.ceil((until - Date.now()) / 60_000));

export async function loginWithPassword({ email, password }) {
  await wait();
  const key = email.trim().toLowerCase();
  const record = attemptsStore.get()[key];

  if (record?.lockedUntil > Date.now()) {
    const minutes = minutesLeft(record.lockedUntil);
    throw fail(
      429,
      `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or reset your password.`,
    );
  }

  const found = [...DEMO_ACCOUNTS, ...OTHER_ACCOUNTS].find(
    (a) => a.email === key && a.password === password,
  );
  const account = found && { ...found };

  if (!account) {
    const count = (record?.lockedUntil ? 0 : (record?.count ?? 0)) + 1;
    const locked = count >= MAX_ATTEMPTS;
    attemptsStore.set((all) => ({
      ...all,
      [key]: locked
        ? { count, lockedUntil: Date.now() + LOCK_MINUTES * 60_000 }
        : { count, lockedUntil: null },
    }));
    if (locked) {
      throw fail(
        429,
        `Too many attempts. Try again in ${LOCK_MINUTES} minutes, or reset your password.`,
      );
    }
    throw fail(401, 'Incorrect email or password.', { attemptsLeft: MAX_ATTEMPTS - count });
  }

  attemptsStore.set(({ [key]: _cleared, ...rest }) => rest);

  // The team list decides the role and whether they may sign in (Team page).
  const member = getTeam().find((m) => m.email === account.email);
  if (member) {
    Object.assign(account, {
      name: member.name,
      role: member.role,
      active: member.status === 'active',
    });
  }

  if (!account.role) {
    throw fail(403, 'This account doesn’t have admin access. Use the store to shop instead.');
  }
  if (account.active === false) {
    throw fail(403, 'This account has been deactivated. Please contact the store owner.');
  }

  setTeam((members) =>
    members.map((m) => (m.email === account.email ? { ...m, lastSignInAt: Date.now() } : m)),
  );
  const { password: _secret, active: _active, ...user } = account;
  return { data: { user } };
}

/** Always succeeds, so the form can't be used to find out who is on the team. */
export async function requestPasswordReset() {
  await wait();
  return { data: { sent: true } };
}
