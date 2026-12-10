'use client';

import { useState } from 'react';
import { useMe } from '@/features/auth/hooks';
import { BalanceCard } from './balance-card';
import { CategoryList } from './category-list';
import { DEMO_CATEGORIES } from './demo-data';
import { MonthSwitcher } from './month-switcher';
import { QuickAdd } from './quick-add';

export function Dashboard() {
  const { data: user } = useMe();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  if (!user) return null;

  const categories = DEMO_CATEGORIES;
  const balance = categories.reduce(
    (sum, c) => sum + (c.type === 'INCOME' ? c.total : -c.total),
    0,
  );

  return (
    <div className="mx-auto grid max-w-5xl gap-6 p-4 md:grid-cols-[1fr_20rem] md:p-8">
      <section aria-label="Категории" className="md:order-1">
        <CategoryList categories={categories} currency={user.currency} />
      </section>
      <aside className="space-y-6 md:sticky md:top-6 md:self-start">
        <MonthSwitcher month={month} onChange={setMonth} />
        <BalanceCard balance={balance} currency={user.currency} />
        <QuickAdd />
        <p className="text-center text-xs text-ink-muted">
          Демо-данные: появятся реальные после фаз categories и transactions
        </p>
      </aside>
    </div>
  );
}
