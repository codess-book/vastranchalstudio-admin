import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PERMISSIONS as P, ROLES } from '@/config/permissions';
import { getTeam, setTeam } from '@/demo/team';
import { actor, ApiError, currentUser, requirePermission, wait } from '@/demo/http';

/**
 * Who may sign in to this admin. Owner only. Mirrors the backend:
 *   GET    /admin/team                  POST /admin/team          (invite)
 *   PATCH  /admin/team/:id              { role } | { status }
 *   POST   /admin/team/:id/resend       DELETE /admin/team/:id    (pending invite only)
 * The backend checks the role on every request, so a change applies from the
 * person's next click; turning someone off also ends their open sessions.
 *
 * Member: { id, name, email, role, status: active | invited | deactivated,
 *   addedAt, addedBy, invitedAt, lastSignInAt }
 */

/** What each role can do, in the words the owner sees when choosing one. */
export const ROLE_GUIDE = [
  {
    id: 'staff',
    can: ['Confirm, pack and ship orders', 'Handle returns', 'Look up customers'],
    cannot: ['See sales totals', 'Change products, the website or coupons'],
    example: 'Packing and customer support',
  },
  {
    id: 'manager',
    can: [
      'Everything staff can do',
      'See sales and reports',
      'Add and edit products, categories and stock',
      'Change the website: banners, reels, lookbook, pages',
      'Create coupons',
    ],
    cannot: ['Download the customer list', 'Change store settings', 'Add or remove team members'],
    example: 'Runs the store day to day',
  },
  {
    id: 'super_admin',
    can: ['Everything, including store settings and this Team page'],
    cannot: [],
    example: 'The business owner. Keep this to one or two people.',
  },
];

export const ROLE_IDS = ['staff', 'manager', 'super_admin'];

const STATUS_ORDER = { active: 0, invited: 1, deactivated: 2 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NOT_ALLOWED = 'Only the owner can change the team.';

const owners = (members) =>
  members.filter((m) => m.role === 'super_admin' && m.status === 'active');

function find(id) {
  const member = getTeam().find((m) => m.id === id);
  if (!member) throw new ApiError(404, 'This team member was removed.');
  return member;
}

const isMe = (member) => member.email === currentUser()?.email;

function update(id, changes) {
  setTeam((members) => members.map((m) => (m.id === id ? { ...m, ...changes } : m)));
  return getTeam().find((m) => m.id === id);
}

export async function listTeam() {
  await wait();
  requirePermission(P.TEAM, NOT_ALLOWED);
  const me = currentUser()?.email;
  const members = [...getTeam()]
    .map((m) => ({ ...m, isMe: m.email === me }))
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        ROLE_IDS.indexOf(b.role) - ROLE_IDS.indexOf(a.role) ||
        a.name.localeCompare(b.name),
    );
  return { members, ownerCount: owners(members).length };
}

export async function inviteMember({ name, email, role }) {
  await wait(400);
  requirePermission(P.TEAM, NOT_ALLOWED);
  const cleanName = String(name ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  const cleanEmail = String(email ?? '')
    .trim()
    .toLowerCase();
  if (cleanName.length < 2) throw new ApiError(422, 'Type their name.', 'name');
  if (!EMAIL.test(cleanEmail)) {
    throw new ApiError(422, 'Type a full email address, like name@gmail.com.', 'email');
  }
  if (!ROLES[role]) throw new ApiError(422, 'Choose what they can do.', 'role');
  const existing = getTeam().find((m) => m.email === cleanEmail);
  if (existing) {
    throw new ApiError(
      409,
      existing.status === 'deactivated'
        ? `${existing.name} is already on the list but turned off. Turn them back on instead.`
        : `${existing.name} already uses this email.`,
      'email',
    );
  }
  const now = Date.now();
  const member = {
    id: `a_${now.toString(36)}`,
    name: cleanName,
    email: cleanEmail,
    role,
    status: 'invited',
    addedAt: now,
    addedBy: actor(),
    invitedAt: now,
    lastSignInAt: null,
  };
  setTeam((members) => [...members, member]);
  return member;
}

export async function changeRole({ id, role }) {
  await wait();
  requirePermission(P.TEAM, NOT_ALLOWED);
  const member = find(id);
  if (!ROLES[role]) throw new ApiError(422, 'Choose what they can do.', 'role');
  if (isMe(member)) {
    throw new ApiError(422, 'You can’t change your own role. Ask another owner to do it.');
  }
  if (
    member.role === 'super_admin' &&
    role !== 'super_admin' &&
    member.status === 'active' &&
    owners(getTeam()).length <= 1
  ) {
    throw new ApiError(422, 'The store needs at least one owner.');
  }
  return update(id, { role });
}

/** Turn sign-in off or back on. Their history (orders they handled) stays. */
export async function setActive({ id, active }) {
  await wait();
  requirePermission(P.TEAM, NOT_ALLOWED);
  const member = find(id);
  if (member.status === 'invited') {
    throw new ApiError(422, 'They haven’t joined yet. Cancel the invite instead.');
  }
  if (!active && isMe(member)) throw new ApiError(422, 'You can’t turn off your own sign-in.');
  if (!active && member.role === 'super_admin' && owners(getTeam()).length <= 1) {
    throw new ApiError(422, 'The store needs at least one owner.');
  }
  return update(id, { status: active ? 'active' : 'deactivated' });
}

export async function resendInvite(id) {
  await wait(400);
  requirePermission(P.TEAM, NOT_ALLOWED);
  const member = find(id);
  if (member.status !== 'invited') throw new ApiError(422, 'They have already joined.');
  return update(id, { invitedAt: Date.now() });
}

/** Only a pending invite can be removed; people who joined are turned off instead. */
export async function cancelInvite(id) {
  await wait();
  requirePermission(P.TEAM, NOT_ALLOWED);
  const member = find(id);
  if (member.status !== 'invited') {
    throw new ApiError(422, 'They have already joined. Turn off their sign-in instead.');
  }
  setTeam((members) => members.filter((m) => m.id !== id));
  return { id };
}

export const teamKeys = { all: ['team'] };

export const useTeam = () => useQuery({ queryKey: teamKeys.all, queryFn: listTeam });

function useTeamMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  });
}

export const useInviteMember = () => useTeamMutation(inviteMember);
export const useChangeRole = () => useTeamMutation(changeRole);
export const useSetActive = () => useTeamMutation(setActive);
export const useResendInvite = () => useTeamMutation(resendInvite);
export const useCancelInvite = () => useTeamMutation(cancelInvite);
