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
import {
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

const firstName = (name) => name.split(' ')[0];
const initials = (name) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

/** What a role can and can't do, in the admin language (team:guide.<role>). */
function useRoles() {
  const { t } = useTranslation('team');
  return {
    label: (role) => t(`common:roles.${role}.label`, { defaultValue: role }),
    guide: (role) => ({
      id: role,
      example: t(`guide.${role}.example`),
      can: t(`guide.${role}.can`, { returnObjects: true }),
      cannot: t(`guide.${role}.cannot`, { returnObjects: true }),
    }),
  };
}

/** What each role can and can't do, side by side. */
function RoleGuide() {
  const { t } = useTranslation('team');
  const roles = useRoles();
  return (
    <Card
      title={t('guide.title')}
      description={t('guide.description')}
      bodyClassName="grid grid-cols-1 gap-5 md:grid-cols-3"
    >
      {ROLE_IDS.map((id) => {
        const role = roles.guide(id);
        return (
          <div key={id} className="text-sm">
            <p className="font-medium text-ink">{roles.label(id)}</p>
            <p className="mb-2 text-xs text-muted">{role.example}</p>
            <ul className="space-y-1">
              {role.can.map((line) => (
                <li key={line} className="flex gap-2 text-ink">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-success"
                    aria-label={t('guide.can')}
                  />
                  {line}
                </li>
              ))}
              {role.cannot.map((line) => (
                <li key={line} className="flex gap-2 text-muted">
                  <Minus className="mt-0.5 size-4 shrink-0" aria-label={t('guide.cannot')} />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </Card>
  );
}

function RoleSelect({ value, onChange, ...props }) {
  const roles = useRoles();
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} {...props}>
      {ROLE_IDS.map((id) => (
        <option key={id} value={id}>
          {roles.label(id)}
        </option>
      ))}
    </Select>
  );
}

function InviteModal({ onClose, onInvited }) {
  const { t } = useTranslation('team');
  const roles = useRoles();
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
        toast.success(t('invite.sent', { email: member.email }));
        onInvited(member);
      },
      onError: (err) => setError(err),
    });
  };
  const fieldError = (field) => (error?.field === field ? error.message : undefined);
  const guide = roles.guide(form.role);

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('invite.title')}
      description={t('invite.description')}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input
          label={t('invite.name')}
          value={form.name}
          onChange={(e) => set('name')(e.target.value)}
          error={fieldError('name')}
          autoComplete="off"
          autoFocus
        />
        <Input
          label={t('invite.email')}
          type="email"
          inputMode="email"
          value={form.email}
          onChange={(e) => set('email')(e.target.value)}
          error={fieldError('email')}
          hint={t('invite.emailHint')}
          autoComplete="off"
        />
        <RoleSelect
          label={t('invite.role')}
          value={form.role}
          onChange={set('role')}
          error={fieldError('role')}
          hint={`${guide.example}: ${guide.can.join(', ')}.`}
        />
        {error && !error.field && (
          <p role="alert" className="text-sm text-danger">
            {error.message}
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button type="submit" variant="gold" loading={invite.isPending}>
            <Mail className="size-4" /> {t('invite.send')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Confirms a role change, spelling out what it means for them. */
function RoleModal({ member, role, onClose }) {
  const { t } = useTranslation('team');
  const roles = useRoles();
  const change = useChangeRole();
  const guide = roles.guide(role);
  const name = firstName(member.name);
  const label = roles.label(role);
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('role.title', { name, role: label })}
      description={t('role.description')}
    >
      <p className="mb-2 text-sm font-medium text-ink">{t('role.willBeAble', { name })}</p>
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
            {t('role.not', { line })}
          </li>
        ))}
      </ul>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          {t('common:actions.cancel')}
        </Button>
        <Button
          variant="gold"
          loading={change.isPending}
          onClick={() =>
            change.mutate(
              { id: member.id, role },
              {
                onSuccess: () => {
                  toast.success(t('role.done', { name, role: label }));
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
          {t('role.confirm', { role: label })}
        </Button>
      </div>
    </Modal>
  );
}

function TurnOffModal({ member, onClose }) {
  const { t } = useTranslation('team');
  const setActive = useSetActive();
  const name = firstName(member.name);
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('off.title', { name })}
      description={t('off.description', { name })}
    >
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          {t('off.keep')}
        </Button>
        <Button
          variant="primary"
          loading={setActive.isPending}
          onClick={() =>
            setActive.mutate(
              { id: member.id, active: false },
              {
                onSuccess: () => {
                  toast.success(t('off.done', { name }));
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
          {t('off.confirm')}
        </Button>
      </div>
    </Modal>
  );
}

function statusLine(member, t) {
  if (member.status === 'invited') return t('status.invited', { when: timeAgo(member.invitedAt) });
  if (member.status === 'deactivated') return t('status.off');
  if (member.isMe) return t('status.me');
  return member.lastSignInAt
    ? t('status.lastSignIn', { when: timeAgo(member.lastSignInAt) })
    : t('status.never');
}

function MemberRow({ member, onRole, onTurnOff, onShare }) {
  const { t } = useTranslation('team');
  const roles = useRoles();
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
            {member.isMe && (
              <span className="ml-1.5 text-xs font-normal text-muted">{t('you')}</span>
            )}
          </p>
          <p className="truncate text-xs text-muted">{member.email}</p>
          <p
            className={cn(
              'mt-0.5 text-xs',
              invited ? 'font-medium text-gold-dark' : off ? 'text-danger' : 'text-muted',
            )}
          >
            {statusLine(member, t)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {member.isMe || off ? (
          <span className="px-2 text-sm text-ink">{roles.label(member.role)}</span>
        ) : (
          <RoleSelect
            aria-label={t('whatCanDo', { name })}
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
                  onSuccess: () => toast.success(t('invite.sentAgain', { email: member.email })),
                  onError: fail,
                })
              }
            >
              {t('invite.again')}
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
                  onSuccess: () => toast.success(t('invite.cancelled', { name })),
                  onError: fail,
                })
              }
            >
              {t('invite.cancel')}
            </Button>
          </>
        )}
        {member.status === 'active' && !member.isMe && (
          <Button size="sm" variant="ghost" onClick={() => onTurnOff(member)}>
            {t('off.button')}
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
                  onSuccess: () => toast.success(t('on.done', { name })),
                  onError: fail,
                },
              )
            }
          >
            {t('on.button')}
          </Button>
        )}
      </div>
    </li>
  );
}

export default function TeamPage() {
  const { t } = useTranslation('team');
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
        title={t('title')}
        description={t('description')}
        actions={
          <Button variant="gold" onClick={() => setInviting(true)} className="shrink-0">
            <UserPlus className="size-4" /> {t('invite.title')}
          </Button>
        }
      />

      <div className="space-y-6">
        <Card
          title={t('people')}
          description={
            data
              ? [t('canSignIn', { count: active }), invited > 0 && t('waiting', { count: invited })]
                  .filter(Boolean)
                  .join(' · ')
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

        <p className="text-xs text-muted">{t('leaving')}</p>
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
