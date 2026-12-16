'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Card, PageHeader, primaryButton } from '@/shared/ui';
import {
  CategoryBadge,
  useCategories,
  type Category,
  type CategoryType,
} from '@/entities/category';
import { CategoryDialog, type DialogTarget } from '@/features/manage-category';

const SECTIONS: { type: CategoryType; titleKey: 'expenses' | 'incomes' }[] = [
  { type: 'EXPENSE', titleKey: 'expenses' },
  { type: 'INCOME', titleKey: 'incomes' },
];

export function CategoryGrid() {
  const { data: categories, isPending, isError, refetch } = useCategories();
  const [target, setTarget] = useState<DialogTarget | null>(null);
  const t = useTranslations('categories');
  const tCommon = useTranslations('common');

  return (
    <>
      <PageHeader
        actions={
          <button
            type="button"
            onClick={() => setTarget({ kind: 'create', type: 'EXPENSE' })}
            className={primaryButton}
          >
            {t('new')}
          </button>
        }
      >
        <h1 className="font-display text-xl font-bold">{t('title')}</h1>
        <p className="text-ink-muted">{t('subtitle')}</p>
      </PageHeader>

      {isPending && <p className="text-ink-muted">{tCommon('loading')}</p>}
      {isError && (
        <p role="alert" className="text-expense">
          {t('loadError')}{' '}
          <button type="button" onClick={() => refetch()} className="underline">
            {t('retry')}
          </button>
        </p>
      )}

      {categories &&
        SECTIONS.map(({ type, titleKey }, i) => {
          const items = categories.filter((c) => c.type === type);
          return (
            <section key={type} className={i > 0 ? 'mt-8' : ''}>
              <h2 className="mb-3 font-display text-lg font-bold">
                {tCommon(titleKey)}
              </h2>
              {items.length === 0 ? (
                <p className="text-ink-muted">{t('none')}</p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((c) => (
                    <li key={c.id}>
                      <CategoryCard
                        category={c}
                        onOpen={() => setTarget({ kind: 'edit', category: c })}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}

      {target && (
        <CategoryDialog
          // A new key per opened target resets the form state.
          key={target.kind === 'edit' ? target.category.id : 'new'}
          target={target}
          onClose={() => setTarget(null)}
        />
      )}
    </>
  );
}

function CategoryCard({
  category,
  onOpen,
}: {
  category: Category;
  onOpen: () => void;
}) {
  const t = useTranslations('categories');
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t('edit', { name: category.name })}
      className="w-full text-left"
    >
      <Card className="flex items-center gap-4 transition-colors hover:bg-brand-50">
        <CategoryBadge icon={category.icon} color={category.color} size={48} />
        <span className="font-display text-lg font-bold">{category.name}</span>
      </Card>
    </button>
  );
}
