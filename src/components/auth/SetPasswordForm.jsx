import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button } from '@/components/ui/Button';
import { newPasswordSchema } from '@/features/auth/schemas';
import { apiFieldError, fieldError } from '@/i18n';

/**
 * New password + repeat it, for the invite and reset pages. `onSave(password)`
 * calls the API; a refusal about the password shows under the field, any
 * other goes to `onError` (an expired link, for example).
 */
export function SetPasswordForm({ email, submitLabel, onSave, onError }) {
  const { t } = useTranslation('auth');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });

  const onSubmit = async ({ password }) => {
    try {
      await onSave(password);
    } catch (err) {
      if (err.field === 'password') setError('password', apiFieldError(err));
      else onError(err);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-10 space-y-7">
      {/* Lets password managers save the new password under the right email. */}
      <input type="hidden" name="username" autoComplete="username" value={email ?? ''} readOnly />
      <PasswordInput
        variant="line"
        label={t('setPassword.new')}
        autoComplete="new-password"
        autoFocus
        leftIcon={<Lock />}
        hint={t('setPassword.hint')}
        error={fieldError(errors.password)}
        {...register('password')}
      />
      <PasswordInput
        variant="line"
        label={t('setPassword.confirm')}
        autoComplete="new-password"
        leftIcon={<Lock />}
        error={fieldError(errors.confirm)}
        {...register('confirm')}
      />
      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={isSubmitting}
        className="bg-champagne text-espresso hover:bg-gold-light"
      >
        {submitLabel}
      </Button>
    </form>
  );
}
