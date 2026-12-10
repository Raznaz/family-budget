// Placeholder until the categories/transactions phases provide real data.
export type CategorySummary = {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  total: number;
  color: string;
};

export const DEMO_CATEGORIES: CategorySummary[] = [
  {
    id: '1',
    name: 'Зарплата',
    type: 'INCOME',
    total: 100000,
    color: '#2f9e63',
  },
  { id: '2', name: 'Аренда', type: 'EXPENSE', total: 30000, color: '#3b82c4' },
  {
    id: '3',
    name: 'Кафе и рестораны',
    type: 'EXPENSE',
    total: 8000,
    color: '#6b7a72',
  },
  {
    id: '4',
    name: 'Транспорт',
    type: 'EXPENSE',
    total: 4000,
    color: '#5b6f8a',
  },
  {
    id: '5',
    name: 'Продукты',
    type: 'EXPENSE',
    total: 12000,
    color: '#d6407a',
  },
  { id: '6', name: 'Здоровье', type: 'EXPENSE', total: 3500, color: '#a83232' },
  { id: '7', name: 'Одежда', type: 'EXPENSE', total: 6000, color: '#8a4fb0' },
  { id: '8', name: 'Связь', type: 'EXPENSE', total: 1500, color: '#4a5a52' },
];
