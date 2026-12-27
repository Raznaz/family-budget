'use client';

import { ChevronDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { CategoryBadge, type CategoryType } from '@/entities/category';
import type { Transaction } from '@/entities/transaction';
import { formatSigned } from '@/shared/lib';

export type GroupRow = {
  id: string;
  name: string;
  icon: string;
  color: string | null;
  amount: number;
  transactions: Transaction[];
};

export type Section = { type: CategoryType; total: number; rows: GroupRow[] };

/** Expense and income groups of the month; a row expands to its transactions. */
export function GroupList({
  sections,
  currency,
}: {
  sections: Section[];
  currency: string;
}) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const day = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
  });
  const shown = sections.filter((s) => s.rows.length > 0);

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (!next.delete(id)) next.add(id);
    setExpanded(next);
  };

  if (shown.length === 0)
    return (
      <p className="px-4 py-12 text-center text-ink-muted">
        {t('noTransactions')}
      </p>
    );

  return shown.map(({ type, total, rows }) => {
    const title = tCommon(type === 'INCOME' ? 'incomes' : 'expenses');
    const color = type === 'INCOME' ? 'text-income' : 'text-expense';
    const money = (amount: number) =>
      formatSigned(amount, type, currency, locale);
    return (
      <section key={type} aria-label={title} className="mb-4 last:mb-0">
        <div className="flex items-baseline justify-between gap-3 px-2 pb-1.5">
          <h2 className="font-display text-lg font-extrabold">{title}</h2>
          <span className={`font-bold tabular-nums ${color}`}>
            {money(total)}
          </span>
        </div>
        {rows.map((row) => {
          const open = expanded.has(row.id);
          return (
            <div key={row.id} className="border-t border-brand-200">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => toggle(row.id)}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-brand-100"
              >
                <CategoryBadge icon={row.icon} color={row.color} size={36} />
                <span className="min-w-0 flex-1 font-semibold break-words">
                  {row.name}
                </span>
                <span className={`font-bold tabular-nums ${color}`}>
                  {money(row.amount)}
                </span>
                <ChevronDown
                  aria-hidden
                  className={`size-4.5 shrink-0 text-ink-muted ${open ? 'rotate-180' : ''}`}
                />
              </button>
              {open && (
                <ul className="pr-2 pb-2 pl-14">
                  {row.transactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="flex gap-3 py-1 text-[0.9375rem]"
                    >
                      <span className="min-w-0 flex-1 break-words">
                        {tx.note || row.name}
                      </span>
                      <span className="text-ink-muted">
                        {day.format(new Date(`${tx.date}T12:00:00`))}
                      </span>
                      <span className="min-w-22 text-right tabular-nums">
                        {money(Number(tx.amount))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>
    );
  });
}
