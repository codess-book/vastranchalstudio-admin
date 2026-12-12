import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { AuthHeading } from '@/components/auth/AuthHeading';
import { FormAlert } from '@/components/auth/FormAlert';
import { SetPasswordForm } from '@/components/auth/SetPasswordForm';
import { Spinner } from '@/components/ui/Spinner';
import { acceptInvite, checkInvite } from '@/features/auth/authApi';
import { sessionStore, signOut } from '@/features/auth/session';
import { useLinkToken } from '@/features/auth/useLinkToken';

/** /invite#token: someone the owner added chooses their password. */
export default function AcceptInvitePage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const token = useLinkToken();
  const [error, setError] = useState(null);

  const invite = useQuery({
    queryKey: ['invite', token],
    queryFn: () => checkInvite({ token }).then((res) => res.data),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });

  const back = (
    <Link
      to="/login"
      className="mt-8 inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-champagne uppercase hover:text-cream"
    >
      <ArrowLeft className="size-4" /> {t('forgot.back')}
    </Link>
  );

  if (invite.isLoading) {
    return <Spinner className="mx-auto size-6 text-champagne" />;
  }

  if (!invite.data) {
    const invalid = !token || invite.error?.code === 'INVITE_LINK_INVALID';
    return (
      <>
        <AuthHeading
          eyebrow={t('invite.eyebrow')}
          titleKey={invalid ? 'invite.badTitle' : 'invite.errorTitle'}
        >
          {invalid && <p>{t('invite.badText')}</p>}
        </AuthHeading>
        {!invalid && invite.error && <FormAlert className="mt-6">{invite.error.message}</FormAlert>}
        {back}
      </>
    );
  }

  const { name, email, role } = invite.data;
  const save = async (password) => {
    await acceptInvite({ token, password });
    // Someone else signed in on this computer: sign them out first.
    if (sessionStore.get().user) await signOut().catch(() => {});
    navigate('/login', { replace: true, state: { email, notice: 'joined' } });
  };

  return (
    <>
      <AuthHeading
        eyebrow={t('invite.eyebrow')}
        titleKey="invite.title"
        values={{ name: name.split(' ')[0] }}
      >
        <p>
          <Trans
            t={t}
            i18nKey="invite.intro"
            values={{ email, role: t(`common:roles.${role}.label`) }}
            components={{ b: <span className="font-medium text-cream" /> }}
          />
        </p>
      </AuthHeading>
      {error && <FormAlert className="mt-6">{error.message}</FormAlert>}
      <SetPasswordForm
        email={email}
        submitLabel={t('invite.submit')}
        onSave={save}
        onError={setError}
      />
    </>
  );
}
