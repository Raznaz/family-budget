// Placeholder data until the categories and transactions phases provide the
// real thing. Delete this file when the last screen stops importing it.
export type DemoType = 'INCOME' | 'EXPENSE';

// Names and notes live in messages under `demo.categories.<id>` / `demo.notes.<id>`.
export type DemoCategory = { id: string; type: DemoType };

export type DemoTransaction = {
  id: string;
  /** Day of the shown month. */
  day: number;
  categoryId: string;
  amount: number;
};

export const DEMO_CATEGORIES: DemoCategory[] = [
  { id: 'salary', type: 'INCOME' },
  { id: 'food', type: 'EXPENSE' },
  { id: 'utilities', type: 'EXPENSE' },
  { id: 'transport', type: 'EXPENSE' },
  { id: 'cafe', type: 'EXPENSE' },
  { id: 'health', type: 'EXPENSE' },
  { id: 'other', type: 'EXPENSE' },
];

export const DEMO_TRANSACTIONS: DemoTransaction[] = [
  { id: 't1', day: 10, categoryId: 'food', amount: 850 },
  { id: 't2', day: 10, categoryId: 'transport', amount: 220 },
  { id: 't3', day: 9, categoryId: 'cafe', amount: 640 },
  { id: 't4', day: 9, categoryId: 'health', amount: 380 },
  {
    id: 't5',
    day: 8,
    categoryId: 'utilities',
    amount: 1300,
  },
  { id: 't6', day: 8, categoryId: 'food', amount: 720 },
  { id: 't7', day: 5, categoryId: 'salary', amount: 45000 },
  { id: 't8', day: 3, categoryId: 'utilities', amount: 3000 },
  { id: 't9', day: 2, categoryId: 'food', amount: 7880 },
  { id: 't10', day: 2, categoryId: 'transport', amount: 2080 },
  { id: 't11', day: 1, categoryId: 'cafe', amount: 1210 },
  { id: 't12', day: 1, categoryId: 'health', amount: 820 },
  { id: 't13', day: 1, categoryId: 'other', amount: 1000 },
  { id: 't14', day: 1, categoryId: 'salary', amount: 17000 },
];

const byId = new Map(DEMO_CATEGORIES.map((c) => [c.id, c]));
export const categoryOf = (id: string) => byId.get(id)!;

export type TotalsRow = DemoCategory & { total: number };

export function demoTotals() {
  const rows: TotalsRow[] = DEMO_CATEGORIES.map((c) => ({
    ...c,
    total: DEMO_TRANSACTIONS.filter((t) => t.categoryId === c.id).reduce(
      (sum, t) => sum + t.amount,
      0,
    ),
  }));
  const income = rows
    .filter((r) => r.type === 'INCOME')
    .reduce((s, r) => s + r.total, 0);
  const expense = rows
    .filter((r) => r.type === 'EXPENSE')
    .reduce((s, r) => s + r.total, 0);
  return {
    rows,
    expenseRows: rows
      .filter((r) => r.type === 'EXPENSE')
      .sort((a, b) => b.total - a.total),
    income,
    expense,
    balance: income - expense,
  };
}
