'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { AddTransactionDialog } from '@/features/add-transaction';
import { CategoryDialog } from '@/features/manage-category';
import {
  useCategories,
  type Category,
  type CategoryType,
} from '@/entities/category';
import {
  useSummary,
  useTransactions,
  type Summary,
  type Transaction,
} from '@/entities/transaction';
import { useMe } from '@/entities/user';
import { Card, MonthSwitcher, secondaryButton } from '@/shared/ui';
import { currentMonth, formatMoney } from '@/shared/lib';
import { ActionDock } from './action-dock';
import { GroupList, type Section } from './group-list';
import { GroupRing } from './group-ring';
import { OpenGroup } from './open-group';

export function Dashboard() {
  const { data: user } = useMe();
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [month, setMonth] = useState(currentMonth);
  const [adding, setAdding] = useState<CategoryType | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const categories = useCategories();
  const summary = useSummary(month);
  const expenses = useTransactions('EXPENSE', month);
  const incomes = useTransactions('INCOME', month);
  const queries = [categories, summary, expenses, incomes];

  if (!user) return null;

  const failed = queries.some((q) => q.isError);
  const data =
    !failed && categories.data && summary.data && expenses.data && incomes.data
      ? {
          categories: categories.data,
          summary: summary.data,
          transactions: { EXPENSE: expenses.data, INCOME: incomes.data },
        }
      : null;
  // A group that no longer exists (deleted) counts as closed.
  const open = data?.categories.find(
    (c) => c.id === openId && c.type === 'EXPENSE',
  );

  return (
    <>
      <div className="mb-4">
        <MonthSwitcher month={month} onChange={setMonth} />
      </div>

      {failed && (
        <Card>
          <p role="alert" className="mb-3 text-expense">
            {t('loadError')}
          </p>
          <button
            type="button"
            onClick={() => queries.forEach((q) => void q.refetch())}
            className={secondaryButton}
          >
            {t('retry')}
          </button>
        </Card>
      )}
      {!failed && !data && (
        <p className="text-ink-muted">{tCommon('loading')}</p>
      )}
      {data && (
        <Month
          {...data}
          currency={user.currency}
          open={open}
          onToggle={(id) => setOpenId(id === openId ? null : id)}
          onEdit={setEditing}
          onAdd={() => setAdding('EXPENSE')}
        />
      )}

      <ActionDock
        balance={
          data &&
          formatMoney(Number(data.summary.balance), user.currency, locale)
        }
        onAdd={setAdding}
      />

      {adding && (
        <AddTransactionDialog
          type={adding}
          categoryId={open?.id}
          onClose={() => setAdding(null)}
          // Show the month the new transaction landed in.
          onSaved={(date) => {
            const [year, number] = date.split('-').map(Number);
            setMonth(new Date(year, number - 1, 1));
          }}
        />
      )}
      {editing && (
        <CategoryDialog
          key={editing.id}
          target={{ kind: 'edit', category: editing }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function sectionOf(
  type: CategoryType,
  part: Summary['income'],
  categories: Category[],
  transactions: Transaction[],
): Section {
  // The API adds the money up; Number() is for display and shares only.
  return {
    type,
    total: Number(part.total),
    rows: part.byCategory.map((row) => {
      const category = categories.find((c) => c.id === row.categoryId);
      return {
        id: row.categoryId,
        name: category?.name ?? row.categoryName,
        icon: category?.icon ?? 'tag',
        color: category?.color ?? null,
        amount: Number(row.amount),
        transactions: transactions.filter(
          (tx) => tx.categoryId === row.categoryId,
        ),
      };
    }),
  };
}

function Month({
  categories,
  summary,
  transactions,
  currency,
  open,
  onToggle,
  onEdit,
  onAdd,
}: {
  categories: Category[];
  summary: Summary;
  transactions: Record<CategoryType, Transaction[]>;
  currency: string;
  open?: Category;
  onToggle: (id: string) => void;
  onEdit: (group: Category) => void;
  onAdd: () => void;
}) {
  const t = useTranslations('dashboard');
  const expense = sectionOf(
    'EXPENSE',
    summary.expense,
    categories,
    transactions.EXPENSE,
  );
  const income = sectionOf(
    'INCOME',
    summary.income,
    categories,
    transactions.INCOME,
  );
  const spent = new Map(expense.rows.map((row) => [row.id, row.amount]));
  const row = expense.rows.find((r) => r.id === open?.id);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[13fr_11fr]">
      <section
        aria-label={t('groups')}
        className="rounded-card border border-brand-200 bg-surface p-4"
      >
        <GroupRing
          groups={categories.filter((c) => c.type === 'EXPENSE')}
          spent={spent}
          total={expense.total}
          income={income.total}
          currency={currency}
          openId={open?.id}
          onToggle={onToggle}
        />
      </section>
      <div
        aria-live="polite"
        className={`min-w-0 rounded-card border border-brand-200 bg-surface p-4 ${open ? 'order-first lg:order-none' : ''}`}
      >
        {open ? (
          <OpenGroup
            group={open}
            amount={row?.amount ?? 0}
            transactions={row?.transactions ?? []}
            currency={currency}
            onBack={() => onToggle(open.id)}
            onEdit={() => onEdit(open)}
            onAdd={onAdd}
          />
        ) : (
          <GroupList sections={[expense, income]} currency={currency} />
        )}
      </div>
    </div>
  );
}
