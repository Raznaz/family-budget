'use client';

import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Category } from '@/entities/category';
import { formatSigned } from '@/shared/lib';
import { GroupButton, GroupIcons, type Groups } from './group-icons';
import { pickRing, ringLayout } from './ring';
import { shareLabel } from './share';

// Also the fallback colour of a category badge.
const REST_COLOR = '#5a6b7a';
const HIDE_NAME = '@max-[24rem]:hidden';

/**
 * Expense ring of the month with the group buttons around it. With more than
 * eight groups, one more button swaps the ring for the full list.
 */
export function GroupRing({
  groups,
  income,
  ...props
}: Groups & { groups: Category[]; income: number }) {
  const { spent, total, currency, openId, onToggle } = props;
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const [all, setAll] = useState(false);

  if (all)
    return (
      <>
        <button
          type="button"
          onClick={() => setAll(false)}
          className="mb-3 flex min-h-11 items-center gap-2 rounded-xl pr-3 pl-2 font-bold text-brand-700 hover:bg-brand-100"
        >
          <ArrowLeft className="size-5" aria-hidden />
          {t('backToRing')}
        </button>
        <GroupIcons
          {...props}
          groups={groups}
          onToggle={(id) => {
            setAll(false);
            onToggle(id);
          }}
        />
      </>
    );

  const { shown, hidden } = pickRing(groups, spent, openId);
  const places = shown.map((g) => ({
    id: g.id,
    color: g.color ?? REST_COLOR,
    amount: spent.get(g.id) ?? 0,
  }));
  if (hidden.length > 0)
    places.push({
      id: '',
      color: REST_COLOR,
      amount: hidden.reduce((sum, g) => sum + (spent.get(g.id) ?? 0), 0),
    });
  const { slots, slices } = ringLayout(places.map((p) => p.amount));
  const open = shown.find((g) => g.id === openId);
  const place = (i: number) => ({
    left: `${slots[i].x}%`,
    top: `${slots[i].y}%`,
    // The badge, not the whole button, is centred on the slot.
    transform: slots[i].up
      ? 'translate(-50%, calc(-100% + var(--badge) / 2))'
      : 'translate(-50%, calc(var(--badge) / -2))',
  });
  const spot = 'absolute w-18 @min-[28rem]:w-24';

  return (
    <div className="@container mx-auto w-full max-w-148">
      <div className="relative aspect-square [--badge:3rem] @min-[28rem]:[--badge:4rem]">
        {/* Hidden from assistive technology: the buttons carry it all. */}
        <svg
          viewBox="0 0 600 600"
          aria-hidden
          className="absolute inset-0 size-full"
        >
          <circle
            cx="300"
            cy="300"
            r="106"
            fill="none"
            strokeWidth="48"
            className="stroke-track"
          />
          {slices.map((slice) => {
            const { id, color } = places[slice.slot];
            return (
              <g
                key={id}
                opacity={openId && openId !== id ? 0.25 : 1}
                onClick={() => (id ? onToggle(id) : setAll(true))}
                className="cursor-pointer"
              >
                <path
                  d={slice.line}
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                />
                <path
                  data-slice={id}
                  d={slice.arc}
                  fill={color}
                  // No border on a lone slice: it would show as a seam.
                  strokeWidth={slices.length > 1 ? 3 : 0}
                  className="stroke-surface"
                />
              </g>
            );
          })}
        </svg>
        <div
          data-testid="ring-centre"
          className="pointer-events-none absolute top-1/2 left-1/2 w-[26%] -translate-1/2 text-center font-display text-[length:clamp(0.75rem,4cqw,1.4rem)] leading-tight font-extrabold tabular-nums"
        >
          {open ? (
            <>
              <span className="block font-sans font-normal break-words text-ink-muted">
                {open.name}
              </span>
              <span className="block">
                {shareLabel(spent.get(open.id) ?? 0, total)}
              </span>
            </>
          ) : (
            <>
              <span className="block text-income">
                {formatSigned(income, 'INCOME', currency, locale)}
              </span>
              <span className="block text-expense">
                {formatSigned(total, 'EXPENSE', currency, locale)}
              </span>
            </>
          )}
        </div>
        {shown.map((group, i) => (
          <div key={group.id} className={spot} style={place(i)}>
            <GroupButton
              {...props}
              group={group}
              size="var(--badge)"
              up={slots[i].up}
              nameClassName={HIDE_NAME}
            />
          </div>
        ))}
        {hidden.length > 0 && (
          <button
            type="button"
            onClick={() => setAll(true)}
            aria-label={t('showAll')}
            className={`${spot} flex items-center gap-1 text-sm ${slots[shown.length].up ? 'flex-col-reverse' : 'flex-col'}`}
            style={place(shown.length)}
          >
            <span className="flex size-(--badge) items-center justify-center rounded-full bg-brand-100 hover:bg-brand-200">
              <LayoutGrid className="size-1/2" aria-hidden />
            </span>
            <span
              className={`text-center leading-tight font-semibold ${HIDE_NAME}`}
            >
              {t('allGroups')}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
