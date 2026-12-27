'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { ApiError } from '@/shared/api';
import { primaryButton, secondaryButton } from '@/shared/ui';
import {
  CategoryBadge,
  useCategoryOptions,
  type Category,
  type CategoryOptions,
  type CategoryType,
} from '@/entities/category';
import {
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from './hooks';
import { createCategorySchema, type CategoryValues } from './schemas';

export type DialogTarget =
  { kind: 'create'; type: CategoryType } | { kind: 'edit'; category: Category };

const field =
  'mt-1.5 block w-full rounded-xl border border-brand-200 bg-surface px-4 py-3 text-lg';
const label = 'block font-bold text-ink-muted';

const TYPE_KEY = { EXPENSE: 'expense', INCOME: 'income' } as const;

type ErrorTranslate = ReturnType<typeof useTranslations<'category.errors'>>;

// Mounted only while open: a native <dialog> gives the focus trap and Esc.
export function CategoryDialog({
  target,
  onClose,
}: {
  target: DialogTarget;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const options = useCategoryOptions();
  const t = useTranslations('category');
  const tCommon = useTranslations('common');

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="category-dialog-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-card border border-brand-200 bg-surface p-6 text-ink shadow-xl backdrop:bg-brand-700/50"
    >
      <h2
        id="category-dialog-title"
        className="mb-4 font-display text-xl font-bold"
      >
        {target.kind === 'create' ? t('newTitle') : t('editTitle')}
      </h2>
      {options.data ? (
        <CategoryForm
          target={target}
          options={options.data}
          close={() => ref.current?.close()}
        />
      ) : (
        <p className="text-ink-muted">
          {options.isError ? t('optionsError') : tCommon('loading')}
        </p>
      )}
    </dialog>
  );
}

function messageFor(error: unknown, t: ErrorTranslate) {
  if (error instanceof ApiError) {
    if (error.status === 409) return t('duplicate');
    return error.message;
  }
  return t('generic');
}

function CategoryForm({
  target,
  options,
  close,
}: {
  target: DialogTarget;
  options: CategoryOptions;
  close: () => void;
}) {
  const t = useTranslations('category');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('category.errors');
  const tValidation = useTranslations('category.validation');
  const editing = target.kind === 'edit' ? target.category : null;
  const [type, setType] = useState<CategoryType>(
    target.kind === 'create' ? target.type : target.category.type,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  const create = useCreateCategory();
  const update = useUpdateCategory(editing?.id ?? '');
  const remove = useDeleteCategory();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CategoryValues>({
    resolver: zodResolver(createCategorySchema(tValidation)),
    defaultValues: {
      name: editing?.name ?? '',
      icon: editing?.icon ?? options.icons[0],
      color: editing?.color ?? options.colors[0],
    },
  });
  const icon = useWatch({ control, name: 'icon' });
  const color = useWatch({ control, name: 'color' });

  const pending = create.isPending || update.isPending || remove.isPending;
  const error = create.error ?? update.error;

  const onSubmit = handleSubmit(async (values) => {
    if (editing) await update.mutateAsync(values);
    else await create.mutateAsync({ ...values, type });
    close();
  });

  async function onDelete() {
    if (!editing) return;
    await remove.mutateAsync(editing.id);
    close();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {editing ? (
        <p className="text-ink-muted">
          {t('typeFixed', { type: tCommon(TYPE_KEY[type]) })}
        </p>
      ) : (
        <div
          role="group"
          aria-label={t('typeLabel')}
          className="grid grid-cols-2 gap-3"
        >
          {(['EXPENSE', 'INCOME'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
              className={`rounded-xl px-5 py-2.5 font-bold transition-colors ${
                type === value
                  ? 'bg-brand-500 text-white'
                  : 'bg-brand-100 hover:bg-brand-200'
              }`}
            >
              {tCommon(TYPE_KEY[value])}
            </button>
          ))}
        </div>
      )}

      <label className={label}>
        {t('name')}
        <input
          type="text"
          autoComplete="off"
          aria-invalid={!!errors.name}
          className={field}
          {...register('name')}
        />
        {errors.name && (
          <span role="alert" className="mt-1 block text-sm text-expense">
            {errors.name.message}
          </span>
        )}
      </label>

      <fieldset>
        <legend className={label}>{t('icon')}</legend>
        <div className="mt-1.5 grid grid-cols-6 gap-2 sm:grid-cols-9">
          {options.icons.map((key) => (
            <button
              key={key}
              type="button"
              title={key}
              aria-label={key}
              aria-pressed={icon === key}
              onClick={() => setValue('icon', key, { shouldValidate: true })}
              className={`flex items-center justify-center rounded-xl border p-1.5 transition-colors ${
                icon === key
                  ? 'border-brand-500 bg-brand-100'
                  : 'border-brand-200 hover:bg-brand-50'
              }`}
            >
              <CategoryBadge icon={key} color={color} size={32} />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={label}>{t('color')}</legend>
        <div className="mt-1.5 flex flex-wrap gap-2.5">
          {options.colors.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={t('colorValue', { hex })}
              aria-pressed={color === hex}
              onClick={() => setValue('color', hex, { shouldValidate: true })}
              className="flex size-9 items-center justify-center rounded-full text-white ring-offset-2 ring-offset-surface focus-visible:ring-2 focus-visible:ring-brand-700"
              style={{ backgroundColor: hex }}
            >
              {color === hex && <Check size={18} aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>

      {(error || remove.error) && (
        <p role="alert" className="text-expense">
          {remove.error
            ? remove.error instanceof ApiError && remove.error.status === 409
              ? tErrors('hasTransactions')
              : messageFor(remove.error, tErrors)
            : messageFor(error, tErrors)}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {editing ? t('save') : t('create')}
        </button>
        <button type="button" onClick={close} className={secondaryButton}>
          {tCommon('cancel')}
        </button>
        {editing &&
          (confirmDelete ? (
            <button
              type="button"
              disabled={pending}
              onClick={onDelete}
              className="ml-auto rounded-xl bg-expense px-5 py-2.5 font-bold text-white disabled:opacity-50"
            >
              {t('confirmDelete')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="ml-auto px-3 py-2.5 font-bold text-expense underline"
            >
              {t('delete')}
            </button>
          ))}
      </div>
    </form>
  );
}
