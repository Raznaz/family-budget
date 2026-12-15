'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';

export type CategoryType = 'INCOME' | 'EXPENSE';

export type Category = {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string | null;
};

export type CategoryOptions = { icons: string[]; colors: string[] };

export const categoriesKey = ['categories'] as const;

export function useCategories() {
  return useQuery({
    queryKey: categoriesKey,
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
