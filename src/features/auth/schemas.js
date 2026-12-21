import { z } from '@/lib/zod';
import { errorCode } from '@/i18n';

// Messages are error codes (locales/<lang>/errors.json); screens show them
// with fieldError(), so they follow the admin language.

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'EMAIL_REQUIRED')
  .pipe(z.email('EMAIL_FORMAT'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'PASSWORD_REQUIRED'),
  remember: z.boolean(),
});

export const forgotPasswordSchema = z.object({ email });

/** Choosing a password (invite, reset): long rather than complicated, like the backend. */
export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, errorCode('PASSWORD_TOO_SHORT', { min: 10 }))
      .max(128, errorCode('PASSWORD_TOO_LONG', { max: 128 })),
    confirm: z.string().min(1, 'PASSWORD_CONFIRM_REQUIRED'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'PASSWORDS_DIFFERENT' });
