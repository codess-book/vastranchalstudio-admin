import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { AuthHeading } from '@/components/auth/AuthHeading';
import { FormAlert } from '@/components/auth/FormAlert';
import { SetPasswordForm } from '@/components/auth/SetPasswordForm';
import { resetPassword } from '@/features/auth/authApi';
import { sessionStore, signOut } from '@/features/auth/session';
import { useLinkToken } from '@/features/auth/useLinkToken';

/** /reset-password#token: from the "forgot password" email. */
export default function ResetPasswordPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const token = useLinkToken();
  const [error, setError] = useState(token ? null : { code: 'RESET_LINK_INVALID' });

  const save = async (password) => {
    const { data } = await resetPassword({ token, password });
    // Someone else signed in on this computer: sign them out first.
    if (sessionStore.get().user) await signOut().catch(() => {});
    navigate('/login', { replace: true, state: { email: data.email, notice: 'passwordReset' } });
  };

  const linkDead = error?.code === 'RESET_LINK_INVALID';

  return (
    <>
      <AuthHeading
        eyebrow={t('reset.eyebrow')}
        titleKey={linkDead ? 'reset.badTitle' : 'reset.title'}
      >
        <p>{linkDead ? t('reset.badText') : t('reset.intro')}</p>
      </AuthHeading>
      {linkDead ? (
        <Link
          to="/forgot-password"
          className="mt-8 inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-champagne uppercase hover:text-cream"
        >
          {t('reset.newLink')}
        </Link>
      ) : (
        <>
          {error && <FormAlert className="mt-6">{error.message}</FormAlert>}
          <SetPasswordForm submitLabel={t('reset.submit')} onSave={save} onError={setError} />
        </>
      )}
      <Link
        to="/login"
        className="mt-8 flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-champagne uppercase hover:text-cream"
      >
        <ArrowLeft className="size-4" /> {t('forgot.back')}
      </Link>
    </>
  );
}
