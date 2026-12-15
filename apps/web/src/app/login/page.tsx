import type { Metadata } from 'next';
import { AuthForm } from '@/features/auth-by-email';

export const metadata: Metadata = { title: 'Вход — Family Budget' };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
