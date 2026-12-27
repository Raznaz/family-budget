'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { useCategories, type CategoryType } from '@/entities/category';
import { useMe } from '@/entities/user';
import { DemoNote, primaryButton } from '@/shared/ui';

const field =
  'mt-1.5 block w-full rounded-xl border border-brand-200 bg-surface px-4 py-3 text-lg';
const label = 'block font-bold text-ink-muted';

function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function TransactionForm({
  initialType,
}: {
  initialType: CategoryType;
}) {
  const { data: user } = useMe();
  const t = useTranslations('transactionForm');
  const tCommon = useTranslations('common');
  const [type, setType] = useState<CategoryType>(initialType);
  const [categoryId, setCategoryId] = useState('');
  const { data: all, isPending, isError } = useCategories();
  const categories = (all ?? []).filter((c) => c.type === type);
  // A group of the other type is not selectable: the type comes from the group.
  const selected = categories.some((c) => c.id === categoryId)
    ? categoryId
    : categories[0]?.id;

  if (!user) return null;

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="mx-auto max-w-2xl space-y-5"
    >
      <div
        role="group"
        aria-label={t('typeLabel')}
        className="grid grid-cols-2 gap-3"
      >
        {(
          [
            ['EXPENSE', 'expense'],
            ['INCOME', 'income'],
          ] as const
        ).map(([value, key]) => (
          <button
            key={value}
            type="button"
            aria-pressed={type === value}
            onClick={() => setType(value)}
            className={`rounded-xl px-5 py-3 font-bold transition-colors ${
              type === value
                ? 'bg-brand-500 text-white'
                : 'bg-brand-100 hover:bg-brand-200'
            }`}
          >
            {tCommon(key)}
          </button>
        ))}
      </div>

      <label className={label}>
        {t('amount')}
        <div className="relative">
          <input
            type="text"
            inputMode="decimal"
            placeholder="0"
            className={`${field} pr-14 font-display text-3xl font-extrabold`}
          />
          <span className="absolute top-1/2 right-4 mt-0.5 -translate-y-1/2 font-display text-xl font-bold text-ink-muted">
            {user.currency}
          </span>
        </div>
      </label>

      <fieldset>
        <legend className={label}>{tCommon('group')}</legend>
        <div className="mt-1.5 flex flex-wrap gap-2.5">
          {categories.map((c) => {
            const on = c.id === selected;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setCategoryId(c.id)}
                className={`rounded-full border px-5 py-2.5 font-bold transition-colors ${
                  on
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-brand-200 bg-surface hover:bg-brand-100'
                }`}
              >
                {on && '✔ '}
                {c.name}
              </button>
            );
          })}
          <Link
            href="/categories"
            className="rounded-full border border-brand-200 bg-surface px-5 py-2.5 font-bold hover:bg-brand-100"
          >
            {t('newGroup')}
          </Link>
        </div>
        {isPending && (
          <p className="mt-2 text-ink-muted">{tCommon('loading')}</p>
        )}
        {isError && (
          <p role="alert" className="mt-2 text-expense">
            {t('loadError')}
          </p>
        )}
      </fieldset>

      <label className={label}>
        {t('date')}
        <input type="date" defaultValue={today()} className={field} />
      </label>

      <label className={label}>
        {t('comment')}
        <input type="text" className={field} />
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled
          title={t('saveHint')}
          className={`${primaryButton} flex-1`}
        >
          {t('save')}
        </button>
        <Link
          href="/"
          className="px-3 py-2.5 font-bold text-ink-muted underline"
        >
          {tCommon('cancel')}
        </Link>
      </div>
      <DemoNote />
    </form>
  );
}
