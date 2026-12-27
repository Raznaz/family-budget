'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useMe } from '@/entities/user';
import { categoryOf, DEMO_TRANSACTIONS, demoTotals } from '@/shared/demo';
import {
  Card,
  DemoNote,
  LinkButton,
  PageHeader,
  ShareBar,
  MonthSwitcher,
} from '@/shared/ui';
import { currentMonth, formatMoney, formatSigned } from '@/shared/lib';

export function Dashboard() {
  const { data: user } = useMe();
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const tDemo = useTranslations('demo');
  const locale = useLocale();
  const [month, setMonth] = useState(currentMonth);

  if (!user) return null;
  const { currency } = user;
  const { income, expense, balance, expenseRows } = demoTotals();
  const recent = [...DEMO_TRANSACTIONS]
    .sort((a, b) => b.day - a.day)
    .slice(0, 4);

  return (
    <>
      <PageHeader
        actions={
          <>
            <LinkButton
              href="/transactions/new?type=income"
              variant="secondary"
            >
              {t('addIncome')}
            </LinkButton>
            <LinkButton href="/transactions/new?type=expense">
              {t('addExpense')}
            </LinkButton>
          </>
        }
      >
        <MonthSwitcher month={month} onChange={setMonth} />
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-card border border-brand-200 bg-brand-100 p-5">
          <p className="text-ink-muted">{t('balance')}</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {formatMoney(balance, currency, locale)}
          </p>
        </div>
        <Card>
          <p className="text-ink-muted">{tCommon('incomes')}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-income tabular-nums">
            {formatSigned(income, 'INCOME', currency, locale)}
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
          <ul className="divide-y divide-brand-200">
            {recent.map((tx) => {
              const c = categoryOf(tx.categoryId);
              return (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="truncate">
                    {tDemo(`categories.${c.id}`)} · {tDemo(`notes.${tx.id}`)}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${c.type === 'INCOME' ? 'text-income' : 'text-expense'}`}
                  >
                    {formatSigned(tx.amount, c.type, currency, locale)}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title={t('topGroups')}>
          <ul className="space-y-3">
            {expenseRows.slice(0, 3).map((r) => {
              const percent = Math.round((r.total / expense) * 100);
              return (
                <li key={r.id}>
                  <div className="mb-1 flex justify-between gap-3">
                    <span>{tDemo(`categories.${r.id}`)}</span>
                    <span className="tabular-nums">
                      {formatMoney(r.total, currency, locale)} · {percent}%
                    </span>
                  </div>
                  <ShareBar percent={percent} />
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <DemoNote />
    </>
  );
}
