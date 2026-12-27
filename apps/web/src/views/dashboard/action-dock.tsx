'use client';

import { Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CategoryType } from '@/entities/category';

const button =
  'flex h-16 min-w-16 items-center justify-center gap-3 rounded-2xl px-4 font-display text-xl font-extrabold text-white sm:px-10';

/** Balance between the two add buttons, stuck to the bottom of the screen. */
export function ActionDock({
  balance,
  onAdd,
}: {
  /** Formatted; absent until the month is loaded. */
  balance: string | null;
  onAdd: (type: CategoryType) => void;
}) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  return (
    // The phone offset is the height of the bottom navigation of AppShell.
    <div className="sticky bottom-[3.625rem] z-10 bg-brand-50 pt-4 pb-2 md:bottom-0 md:pb-4">
      <div className="flex items-center justify-between gap-2 rounded-3xl bg-brand-100 p-2.5 sm:gap-4 sm:p-3">
        <button
          type="button"
          onClick={() => onAdd('EXPENSE')}
          aria-label={t('addExpense')}
          className={`${button} bg-spend hover:bg-spend-hover`}
        >
          <Minus className="size-7" aria-hidden />
          <span className="hidden sm:inline">{tCommon('expense')}</span>
        </button>
        <div className="min-w-0 text-center leading-tight">
          {balance !== null && (
            <>
              <span className="block text-ink-muted">{t('balance')}</span>
              <span className="block font-display text-2xl font-extrabold break-words tabular-nums sm:text-3xl">
                {balance}
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => onAdd('INCOME')}
          aria-label={t('addIncome')}
          className={`${button} bg-brand-500 hover:bg-brand-600`}
        >
          <Plus className="size-7" aria-hidden />
          <span className="hidden sm:inline">{tCommon('income')}</span>
        </button>
      </div>
    </div>
  );
}
