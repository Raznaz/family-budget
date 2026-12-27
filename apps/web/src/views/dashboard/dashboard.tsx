'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { AddTransactionDialog } from '@/features/add-transaction';
import type { CategoryType } from '@/entities/category';
import {
  useSummary,
  useTransactions,
  type Summary,
  type Transaction,
} from '@/entities/transaction';
import { useMe } from '@/entities/user';
import {
  Card,
  PageHeader,
  ShareBar,
  MonthSwitcher,
  primaryButton,
  secondaryButton,
} from '@/shared/ui';
import { currentMonth, formatMoney, formatSigned } from '@/shared/lib';

// Newest first across both types: by day, then by when it was entered.
const byNewest = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export function Dashboard() {
  const { data: user } = useMe();
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const [month, setMonth] = useState(currentMonth);
  const [adding, setAdding] = useState<CategoryType | null>(null);
  const summary = useSummary(month);
  const expenses = useTransactions('EXPENSE', month);
  const incomes = useTransactions('INCOME', month);
  const queries = [summary, expenses, incomes];

  if (!user) return null;

  let content;
  if (queries.some((q) => q.isError)) {
    content = (
      <Card>
        <p role="alert" className="mb-3 text-expense">
          {t('loadError')}
        </p>
        <button
          type="button"
          onClick={() => queries.forEach((q) => void q.refetch())}
          className={secondaryButton}
        >
          {t('retry')}
        </button>
      </Card>
    );
  } else if (!summary.data || !expenses.data || !incomes.data) {
    content = <p className="text-ink-muted">{tCommon('loading')}</p>;
  } else {
    content = (
      <Overview
        summary={summary.data}
        recent={[...expenses.data, ...incomes.data].sort(byNewest).slice(0, 4)}
        currency={user.currency}
      />
    );
  }

  return (
    <>
      <PageHeader
        actions={
          <>
            <button
              type="button"
              onClick={() => setAdding('INCOME')}
              className={secondaryButton}
            >
              {t('addIncome')}
            </button>
            <button
              type="button"
              onClick={() => setAdding('EXPENSE')}
              className={primaryButton}
            >
              {t('addExpense')}
            </button>
          </>
        }
      >
        <MonthSwitcher month={month} onChange={setMonth} />
      </PageHeader>

      {content}

      {adding && (
        <AddTransactionDialog
          type={adding}
          onClose={() => setAdding(null)}
          // Show the month the new transaction landed in.
          onSaved={(date) => {
            const [year, number] = date.split('-').map(Number);
            setMonth(new Date(year, number - 1, 1));
          }}
        />
      )}
    </>
  );
}

function Overview({
  summary,
  recent,
  currency,
}: {
  summary: Summary;
  recent: Transaction[];
  currency: string;
}) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  // Number() is for display and shares only: the API adds the money up.
  const expense = Number(summary.expense.total);
  const top = summary.expense.byCategory.slice(0, 3);
  const none = <p className="text-ink-muted">{t('noTransactions')}</p>;

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-card border border-brand-200 bg-brand-100 p-5">
          <p className="text-ink-muted">{t('balance')}</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {formatMoney(Number(summary.balance), currency, locale)}
          </p>
        </div>
        <Card>
          <p className="text-ink-muted">{tCommon('incomes')}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-income tabular-nums">
            {formatSigned(
              Number(summary.income.total),
              'INCOME',
              currency,
              locale,
            )}
          </p>
        </Card>
        <Card>
          <p className="text-ink-muted">{tCommon('expenses')}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-expense tabular-nums">
            {formatSigned(expense, 'EXPENSE', currency, locale)}
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title={t('recent')}>
          {recent.length === 0 ? (
            none
          ) : (
            <ul className="divide-y divide-brand-200">
              {recent.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="truncate">
                    {[tx.category.name, tx.note].filter(Boolean).join(' · ')}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${tx.type === 'INCOME' ? 'text-income' : 'text-expense'}`}
                  >
                    {formatSigned(Number(tx.amount), tx.type, currency, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={t('topGroups')}>
          {top.length === 0 ? (
            none
          ) : (
            <ul className="space-y-3">
              {top.map((row) => {
                const amount = Number(row.amount);
                const percent = Math.round((amount / expense) * 100);
                return (
                  <li key={row.categoryId}>
                    <div className="mb-1 flex justify-between gap-3">
                      <span>{row.categoryName}</span>
                      <span className="tabular-nums">
                        {formatMoney(amount, currency, locale)} · {percent}%
                      </span>
                    </div>
                    <ShareBar percent={percent} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
