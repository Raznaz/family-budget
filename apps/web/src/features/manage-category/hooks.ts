'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import {
  categoriesKey,
  type Category,
  type CategoryType,
} from '@/entities/category';
import type { CategoryValues } from './schemas';

function useInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: categoriesKey });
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
