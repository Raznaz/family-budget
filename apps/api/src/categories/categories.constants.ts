// Icon keys are lucide icon names (kebab-case). The web app maps each key to
// a component (features/categories/icons.ts); keep both lists in sync. An
// unknown key renders as a fallback icon there, so drift never breaks a screen.
// Category.icon is a plain string: adding an icon needs no migration.
export const CATEGORY_ICONS = [
  'tag',
  'shopping-cart',
  'shopping-bag',
  'utensils',
  'coffee',
  'car',
  'bus',
  'fuel',
  'house',
  'lightbulb',
  'wifi',
  'smartphone',
  'heart-pulse',
  'pill',
  'shirt',
  'graduation-cap',
  'book-open',
  'gamepad-2',
  'film',
  'music',
  'plane',
  'gift',
  'baby',
  'paw-print',
  'dumbbell',
  'wrench',
  'scissors',
  'sparkles',
  'receipt',
  'briefcase',
  'wallet',
  'banknote',
  'piggy-bank',
  'trending-up',
  'landmark',
  'ellipsis',
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

// Dark enough for white icons on top; keep in step with the tokens in
// apps/web/src/app/globals.css.
export const CATEGORY_COLORS = [
  '#1f7a4d',
  '#2f6f9f',
  '#4f46a5',
  '#7a4fb0',
  '#b0436a',
  '#a8432f',
  '#c2410c',
  '#b86a1d',
  '#8a7a1a',
  '#3a8a8a',
  '#5a6b7a',
  '#6b5b4b',
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number];

type DefaultCategory = {
  name: string;
  type: 'INCOME' | 'EXPENSE';
  icon: CategoryIcon;
  color: CategoryColor;
};

// Created for every new user (see SeedDefaultCategoriesHandler).
export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  {
    name: 'Продукты',
    type: 'EXPENSE',
    icon: 'shopping-cart',
    color: '#1f7a4d',
  },
  { name: 'Коммуналка', type: 'EXPENSE', icon: 'lightbulb', color: '#b86a1d' },
  { name: 'Транспорт', type: 'EXPENSE', icon: 'bus', color: '#2f6f9f' },
  { name: 'Кафе и отдых', type: 'EXPENSE', icon: 'coffee', color: '#b0436a' },
  { name: 'Здоровье', type: 'EXPENSE', icon: 'heart-pulse', color: '#a8432f' },
  { name: 'Одежда', type: 'EXPENSE', icon: 'shirt', color: '#7a4fb0' },
  { name: 'Дом', type: 'EXPENSE', icon: 'house', color: '#3a8a8a' },
  { name: 'Другое', type: 'EXPENSE', icon: 'ellipsis', color: '#5a6b7a' },
  { name: 'Зарплата', type: 'INCOME', icon: 'banknote', color: '#1f7a4d' },
  { name: 'Подработка', type: 'INCOME', icon: 'briefcase', color: '#4f46a5' },
];
