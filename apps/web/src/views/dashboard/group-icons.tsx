'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CategoryBadge, type Category } from '@/entities/category';
import { formatMoney } from '@/shared/lib';
import { shareLabel } from './share';

/** Every expense group as a round button with its share of the month. */
export function GroupIcons({
  groups,
  spent,
  total,
  currency,
  openId,
  onToggle,
}: {
  groups: Category[];
  /** Expense of the month by group id; a group without expenses is absent. */
  spent: Map<string, number>;
  total: number;
  currency: string;
  openId?: string;
  onToggle: (id: string) => void;
}) {
  const t = useTranslations('dashboard');
  const locale = useLocale();

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-2 gap-y-4">
      {groups.map((c) => {
        const amount = spent.get(c.id);
        const share = amount ? shareLabel(amount, total) : '';
        const on = c.id === openId;
        return (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={on}
              aria-label={
                amount
                  ? t('groupLabel', {
                      name: c.name,
                      amount: formatMoney(amount, currency, locale),
                      share,
                    })
                  : t('groupUnused', { name: c.name })
              }
              onClick={() => onToggle(c.id)}
              className="group flex w-full flex-col items-center gap-1.5 text-sm"
            >
              <span
                className={`rounded-full ${
                  on
                    ? 'ring-3 ring-ink ring-offset-3 ring-offset-surface'
                    : 'group-hover:ring-5 group-hover:ring-brand-100'
                } ${openId && !on ? 'opacity-40 group-hover:opacity-100' : ''}`}
              >
                <CategoryBadge
                  icon={c.icon}
                  color={c.color}
                  size={56}
                  outlined={!amount}
                />
              </span>
              <span className="text-center leading-tight font-semibold break-words">
                {c.name}
              </span>
              <span className="text-ink-muted tabular-nums">{share}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
