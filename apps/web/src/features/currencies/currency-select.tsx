'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useMe, type User } from '@/features/auth/hooks';

type Currencies = {
  default: string;
  currencies: { code: string; name: string }[];
};

export function CurrencySelect({ className }: { className?: string }) {
  const queryClient = useQueryClient();
  const { data: user } = useMe();
  const { data } = useQuery({
    queryKey: ['currencies'],
    queryFn: () => api<Currencies>('/currencies'),
    staleTime: Infinity,
  });
  const update = useMutation({
    mutationFn: (currency: string) =>
      api<User>('/users/me/currency', { method: 'PATCH', body: { currency } }),
    onSuccess: (updated) => queryClient.setQueryData(['me'], updated),
  });

  if (!user || !data) return null;
  return (
    <select
      aria-label="Валюта"
      value={user.currency}
      disabled={update.isPending}
      onChange={(e) => update.mutate(e.target.value)}
      className={className}
    >
      {data.currencies.map(({ code, name }) => (
        <option key={code} value={code} className="text-ink">
          {code} — {name}
        </option>
      ))}
    </select>
  );
}
