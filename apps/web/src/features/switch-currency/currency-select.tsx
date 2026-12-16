'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { setMe, useMe, type User } from '@/entities/user';

type Currencies = {
  default: string;
  currencies: { code: string }[];
};

export function CurrencySelect({ className }: { className?: string }) {
  const queryClient = useQueryClient();
  const t = useTranslations('profile');
  const locale = useLocale();
  const { data: user } = useMe();
  const { data } = useQuery({
    queryKey: ['currencies'],
    queryFn: () => api<Currencies>('/currencies'),
    staleTime: Infinity,
  });
  const update = useMutation({
    mutationFn: (currency: string) =>
      api<User>('/users/me/currency', { method: 'PATCH', body: { currency } }),
    onSuccess: (updated) => setMe(queryClient, updated),
  });

  if (!user || !data) return null;
  const names = new Intl.DisplayNames(locale, { type: 'currency' });
  return (
    <select
      aria-label={t('currency')}
      value={user.currency}
      disabled={update.isPending}
      onChange={(e) => update.mutate(e.target.value)}
      className={className}
    >
      {data.currencies.map(({ code }) => (
        <option key={code} value={code} className="text-ink">
          {code} — {names.of(code) ?? code}
        </option>
      ))}
    </select>
  );
}
