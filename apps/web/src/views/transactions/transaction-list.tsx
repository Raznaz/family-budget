'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useMe } from '@/entities/user';
import { categoryOf, DEMO_CATEGORIES, DEMO_TRANSACTIONS } from '@/shared/demo';
import { currentMonth, formatSigned } from '@/shared/lib';
import { Card, DemoNote } from '@/shared/ui';

type Period = 'today' | 'week' | 'month';

const PERIODS: Period[] = ['today', 'week', 'month'];

const chip =
  'rounded-full border px-4 py-2 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const chipOff = 'border-brand-200 bg-surface hover:bg-brand-100';
const chipOn = 'border-brand-500 bg-brand-500 text-white';

function dayLabel(month: Date, day: number, locale: string) {
  const date = new Date(month.getFullYear(), month.getMonth(), day);
  const dm = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
  }).format(date);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(
    date,
  );
  return `${dm}, ${weekday}`;
}

export function TransactionList() {
  const { data: user } = useMe();
  const t = useTranslations('transactions');
  const tCommon = useTranslations('common');
  const tDemo = useTranslations('demo');
  const locale = useLocale();
  const [period, setPeriod] = useState<Period>('month');
  const [categoryId, setCategoryId] = useState('');
  const [month] = useState(currentMonth);

  if (!user) return null;
  const { currency } = user;
  const today = new Date().getDate();
  const minDay = period === 'today' ? today : period === 'week' ? today - 6 : 1;

  const days = new Map<number, typeof DEMO_TRANSACTIONS>();
  [...DEMO_TRANSACTIONS]
    .filter(
      (t) =>
        t.day >= minDay &&
        t.day <= today &&
        (!categoryId || t.categoryId === categoryId),
    )
    .sort((a, b) => b.day - a.day)
    .forEach((t) => days.set(t.day, [...(days.get(t.day) ?? []), t]));

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => setPeriod(p)}
            className={`${chip} ${period === p ? chipOn : chipOff}`}
          >
            {t(p)}
          </button>
        ))}
        <button
          type="button"
          disabled
          title={t('customHint')}
          className={`${chip} ${chipOff}`}
        >
          {t('custom')}
        </button>
        <select
          aria-label={tCommon('group')}
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className={`${chip} ${chipOff}`}
        >
          <option value="">{t('allGroups')}</option>
          {DEMO_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {tDemo(`categories.${c.id}`)}
            </option>
          ))}
        </select>
      </div>

      {days.size === 0 ? (
        <Card>
          <p className="py-8 text-center text-ink-muted">{t('empty')}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {[...days].map(([day, items]) => {
            const net = items.reduce(
              (sum, tx) =>
                sum +
                (categoryOf(tx.categoryId).type === 'INCOME'
                  ? tx.amount
                  : -tx.amount),
              0,
            );
            return (
              <section key={day}>
                <h2 className="flex justify-between gap-3 py-2 font-display text-lg font-bold">
                  <span>{dayLabel(month, day, locale)}</span>
                  <span
                    className={`tabular-nums ${net >= 0 ? 'text-income' : 'text-expense'}`}
                  >
                    {formatSigned(
                      Math.abs(net),
                      net >= 0 ? 'INCOME' : 'EXPENSE',
                      currency,
                      locale,
                    )}
                  </span>
                </h2>
                <ul className="divide-y divide-brand-200 border-b border-brand-200">
                  {items.map((tx) => {
                    const c = categoryOf(tx.categoryId);
                    return (
                      <li
                        key={tx.id}
                        className="grid grid-cols-[1fr_auto] items-center gap-x-4 py-3 sm:grid-cols-[1fr_12rem_auto]"
                      >
                        <span className="flex items-center gap-3 truncate">
                          <span
                            aria-hidden
                            className="size-3 shrink-0 rounded-full bg-brand-500"
                          />
                          {tDemo(`notes.${tx.id}`)}
                        </span>
                        <span className="order-3 col-span-2 pl-6 text-sm text-ink-muted sm:order-none sm:col-span-1 sm:pl-0 sm:text-base">
                          {tDemo(`categories.${c.id}`)}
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
              </section>
            );
          })}
        </div>
      )}
      <DemoNote />
    </>
  );
}
