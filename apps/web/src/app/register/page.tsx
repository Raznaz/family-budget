import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AuthForm } from '@/features/auth-by-email';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: `${t('register')} — Family Budget` };
}

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
