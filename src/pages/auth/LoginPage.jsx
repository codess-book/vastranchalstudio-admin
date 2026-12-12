import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { FormAlert } from '@/components/auth/FormAlert';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { DEMO_ACCOUNTS, LOCK_MINUTES, loginWithPassword } from '@/features/auth/authApi';
import { loginSchema } from '@/features/auth/schemas';
import { REMEMBER_DAYS, safeRedirect, startSession, useAdminAuth } from '@/features/auth/session';
import { fieldError } from '@/i18n';

const REASON_TONES = { expired: 'info', signed_out: 'success' };

export default function LoginPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const location = useLocation();
  const { reason } = useAdminAuth();
  const [error, setError] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: location.state?.email ?? '', password: '', remember: false },
  });

  const onSubmit = async (values) => {
    setError(null);
    try {
      const { data } = await loginWithPassword(values);
      startSession(data.user, data.expiresAt);
      toast.success(t('login.welcomeToast', { name: data.user.name.split(' ')[0] }));
      navigate(safeRedirect(location.state?.from), { replace: true });
    } catch (err) {
      setError(err);
    }
  };

  const fillDemo = (account) => {
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
    setError(null);
  };

  // Just set a password (invite or reset), or the last session ended.
  const notice = location.state?.notice;
  const note = error
    ? null
    : notice
      ? { tone: 'success', text: t(`login.notice.${notice}`) }
      : REASON_TONES[reason] && { tone: REASON_TONES[reason], text: t(`login.reason.${reason}`) };

  const rise = (ms) => ({ animationDelay: `${ms}ms` });

  return (
    <>
      <p
        className="flex animate-rise items-center gap-3 text-[0.6875rem] font-medium tracking-[0.35em] text-champagne uppercase"
        style={rise(150)}
      >
        <span aria-hidden="true" className="h-px w-8 bg-champagne/70" />
        {t('login.eyebrow')}
      </p>
      <h1
        className="mt-4 animate-rise font-serif text-[2.75rem] leading-[1.05] font-light text-cream"
        style={rise(250)}
      >
        <Trans t={t} i18nKey="login.title" components={{ em: <em className="text-champagne" /> }} />
      </h1>
      <p className="mt-3 animate-rise text-sm leading-relaxed text-cream/60" style={rise(350)}>
        {t('login.intro')}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-10 space-y-7">
        {note && <FormAlert tone={note.tone}>{note.text}</FormAlert>}
        {error && (
          <FormAlert>
            {error.message}
            {error.params?.attemptsLeft > 0 && error.params.attemptsLeft <= 2 && (
              <span className="mt-1 block text-xs">
                {t('login.attemptsLeft', {
                  count: error.params.attemptsLeft,
                  minutes: LOCK_MINUTES,
                })}
              </span>
            )}
          </FormAlert>
        )}

        <div className="animate-rise" style={rise(450)}>
          <Input
            variant="line"
            label={t('workEmail')}
            type="email"
            autoComplete="username"
            autoFocus
            placeholder="you@vastranchal.in"
            leftIcon={<Mail />}
            error={fieldError(errors.email)}
            {...register('email')}
          />
        </div>
        <div className="animate-rise" style={rise(550)}>
          <PasswordInput
            variant="line"
            label={t('login.password')}
            autoComplete="current-password"
            placeholder={t('login.passwordPlaceholder')}
            leftIcon={<Lock />}
            error={fieldError(errors.password)}
            {...register('password')}
          />
        </div>

        <div
          className="flex animate-rise flex-wrap items-center justify-between gap-3"
          style={rise(650)}
        >
          <Checkbox
            label={t('login.remember', { count: REMEMBER_DAYS })}
            title={t('login.rememberHint')}
            className="text-sm text-cream/75 [&_input]:accent-champagne"
            {...register('remember')}
          />
          <Link
            to="/forgot-password"
            className="text-sm text-champagne underline-offset-4 hover:underline"
          >
            {t('login.forgot')}
          </Link>
        </div>

        <div className="animate-rise pt-2" style={rise(750)}>
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={isSubmitting}
            className="group/btn overflow-hidden bg-champagne text-espresso hover:bg-gold-light"
          >
            {/* A soft light sweeps across on hover. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/45 opacity-0 transition-[left,opacity] duration-700 ease-out group-hover/btn:left-[120%] group-hover/btn:opacity-100"
            />
            {t('login.submit')}
            <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />
          </Button>
        </div>
      </form>

      {DEMO_ACCOUNTS.length > 0 && (
        <div className="mt-10 animate-rise" style={rise(900)}>
          <p className="flex items-center gap-3 text-[0.6875rem] tracking-[0.2em] text-cream/40 uppercase">
            <span aria-hidden="true" className="h-px flex-1 bg-cream/15" />
            {t('login.demo')}
            <span aria-hidden="true" className="h-px flex-1 bg-cream/15" />
          </p>
          <div className="mt-4 flex justify-center gap-6">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.role}
                type="button"
                onClick={() => fillDemo(account)}
                title={`${account.email} · ${account.password}`}
                className="border-b border-transparent pb-0.5 text-xs font-medium tracking-[0.15em] text-cream/70 uppercase transition-colors hover:border-champagne hover:text-champagne"
              >
                {t(`common:roles.${account.role}.label`)}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
