import type { useTranslations } from 'next-intl';
import { z } from 'zod';

// Built per render with the `auth.validation` translator so errors follow the language.
type Translate = ReturnType<typeof useTranslations<'auth.validation'>>;

export function createAuthSchemas(t: Translate) {
  const email = z
    .string()
    .trim()
    .pipe(z.email(t('email')));
  return {
    loginSchema: z.object({
      email,
      password: z.string().min(1, t('passwordRequired')),
    }),
    registerSchema: z.object({
      email,
      password: z.string().min(8, t('passwordMin')).max(128),
      name: z.string().trim().max(100, t('nameMax')).optional(),
    }),
  };
}

export type RegisterValues = z.input<
  ReturnType<typeof createAuthSchemas>['registerSchema']
>;

export type LoginValues = z.input<
  ReturnType<typeof createAuthSchemas>['loginSchema']
>;
