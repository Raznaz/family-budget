'use client';

import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { CategoryBadge, type Category } from '@/entities/category';
import type { Transaction } from '@/entities/transaction';
import { formatSigned } from '@/shared/lib';

/** One expense group of the month: its total and transactions day by day. */
export function OpenGroup({
  group,
  amount,
  transactions,
  currency,
  onBack,
  onEdit,
  onAdd,
}: {
  group: Category;
  amount: number;
  /** Newest first. */
  transactions: Transaction[];
  currency: string;
  onBack: () => void;
  onEdit: () => void;
  onAdd: () => void;
}) {
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const day = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const money = (value: number) =>
    formatSigned(value, 'EXPENSE', currency, locale);
  const days = [...new Set(transactions.map((tx) => tx.date))];

  return (
    <section aria-label={group.name}>
      <button
        type="button"
        onClick={onBack}
        className="flex min-h-11 items-center gap-2 rounded-xl pr-3 pl-2 font-bold text-brand-700 hover:bg-brand-100"
      >
        <ArrowLeft className="size-5" aria-hidden />
        {t('allGroups')}
      </button>
      <div className="flex items-center gap-4 px-2 py-3">
        <CategoryBadge icon={group.icon} color={group.color} size={64} />
        {/* The pencil shares the name's line, so a long total has the full width. */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="min-w-0 flex-1 font-display text-xl font-extrabold break-words">
              {group.name}
            </h2>
            <button
              type="button"
              onClick={onEdit}
              aria-label={t('editGroup')}
              title={t('editGroup')}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-brand-100"
            >
              <Pencil className="size-5" aria-hidden />
            </button>
          </div>
          <p className="font-display text-2xl font-extrabold break-words text-expense tabular-nums sm:text-3xl">
            {money(amount)}
          </p>
        </div>
      </div>
      {days.map((date) => (
        <div key={date}>
          <h3 className="px-2 pt-2.5 pb-1 text-sm font-semibold text-ink-muted">
            {day.format(new Date(`${date}T12:00:00`))}
          </h3>
          <ul>
            {transactions
              .filter((tx) => tx.date === date)
              .map((tx) => (
                <li
                  key={tx.id}
                  className="flex min-h-11 items-center gap-3 border-b border-brand-200 px-2"
                >
                  <span className="min-w-0 flex-1 font-semibold break-words">
                    {tx.note || group.name}
                  </span>
                  <span className="font-bold text-expense tabular-nums">
                    {money(Number(tx.amount))}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      ))}
      {transactions.length === 0 && (
        <p className="px-2 py-8 text-center text-ink-muted">
          {t('groupEmpty')}
        </p>
      )}
      <button
        type="button"
        onClick={onAdd}
        className="mx-2 mt-5 flex min-h-12 items-center gap-2 rounded-xl border border-brand-200 px-5 font-bold text-brand-700 hover:bg-brand-100"
      >
        <Plus className="size-5 shrink-0" aria-hidden />
        {t('addToGroup')}
      </button>
    </section>
  );
}
