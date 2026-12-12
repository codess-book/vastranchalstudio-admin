import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/apiClient';

/**
 * Who may sign in to this admin. Owner only (the API answers others with
 * TEAM_OWNER_ONLY):
 *   GET    /admin/team                  POST /admin/team          (invite)
 *   PATCH  /admin/team/:id              { role } | { status }
 *   POST   /admin/team/:id/resend       DELETE /admin/team/:id    (pending invite only)
 * The backend checks the role on every request, so a change applies from the
 * person's next click; turning someone off also ends their open sessions.
 *
 * Invite and resend also return { inviteLink } for the owner to share.
 *
 * Member: { id, name, email, role, status: active | invited | deactivated,
 *   addedAt, addedBy: { id, name } | null, invitedAt, joinedAt, lastSignInAt, isMe }
 * (times in ms, like the rest of the admin).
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

const ms = (iso) => (iso ? Date.parse(iso) : null);

const toMember = (member) => ({
  ...member,
  addedAt: ms(member.addedAt),
  invitedAt: ms(member.invitedAt),
  joinedAt: ms(member.joinedAt),
  lastSignInAt: ms(member.lastSignInAt),
});

export async function listTeam() {
  const { data } = await apiClient.get('/admin/team');
  return { members: data.members.map(toMember), ownerCount: data.ownerCount };
}

/** Adds them and emails a link to choose their password. */
export async function inviteMember({ name, email, role }) {
  const { data } = await apiClient.post('/admin/team', { name, email, role });
  return toMember(data);
}

export async function changeRole({ id, role }) {
  const { data } = await apiClient.patch(`/admin/team/${id}`, { role });
  return toMember(data);
}

/** Turn sign-in off or back on. Their history (orders they handled) stays. */
export async function setActive({ id, active }) {
  const { data } = await apiClient.patch(`/admin/team/${id}`, {
    status: active ? 'active' : 'deactivated',
  });
  return toMember(data);
}

/** A fresh link; the old one stops working. */
export async function resendInvite(id) {
  const { data } = await apiClient.post(`/admin/team/${id}/resend`);
  return toMember(data);
}

/** Only a pending invite can be removed; people who joined are turned off instead. */
export async function cancelInvite(id) {
  const { data } = await apiClient.delete(`/admin/team/${id}`);
  return data;
}

/** A fresh link to send on WhatsApp, without an email. The earlier link stops working. */
export async function createInviteLink(id) {
  const { data } = await apiClient.post(`/admin/team/${id}/link`);
  return data;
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
export const useCreateInviteLink = () => useTeamMutation(createInviteLink);
