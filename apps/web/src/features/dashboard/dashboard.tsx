'use client';

import { useState } from 'react';
import { useMe } from '@/features/auth/hooks';
import {
  categoryOf,
  DEMO_TRANSACTIONS,
  demoTotals,
} from '@/features/demo-data';
import { currentMonth, MonthSwitcher } from '@/features/shell/month-switcher';
import {
  Card,
  DemoNote,
  LinkButton,
  PageHeader,
  ShareBar,
} from '@/features/shell/ui';
import { formatMoney, formatSigned } from '@/lib/money';

export function Dashboard() {
  const { data: user } = useMe();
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
              + Доход
            </LinkButton>
            <LinkButton href="/transactions/new?type=expense">
              + Расход
            </LinkButton>
          </>
        }
      >
        <MonthSwitcher month={month} onChange={setMonth} />
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-card border border-brand-200 bg-brand-100 p-5">
          <p className="text-ink-muted">Остаток</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {formatMoney(balance, currency)}
          </p>
        </div>
        <Card>
          <p className="text-ink-muted">Доходы</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-income tabular-nums">
            {formatSigned(income, 'INCOME', currency)}
          </p>
        </Card>
        <Card>
          <p className="text-ink-muted">Расходы</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-expense tabular-nums">
            {formatSigned(expense, 'EXPENSE', currency)}
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="Последние операции">
          <ul className="divide-y divide-brand-200">
            {recent.map((t) => {
              const c = categoryOf(t.categoryId);
              return (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="truncate">
                    {c.name} · {t.note}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${c.type === 'INCOME' ? 'text-income' : 'text-expense'}`}
                  >
                    {formatSigned(t.amount, c.type, currency)}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Главные группы">
          <ul className="space-y-3">
            {expenseRows.slice(0, 3).map((r) => {
              const percent = Math.round((r.total / expense) * 100);
              return (
                <li key={r.id}>
                  <div className="mb-1 flex justify-between gap-3">
                    <span>{r.name}</span>
                    <span className="tabular-nums">
                      {formatMoney(r.total, currency)} · {percent}%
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
