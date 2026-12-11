import { createPersistentStore } from '@/lib/createPersistentStore';

/**
 * DEMO team: everyone who may sign in to the admin, with their role. The
 * sign-in check reads it. (The demo applies a change at the next sign-in;
 * the backend checks on every request and ends a turned-off person's sessions.)
 * Passwords never live here: invited people set their own from the email.
 */
const VERSION = 1;
const DAY = 86_400_000;

function seed() {
  const now = Date.now();
  const member = (id, name, email, role, extra = {}) => ({
    id,
    name,
    email,
    role,
    status: 'active',
    addedAt: now - 200 * DAY,
    addedBy: 'Neha (Owner)',
    lastSignInAt: null,
    ...extra,
  });
  return {
    version: VERSION,
    members: [
      member('a_owner', 'Neha Kapoor', 'owner@vastranchal.in', 'super_admin', {
        addedBy: null,
        lastSignInAt: now - 2 * 3_600_000,
      }),
      member('a_manager', 'Riya Mehta', 'manager@vastranchal.in', 'manager', {
        addedAt: now - 150 * DAY,
        lastSignInAt: now - DAY,
      }),
      member('a_staff', 'Aman Verma', 'staff@vastranchal.in', 'staff', {
        addedAt: now - 90 * DAY,
        lastSignInAt: now - 3 * DAY,
      }),
      member('a_former', 'Karan Joshi', 'former@vastranchal.in', 'staff', {
        status: 'deactivated',
        addedAt: now - 180 * DAY,
        lastSignInAt: now - 70 * DAY,
      }),
      member('a_invited', 'Pooja Sharma', 'pooja.packing@gmail.com', 'staff', {
        status: 'invited',
        addedAt: now - 2 * DAY,
        invitedAt: now - 2 * DAY,
      }),
    ],
  };
}

const store = createPersistentStore('vsa:demo-team', null);

export function getTeam() {
  let data = store.get();
  if (!data || data.version !== VERSION) {
    data = seed();
    store.set(data);
  }
  return data.members;
}

export function setTeam(updater) {
  store.set({ version: VERSION, members: updater(getTeam()) });
}
