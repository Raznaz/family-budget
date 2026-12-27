'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useMe } from '@/entities/user';
import { demoTotals } from '@/shared/demo';
import { currentMonth, formatMoney } from '@/shared/lib';
import {
  Card,
  DemoNote,
  MonthSwitcher,
  PageHeader,
  ShareBar,
} from '@/shared/ui';

export function Stats() {
  const { data: user } = useMe();
  const t = useTranslations('stats');
  const tDemo = useTranslations('demo');
  const locale = useLocale();
  const [month, setMonth] = useState(currentMonth);
  if (!user) return null;
  const { expenseRows, expense } = demoTotals();
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long' }).format(
    month,
  );

  return (
    <>
      <PageHeader>
        <MonthSwitcher month={month} onChange={setMonth} />
      </PageHeader>
      <Card title={t('whereMoneyWent', { month: monthLabel })}>
        <ul className="space-y-4">
          {expenseRows.map((r) => {
            const percent = Math.round((r.total / expense) * 100);
            return (
              <li key={r.id}>
                <div className="mb-1.5 flex justify-between gap-3">
                  <span>{tDemo(`categories.${r.id}`)}</span>
                  <span className="tabular-nums">
                    {formatMoney(r.total, user.currency, locale)} · {percent}%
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
