'use client';

import { useMe } from '@/features/auth/hooks';
import { demoTotals } from '@/features/demo-data';
import {
  Card,
  DemoNote,
  PageHeader,
  primaryButton,
  ShareBar,
} from '@/features/shell/ui';
import { formatMoney } from '@/lib/money';

export function CategoryGrid() {
  const { data: user } = useMe();
  if (!user) return null;
  const { currency } = user;
  const { rows, expenseRows, expense } = demoTotals();
  const incomeRows = rows.filter((r) => r.type === 'INCOME');

  return (
    <>
      <PageHeader
        actions={
          <button
            type="button"
            disabled
            title="Появится в фазе categories"
            className={primaryButton}
          >
            + Новая группа
          </button>
        }
      >
        <h1 className="font-display text-xl font-bold">
          Потрачено {formatMoney(expense, currency)}
        </h1>
      </PageHeader>

      <h2 className="mb-3 font-display text-lg font-bold">Расходы</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {expenseRows.map((r) => {
          const percent = Math.round((r.total / expense) * 100);
          return (
            <li key={r.id}>
              <Card className="h-full">
                <h3 className="font-display text-lg font-bold">{r.name}</h3>
                <p className="mt-1 mb-3 font-display text-3xl font-extrabold tabular-nums">
                  {formatMoney(r.total, currency)}
                </p>
                <ShareBar percent={percent} />
                <p className="mt-2 text-ink-muted">{percent}% всех расходов</p>
              </Card>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-8 mb-3 font-display text-lg font-bold">Доходы</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {incomeRows.map((r) => (
          <li key={r.id}>
            <Card>
              <h3 className="font-display text-lg font-bold">{r.name}</h3>
              <p className="mt-1 font-display text-3xl font-extrabold text-income tabular-nums">
                {formatMoney(r.total, currency)}
              </p>
            </Card>
          </li>
        ))}
      </ul>
      <DemoNote />
    </>
  );
}
