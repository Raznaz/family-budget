import type { CategorySummary } from './demo-data';
import { formatMoney } from './money';

export function CategoryList({
  categories,
  currency,
}: {
  categories: CategorySummary[];
  currency: string;
}) {
  if (categories.length === 0) {
    return (
      <p className="py-12 text-center text-ink-muted">
        За этот месяц пока нет операций
      </p>
    );
  }

  return (
    <ul className="divide-y divide-brand-100 rounded-card bg-white shadow-sm">
      {categories.map((c) => (
        <li key={c.id} className="flex items-center gap-3 px-4 py-3">
          <span
            aria-hidden
            className="size-3 shrink-0 rounded-full"
            style={{ backgroundColor: c.color }}
          />
          <span className="flex-1 truncate" style={{ color: c.color }}>
            {c.name}
          </span>
          <span
            className={`tabular-nums ${c.type === 'INCOME' ? 'text-income' : 'text-expense'}`}
          >
            {formatMoney(c.total, currency)}
          </span>
        </li>
      ))}
    </ul>
  );
}
