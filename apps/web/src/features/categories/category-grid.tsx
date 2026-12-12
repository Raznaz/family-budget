'use client';

import { useState } from 'react';
import { Card, PageHeader, primaryButton } from '@/features/shell/ui';
import { CategoryDialog, type DialogTarget } from './category-dialog';
import { useCategories, type Category, type CategoryType } from './hooks';
import { CategoryBadge } from './icons';

const SECTIONS: { type: CategoryType; title: string }[] = [
  { type: 'EXPENSE', title: 'Расходы' },
  { type: 'INCOME', title: 'Доходы' },
];

export function CategoryGrid() {
  const { data: categories, isPending, isError, refetch } = useCategories();
  const [target, setTarget] = useState<DialogTarget | null>(null);

  return (
    <>
      <PageHeader
        actions={
          <button
            type="button"
            onClick={() => setTarget({ kind: 'create', type: 'EXPENSE' })}
            className={primaryButton}
          >
            + Новая группа
          </button>
        }
      >
        <h1 className="font-display text-xl font-bold">Группы</h1>
        <p className="text-ink-muted">Свои группы расходов и доходов</p>
      </PageHeader>

      {isPending && <p className="text-ink-muted">Загрузка…</p>}
      {isError && (
        <p role="alert" className="text-expense">
          Не удалось загрузить группы.{' '}
          <button type="button" onClick={() => refetch()} className="underline">
            Повторить
          </button>
        </p>
      )}

      {categories &&
        SECTIONS.map(({ type, title }, i) => {
          const items = categories.filter((c) => c.type === type);
          return (
            <section key={type} className={i > 0 ? 'mt-8' : ''}>
              <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>
              {items.length === 0 ? (
                <p className="text-ink-muted">Пока нет групп</p>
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
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${category.name}: изменить`}
      className="w-full text-left"
    >
      <Card className="flex items-center gap-4 transition-colors hover:bg-brand-50">
        <CategoryBadge icon={category.icon} color={category.color} size={48} />
        <span className="font-display text-lg font-bold">{category.name}</span>
      </Card>
    </button>
  );
}
