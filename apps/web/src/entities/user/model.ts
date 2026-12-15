'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';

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

// The cached profile is owned by this entity; features write it through here.
export function setMe(queryClient: QueryClient, user: User) {
  queryClient.setQueryData(meKey, user);
}
