import { z } from 'zod';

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
