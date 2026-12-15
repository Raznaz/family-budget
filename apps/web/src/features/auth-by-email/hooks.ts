'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api } from '@/shared/api';
import { setMe, type User } from '@/entities/user';
import type { LoginValues, RegisterValues } from './schemas';

// Login and register both end with an open session: cache the profile and
// move into the app.
function useOpenSession<T extends LoginValues | RegisterValues>(
  path: '/auth/login' | '/auth/register',
) {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: (values: T) =>
      api<User>(path, { method: 'POST', body: values }),
    onSuccess: (user) => {
      setMe(queryClient, user);
      router.replace('/');
    },
  });
}

export const useLogin = () => useOpenSession<LoginValues>('/auth/login');
export const useRegister = () =>
  useOpenSession<RegisterValues>('/auth/register');
