const MINUS = '−';

export function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Income and expense differ by sign as well as colour.
export function formatSigned(
  amount: number,
  type: 'INCOME' | 'EXPENSE',
  currency: string,
) {
  return `${type === 'INCOME' ? '+' : MINUS}${formatMoney(amount, currency)}`;
}
