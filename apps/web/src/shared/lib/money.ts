const MINUS = '−';

export function formatMoney(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, {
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
  locale: string,
) {
  return `${type === 'INCOME' ? '+' : MINUS}${formatMoney(amount, currency, locale)}`;
}
