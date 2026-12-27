'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { ApiError } from '@/shared/api';
import { useLogin, useRegister } from './hooks';
import { createAuthSchemas, type RegisterValues } from './schemas';

const ALT_HREF = { login: '/register', register: '/login' } as const;

function errorMessage(
  error: unknown,
  t: ReturnType<typeof useTranslations<'auth.errors'>>,
) {
  if (error instanceof ApiError) {
    if (error.status === 401) return t('401');
    if (error.status === 409) return t('409');
    if (error.status === 429) return t('429');
    if (error.status === 400) return error.message;
  }
  return t('generic');
}

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('auth.errors');
  const tValidation = useTranslations('auth.validation');
  const { loginSchema, registerSchema } = createAuthSchemas(tValidation);
  const login = useLogin();
  const register = useRegister();
  const mutation = isRegister ? register : login;

  const {
    register: field,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    // The login form is a subset of the register form's fields.
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
  });

  const onSubmit = handleSubmit((values) => {
    if (isRegister) {
      register.mutate({ ...values, name: values.name?.trim() || undefined });
    } else {
      login.mutate({ email: values.email, password: values.password });
    }
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
      <p className="mb-4 px-2 font-display text-2xl font-extrabold text-brand-700">
        {tCommon('appName')}
      </p>
      <div className="rounded-card border border-brand-200 bg-surface p-6 shadow-sm">
        <h1 className="font-display text-2xl font-bold">
          {t(`${mode}.title`)}
        </h1>

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          {isRegister && (
            <Field label={t('name')} error={errors.name?.message}>
              <input
                {...field('name')}
                type="text"
                autoComplete="name"
                aria-invalid={!!errors.name}
                className={inputClass}
              />
            </Field>
          )}
          <Field label={t('email')} error={errors.email?.message}>
            <input
              {...field('email')}
              type="email"
              autoComplete="email"
              aria-invalid={!!errors.email}
              className={inputClass}
            />
          </Field>
          <Field label={t('password')} error={errors.password?.message}>
            <input
              {...field('password')}
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              aria-invalid={!!errors.password}
              className={inputClass}
            />
          </Field>

          {mutation.isError && (
            <p role="alert" className="text-sm text-expense">
              {errorMessage(mutation.error, tErrors)}
            </p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full rounded-xl bg-brand-500 px-5 py-3 font-bold text-white transition-colors hover:bg-brand-600 disabled:opacity-50"
          >
            {mutation.isPending ? t('pending') : t(`${mode}.submit`)}
          </button>
        </form>

        <p className="mt-6 text-sm text-ink-muted">
          {t(`${mode}.altText`)}{' '}
          <Link
            href={ALT_HREF[mode]}
            className="font-bold text-brand-500 underline"
          >
            {t(`${mode}.altLabel`)}
          </Link>
        </p>
      </div>
    </main>
  );
}

const inputClass =
  'mt-1.5 block w-full rounded-xl border border-brand-200 bg-surface px-4 py-3 text-base font-normal aria-[invalid=true]:border-expense';

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block font-bold text-ink-muted">
      {label}
      {children}
      {error && (
        <span role="alert" className="mt-1 block font-normal text-expense">
          {error}
        </span>
      )}
    </label>
  );
}
