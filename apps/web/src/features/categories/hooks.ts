'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { CategoryValues } from './schemas';

export type CategoryType = 'INCOME' | 'EXPENSE';

export type Category = {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string | null;
};

export type CategoryOptions = { icons: string[]; colors: string[] };

const listKey = ['categories'] as const;

export function useCategories() {
  return useQuery({
    queryKey: listKey,
    queryFn: () => api<Category[]>('/categories'),
  });
}

// Icon keys and palette come from the API: one list, no copy to keep in step.
export function useCategoryOptions() {
  return useQuery({
    queryKey: ['categories', 'options'],
    queryFn: () => api<CategoryOptions>('/categories/options'),
    staleTime: Infinity,
  });
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: listKey });
}

export function useCreateCategory() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (values: CategoryValues & { type: CategoryType }) =>
      api<Category>('/categories', { method: 'POST', body: values }),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (values: CategoryValues) =>
      api<Category>(`/categories/${id}`, { method: 'PATCH', body: values }),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/categories/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
}
