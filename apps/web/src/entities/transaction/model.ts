'use client';

import { useQuery } from '@tanstack/react-query';
import type { Category, CategoryType } from '@/entities/category';
import { api } from '@/shared/api';
import { toDay } from '@/shared/lib';

export type Transaction = {
  id: string;
  /** Decimal string with two digits: money never becomes a float on the way. */
  amount: string;
  type: CategoryType;
  date: string;
  note: string | null;
  categoryId: string;
  createdAt: string;
  category: Category;
};

type Part = {
  total: string;
  byCategory: { categoryId: string; categoryName: string; amount: string }[];
};

export type Summary = { income: Part; expense: Part; balance: string };

/** Prefix of every query below: invalidate it after a change. */
export const transactionsKey = ['transactions'] as const;

export function monthRange(month: Date) {
  const year = month.getFullYear();
  const index = month.getMonth();
  return {
    dateFrom: toDay(new Date(year, index, 1)),
    dateTo: toDay(new Date(year, index + 1, 0)),
  };
}

/** Transactions of one type in the month, newest first. */
export function useTransactions(type: CategoryType, month: Date) {
  const { dateFrom, dateTo } = monthRange(month);
  return useQuery({
    queryKey: [...transactionsKey, 'list', type, dateFrom],
    queryFn: async () => {
      const query = new URLSearchParams({ type, dateFrom, dateTo });
      return (await api<{ data: Transaction[] }>(`/transactions?${query}`))
        .data;
    },
  });
}

/** Totals of the month, added up by the API. */
export function useSummary(month: Date) {
  const year = month.getFullYear();
  const number = month.getMonth() + 1;
  return useQuery({
    queryKey: [...transactionsKey, 'summary', year, number],
    queryFn: () =>
      api<Summary>(`/transactions/summary?month=${number}&year=${year}`),
  });
}
