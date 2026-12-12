import { Check, Mail, Minus, Share2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ShareInviteModal } from '@/components/team/ShareInviteModal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { ROLES } from '@/config/permissions';
import {
  ROLE_GUIDE,
  ROLE_IDS,
  useCancelInvite,
  useChangeRole,
  useCreateInviteLink,
  useInviteMember,
  useResendInvite,
  useSetActive,
  useTeam,
} from '@/features/team/teamApi';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

/** "See sales" -> "see sales", to run a list into one sentence. */
const lower = (line) => line.charAt(0).toLowerCase() + line.slice(1);
const firstName = (name) => name.split(' ')[0];
const roleLabel = (role) => ROLES[role]?.label ?? role;
const initials = (name) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

/** What each role can and can't do, side by side. */
function RoleGuide() {
  return (
    <Card
      title="What each role can do"
      description="Give each person the smallest role that lets them do their job."
      bodyClassName="grid grid-cols-1 gap-5 md:grid-cols-3"
    >
      {ROLE_GUIDE.map((role) => (
        <div key={role.id} className="text-sm">
          <p className="font-medium text-ink">{roleLabel(role.id)}</p>
          <p className="mb-2 text-xs text-muted">{role.example}</p>
          <ul className="space-y-1">
            {role.can.map((line) => (
              <li key={line} className="flex gap-2 text-ink">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-label="Can" />
                {line}
              </li>
            ))}
            {role.cannot.map((line) => (
              <li key={line} className="flex gap-2 text-muted">
                <Minus className="mt-0.5 size-4 shrink-0" aria-label="Can’t" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Card>
  );
}

function RoleSelect({ value, onChange, ...props }) {
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} {...props}>
      {ROLE_IDS.map((id) => (
        <option key={id} value={id}>
          {roleLabel(id)}
        </option>
      ))}
    </Select>
  );
}

function InviteModal({ onClose, onInvited }) {
  const invite = useInviteMember();
  const [form, setForm] = useState({ name: '', email: '', role: 'staff' });
  const [error, setError] = useState(null);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError(null);
  };
  const submit = (e) => {
    e.preventDefault();
    invite.mutate(form, {
      onSuccess: (member) => {
        toast.success(`Invite sent to ${member.email}`);
        onInvited(member);
      },
      onError: (err) => setError(err),
    });
  };
  const fieldError = (field) => (error?.field === field ? error.message : undefined);
  const guide = ROLE_GUIDE.find((r) => r.id === form.role);

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title="Invite someone"
      description="They get an email with a link to set their own password. The link works for 7 days."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input
          label="Their name"
          value={form.name}
          onChange={(e) => set('name')(e.target.value)}
          error={fieldError('name')}
          autoComplete="off"
          autoFocus
        />
        <Input
          label="Their email"
          type="email"
          inputMode="email"
          value={form.email}
          onChange={(e) => set('email')(e.target.value)}
          error={fieldError('email')}
          hint="The one they will sign in with. A Gmail address also lets them use “Sign in with Google”."
          autoComplete="off"
        />
        <RoleSelect
          label="What they can do"
          value={form.role}
          onChange={set('role')}
          error={fieldError('role')}
          hint={guide && `${guide.example}: ${guide.can.map(lower).join(', ')}.`}
        />
        {error && !error.field && (
          <p role="alert" className="text-sm text-danger">
            {error.message}
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="gold" loading={invite.isPending}>
            <Mail className="size-4" /> Send invite
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Confirms a role change, spelling out what it means for them. */
function RoleModal({ member, role, onClose }) {
  const change = useChangeRole();
  const guide = ROLE_GUIDE.find((r) => r.id === role);
  const name = firstName(member.name);
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Make ${name} ${roleLabel(role)}?`}
      description="It starts from their next click. They don’t need to sign in again."
    >
      <p className="mb-2 text-sm font-medium text-ink">{name} will be able to:</p>
      <ul className="mb-6 space-y-1 text-sm text-ink">
        {guide.can.map((line) => (
          <li key={line} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" />
            {line}
          </li>
        ))}
        {guide.cannot.map((line) => (
          <li key={line} className="flex gap-2 text-muted">
            <Minus className="mt-0.5 size-4 shrink-0" />
            Not: {lower(line)}
          </li>
        ))}
      </ul>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="gold"
          loading={change.isPending}
          onClick={() =>
            change.mutate(
              { id: member.id, role },
              {
                onSuccess: () => {
                  toast.success(`${name} is now ${roleLabel(role)}`);
                  onClose();
                },
                onError: (err) => {
                  toast.error(err.message);
                  onClose();
                },
              },
            )
          }
        >
          Make {roleLabel(role)}
        </Button>
      </div>
    </Modal>
  );
}

function TurnOffModal({ member, onClose }) {
  const setActive = useSetActive();
  const name = firstName(member.name);
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Turn off ${name}’s sign-in?`}
      description={`${name} is signed out everywhere and can’t sign in again. Orders, returns and notes they handled stay as they are. You can turn them back on any time.`}
    >
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Keep access
        </Button>
        <Button
          variant="primary"
          loading={setActive.isPending}
          onClick={() =>
            setActive.mutate(
              { id: member.id, active: false },
              {
                onSuccess: () => {
                  toast.success(`${name} can no longer sign in`);
                  onClose();
                },
                onError: (err) => {
                  toast.error(err.message);
                  onClose();
                },
              },
            )
          }
        >
          Turn off sign-in
        </Button>
      </div>
    </Modal>
  );
}

function statusLine(member) {
  if (member.status === 'invited') {
    return `Invite sent ${timeAgo(member.invitedAt)} · hasn’t joined yet`;
  }
  if (member.status === 'deactivated') return 'Sign-in turned off';
  if (member.isMe) return 'This is you';
  return member.lastSignInAt
    ? `Last signed in ${timeAgo(member.lastSignInAt)}`
    : 'Not signed in yet';
}

function MemberRow({ member, onRole, onTurnOff, onShare }) {
  const { t } = useTranslation('team');
  const shareLink = useCreateInviteLink();
  const setActive = useSetActive();
  const resend = useResendInvite();
  const cancel = useCancelInvite();
  const name = firstName(member.name);
  const off = member.status === 'deactivated';
  const invited = member.status === 'invited';
  const fail = (err) => toast.error(err.message);

  return (
    <li
      className={cn(
        'flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5',
        off && 'bg-cream/60',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          aria-hidden
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-full text-sm font-medium',
            off ? 'bg-line text-muted' : 'bg-gold-light text-gold-dark',
          )}
        >
          {initials(member.name)}
        </span>
        <div className="min-w-0">
          <p className={cn('truncate font-medium', off ? 'text-muted' : 'text-ink')}>
            {member.name}
            {member.isMe && <span className="ml-1.5 text-xs font-normal text-muted">(you)</span>}
          </p>
          <p className="truncate text-xs text-muted">{member.email}</p>
          <p
            className={cn(
              'mt-0.5 text-xs',
              invited ? 'font-medium text-gold-dark' : off ? 'text-danger' : 'text-muted',
            )}
          >
            {statusLine(member)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {member.isMe || off ? (
          <span className="px-2 text-sm text-ink">{roleLabel(member.role)}</span>
        ) : (
          <RoleSelect
            aria-label={`What ${name} can do`}
            value={member.role}
            onChange={(role) => role !== member.role && onRole(member, role)}
            className="w-32 sm:w-36"
            selectClassName="h-9 text-sm pl-3"
          />
        )}
        {invited && (
          <>
            <Button
              size="sm"
              variant="outline"
              loading={resend.isPending}
              onClick={() =>
                resend.mutate(member.id, {
                  onSuccess: () => toast.success(`Invite sent again to ${member.email}`),
                  onError: fail,
                })
              }
            >
              Send again
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={shareLink.isPending}
              onClick={() =>
                shareLink.mutate(member.id, {
                  onSuccess: ({ inviteLink }) => onShare({ member, link: inviteLink, fresh: true }),
                  onError: fail,
                })
              }
            >
              <Share2 className="size-4" /> {t('share.button')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              loading={cancel.isPending}
              onClick={() =>
                cancel.mutate(member.id, {
                  onSuccess: () => toast.success(`Invite for ${name} cancelled`),
                  onError: fail,
                })
              }
            >
              Cancel invite
            </Button>
          </>
        )}
        {member.status === 'active' && !member.isMe && (
          <Button size="sm" variant="ghost" onClick={() => onTurnOff(member)}>
            Turn off
          </Button>
        )}
        {off && (
          <Button
            size="sm"
            variant="outline"
            loading={setActive.isPending}
            onClick={() =>
              setActive.mutate(
                { id: member.id, active: true },
                {
                  onSuccess: () => toast.success(`${name} can sign in again`),
                  onError: fail,
                },
              )
            }
          >
            Turn back on
          </Button>
        )}
      </div>
    </li>
  );
}

export default function TeamPage() {
  useTranslation('team'); // loads the words for the share box with the page
  const { data, isPending } = useTeam();
  const [inviting, setInviting] = useState(false);
  const [roleChange, setRoleChange] = useState(null);
  const [turningOff, setTurningOff] = useState(null);
  const [sharing, setSharing] = useState(null);
  const members = data?.members ?? [];
  const active = members.filter((m) => m.status === 'active').length;
  const invited = members.filter((m) => m.status === 'invited').length;

  return (
    <>
      <PageHeader
        title="Team"
        description="Who can sign in to this admin, and what each person can do. Shoppers never see this."
        actions={
          <Button variant="gold" onClick={() => setInviting(true)} className="shrink-0">
            <UserPlus className="size-4" /> Invite someone
          </Button>
        }
      />

      <div className="space-y-6">
        <Card
          title="People"
          description={
            data
              ? `${active} can sign in${invited ? ` · ${invited} invite${invited === 1 ? '' : 's'} waiting` : ''}`
              : undefined
          }
          bodyClassName="p-0"
        >
          {isPending ? (
            <div className="space-y-3 p-5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {members.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  onRole={(m, role) => setRoleChange({ member: m, role })}
                  onTurnOff={setTurningOff}
                  onShare={setSharing}
                />
              ))}
            </ul>
          )}
        </Card>

        <RoleGuide />

        <p className="text-xs text-muted">
          Someone leaving? Turn off their sign-in rather than sharing your own password. Everyone
          signs in with their own email, so the order history always shows who did what.
        </p>
      </div>

      {inviting && (
        <InviteModal
          onClose={() => setInviting(false)}
          onInvited={(member) => {
            setInviting(false);
            setSharing({ member, link: member.inviteLink });
          }}
        />
      )}
      {sharing && <ShareInviteModal {...sharing} onClose={() => setSharing(null)} />}
      {roleChange && (
        <RoleModal
          member={roleChange.member}
          role={roleChange.role}
          onClose={() => setRoleChange(null)}
        />
      )}
      {turningOff && <TurnOffModal member={turningOff} onClose={() => setTurningOff(null)} />}
    </>
  );
}
