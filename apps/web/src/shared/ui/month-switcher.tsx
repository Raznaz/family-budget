'use client';

import { useLocale, useTranslations } from 'next-intl';
import { monthName } from '../lib/month';

export function MonthSwitcher({
  month,
  onChange,
}: {
  month: Date;
  onChange: (month: Date) => void;
}) {
  const t = useTranslations('month');
  const locale = useLocale();
  const shift = (delta: number) =>
    onChange(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  const button =
    'rounded-full px-2.5 py-1 text-xl text-brand-700 hover:bg-brand-100';

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => shift(-1)}
        aria-label={t('previous')}
        className={button}
      >
        ‹
      </button>
      <h2 className="min-w-36 text-center font-display text-lg font-bold capitalize">
        {monthName(month, locale)}
      </h2>
      <button
        type="button"
        onClick={() => shift(1)}
        aria-label={t('next')}
        className={button}
      >
        ›
      </button>
    </div>
  );
}
