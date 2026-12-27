'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  categoriesKey,
  CategoryBadge,
  useCategories,
  type CategoryType,
} from '@/entities/category';
import { transactionsKey, type Transaction } from '@/entities/transaction';
import { useMe } from '@/entities/user';
import { api, ApiError } from '@/shared/api';
import { currencySymbol, toDay } from '@/shared/lib';
import {
  transactionSchema,
  type TransactionInput,
  type TransactionValues,
} from './schema';

const field =
  'block w-full rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-ink';

function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TransactionValues & { categoryId: string }) =>
      api<Transaction>('/transactions', {
        method: 'POST',
        body: { ...body, note: body.note || undefined },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: transactionsKey }),
    onError: (error) => {
      // 404: the chosen group was deleted elsewhere.
      if (error instanceof ApiError && error.status === 404)
        return queryClient.invalidateQueries({ queryKey: categoriesKey });
    },
  });
}

// Mounted only while open, so the fields always start empty and dated today.
// A native <dialog> gives the focus trap and Esc.
export function AddTransactionDialog({
  type,
  categoryId: initialCategoryId = '',
  onClose,
  onSaved,
}: {
  type: CategoryType;
  /** Group to preselect; the first of the type if absent or of another type. */
  categoryId?: string;
  onClose: () => void;
  onSaved: (date: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useTranslations('transactionForm');
  const tValidation = useTranslations('transactionForm.validation');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const { data: user } = useMe();
  const { data: all, isPending, isError } = useCategories();
  const create = useCreateTransaction();
  const [today] = useState(() => toDay(new Date()));
  const [categoryId, setCategoryId] = useState(initialCategoryId);

  const groups = (all ?? []).filter((c) => c.type === type);
  const selected = groups.some((c) => c.id === categoryId)
    ? categoryId
    : groups[0]?.id;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TransactionInput, unknown, TransactionValues>({
    resolver: zodResolver(transactionSchema(tValidation, today)),
    defaultValues: { amount: '', date: today, note: '' },
  });

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const close = () => ref.current?.close();

  const submit = async (values: TransactionValues) => {
    if (!selected) return;
    try {
      await create.mutateAsync({ ...values, categoryId: selected });
    } catch {
      return; // Shown from create.error; the values stay.
    }
    onSaved(values.date);
    close();
  };

  const income = type === 'INCOME';
  const color = income ? 'text-income' : 'text-expense';

  return (
    <dialog
      ref={ref}
      aria-labelledby="transaction-dialog-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()}
      className="m-auto w-[min(37.5rem,calc(100vw-2rem))] rounded-3xl bg-surface text-ink shadow-xl backdrop:bg-black/55"
    >
      <form
        onSubmit={(event) => void handleSubmit(submit)(event)}
        noValidate
        className="space-y-5 p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="transaction-dialog-title"
            className="font-display text-2xl font-extrabold"
          >
            {income ? t('newIncome') : t('newExpense')}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label={t('close')}
            className="flex size-11 items-center justify-center rounded-xl hover:bg-brand-100"
          >
            <X size={22} aria-hidden />
          </button>
        </div>

        <div>
          <label className="block text-ink-muted">
            {t('amount', {
              currency: user ? currencySymbol(user.currency, locale) : '',
            })}
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              aria-invalid={!!errors.amount}
              className={`mt-1.5 block h-19 w-full rounded-2xl border-2 border-brand-200 bg-brand-50 px-5 font-display text-4xl font-extrabold ${color}`}
              {...register('amount')}
            />
          </label>
          {errors.amount && (
            <p role="alert" className="mt-1 text-sm text-expense">
              {errors.amount.message}
            </p>
          )}
        </div>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-ink-muted">{tCommon('group')}</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7.75rem,1fr))] gap-2">
            {groups.map((c) => {
              const on = c.id === selected;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCategoryId(c.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-2.5 text-sm font-semibold ${
                    on
                      ? 'border-ink bg-brand-100'
                      : 'border-transparent hover:bg-brand-100'
                  }`}
                >
                  <CategoryBadge icon={c.icon} color={c.color} size={44} />
                  {c.name}
                </button>
              );
            })}
          </div>
          {isPending && <p className="text-ink-muted">{tCommon('loading')}</p>}
          {isError && (
            <p role="alert" className="text-expense">
              {t('loadError')}
            </p>
          )}
          {all && groups.length === 0 && (
            <p className="text-ink-muted">
              {t('noGroups')}{' '}
              <Link href="/categories" className="font-bold underline">
                {t('addGroup')}
              </Link>
            </p>
          )}
        </fieldset>

        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-[1_1_10rem]">
            <label className="block text-ink-muted">
              {t('date')}
              <input
                type="date"
                max={today}
                aria-invalid={!!errors.date}
                className={`mt-1.5 ${field}`}
                {...register('date')}
              />
            </label>
            {errors.date && (
              <p role="alert" className="mt-1 text-sm text-expense">
                {errors.date.message}
              </p>
            )}
          </div>
          <div className="flex-[2_1_15rem]">
            <label className="block text-ink-muted">
              {t('comment')}
              <input
                type="text"
                autoComplete="off"
                maxLength={255}
                aria-invalid={!!errors.note}
                className={`mt-1.5 ${field}`}
                {...register('note')}
              />
            </label>
            {errors.note && (
              <p role="alert" className="mt-1 text-sm text-expense">
                {errors.note.message}
              </p>
            )}
          </div>
        </div>

        {create.error && (
          <p role="alert" className="font-semibold text-expense">
            {create.error instanceof ApiError && create.error.status === 404
              ? t('errors.category')
              : t('errors.generic')}
          </p>
        )}

        <button
          type="submit"
          disabled={!selected || isSubmitting}
          className={`h-15 w-full rounded-2xl font-display text-lg font-extrabold text-white disabled:opacity-50 ${
            income
              ? 'bg-brand-500 hover:bg-brand-600'
              : 'bg-spend hover:bg-spend-hover'
          }`}
        >
          {t('save')}
        </button>
      </form>
    </dialog>
  );
}
