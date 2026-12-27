'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CategoryBadge, type Category } from '@/entities/category';
import { formatMoney } from '@/shared/lib';
import { shareLabel } from './share';

export type Groups = {
  /** Expense of the month by group id; a group without expenses is absent. */
  spent: Map<string, number>;
  total: number;
  currency: string;
  openId?: string;
  onToggle: (id: string) => void;
};

/** One expense group as a round button with its share of the month. */
export function GroupButton({
  group,
  spent,
  total,
  currency,
  openId,
  onToggle,
  size,
  up = false,
  nameClassName = '',
}: Groups & {
  group: Category;
  size: number | string;
  /** Puts the label above the badge. */
  up?: boolean;
  nameClassName?: string;
}) {
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const amount = spent.get(group.id);
  const share = amount ? shareLabel(amount, total) : '';
  const on = group.id === openId;

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={
        amount
          ? t('groupLabel', {
              name: group.name,
              amount: formatMoney(amount, currency, locale),
              share,
            })
          : t('groupUnused', { name: group.name })
      }
      onClick={() => onToggle(group.id)}
      className={`group flex w-full items-center gap-1 text-sm ${up ? 'flex-col-reverse' : 'flex-col'}`}
    >
      <span
        className={`rounded-full ${
          on
            ? 'ring-3 ring-ink ring-offset-3 ring-offset-surface'
            : 'group-hover:ring-5 group-hover:ring-brand-100'
        } ${openId && !on ? 'opacity-40 group-hover:opacity-100' : ''}`}
      >
        <CategoryBadge
          icon={group.icon}
          color={group.color}
          size={size}
          outlined={!amount}
        />
      </span>
      <span className="text-center leading-tight">
        <span className={`block font-semibold break-words ${nameClassName}`}>
          {group.name}
        </span>
        <span className="block text-ink-muted tabular-nums">{share}</span>
      </span>
    </button>
  );
}

/** Every expense group at once, as a grid. */
export function GroupIcons({
  groups,
  ...props
}: Groups & { groups: Category[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-2 gap-y-4">
      {groups.map((group) => (
        <li key={group.id}>
          <GroupButton {...props} group={group} size={56} />
        </li>
      ))}
    </ul>
  );
}
