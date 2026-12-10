'use client';

import { useState } from 'react';
import { useMe } from '@/features/auth/hooks';
import { demoTotals } from '@/features/demo-data';
import { currentMonth, MonthSwitcher } from '@/features/shell/month-switcher';
import { Card, DemoNote, PageHeader, ShareBar } from '@/features/shell/ui';
import { formatMoney } from '@/lib/money';

export function Stats() {
  const { data: user } = useMe();
  const [month, setMonth] = useState(currentMonth);
  if (!user) return null;
  const { expenseRows, expense } = demoTotals();
  const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long' }).format(
    month,
  );

  return (
    <>
      <PageHeader>
        <MonthSwitcher month={month} onChange={setMonth} />
      </PageHeader>
      <Card title={`Куда ушли деньги: ${monthLabel}`}>
        <ul className="space-y-4">
          {expenseRows.map((r) => {
            const percent = Math.round((r.total / expense) * 100);
            return (
              <li key={r.id}>
                <div className="mb-1.5 flex justify-between gap-3">
                  <span>{r.name}</span>
                  <span className="tabular-nums">
                    {formatMoney(r.total, user.currency)} · {percent}%
                  </span>
                </div>
                <ShareBar percent={percent} />
              </li>
            );
          })}
        </ul>
      </Card>
      <DemoNote />
    </>
  );
}
