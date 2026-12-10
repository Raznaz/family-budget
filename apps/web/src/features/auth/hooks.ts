'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { LoginValues, RegisterValues } from './schemas';

export type User = {
  id: string;
  email: string;
  name: string | null;
  currency: string;
};

const meKey = ['me'] as const;

export function useMe() {
  return useQuery({ queryKey: meKey, queryFn: () => api<User>('/auth/me') });
}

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
      queryClient.setQueryData(meKey, user);
      router.replace('/');
    },
  });
}

export const useLogin = () => useOpenSession<LoginValues>('/auth/login');
export const useRegister = () =>
  useOpenSession<RegisterValues>('/auth/register');

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      // Drop every cached private response before leaving.
      queryClient.clear();
      router.replace('/login');
    },
  });
}
