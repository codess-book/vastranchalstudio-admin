import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { requestPasswordReset } from '@/features/auth/authApi';
import { forgotPasswordSchema } from '@/features/auth/schemas';

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    await requestPasswordReset({ email });
    setSentTo(email);
  };

  const back = (
    <Link
      to="/login"
      className="mt-8 inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-champagne uppercase hover:text-cream"
    >
      <ArrowLeft className="size-4" /> Back to sign in
    </Link>
  );

  if (sentTo) {
    return (
      <>
        <span className="grid size-14 place-items-center rounded-full bg-champagne/15 text-champagne ring-1 ring-champagne/30">
          <MailCheck className="size-6" />
        </span>
        <h1 className="mt-6 animate-rise font-serif text-[2.75rem] leading-[1.05] font-light text-cream">
          Check your <em className="text-champagne">email</em>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-cream/65">
          If <span className="font-medium text-cream">{sentTo}</span> belongs to a team account, a
          link to set a new password is on its way. It works for 30 minutes.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-cream/65">
          Nothing arrived? Check spam, or ask the store owner to reset it from Team.
        </p>
        {back}
      </>
    );
  }

  return (
    <>
      <p className="flex animate-rise items-center gap-3 text-[0.6875rem] font-medium tracking-[0.35em] text-champagne uppercase [animation-delay:150ms]">
        <span aria-hidden="true" className="h-px w-8 bg-champagne/70" />
        Forgot it?
      </p>
      <h1 className="mt-4 animate-rise font-serif text-[2.75rem] leading-[1.05] font-light text-cream [animation-delay:250ms]">
        Reset your <em className="text-champagne">password</em>
      </h1>
      <p className="mt-3 animate-rise text-sm leading-relaxed text-cream/60 [animation-delay:350ms]">
        Enter your work email and we’ll send you a link to set a new password.
      </p>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-10 animate-rise space-y-8 [animation-delay:450ms]"
      >
        <Input
          variant="line"
          label="Work email"
          type="email"
          autoComplete="username"
          autoFocus
          leftIcon={<Mail />}
          placeholder="you@vastranchal.in"
          error={errors.email?.message}
          {...register('email')}
        />
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          className="bg-champagne text-espresso hover:bg-gold-light"
        >
          Send reset link
        </Button>
      </form>
      {back}
    </>
  );
}
