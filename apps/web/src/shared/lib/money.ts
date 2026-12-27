const MINUS = '−';

export function formatMoney(amount: number, currency: string, locale: string) {
  // Cents are shown only when there are some.
  const digits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export function currencySymbol(currency: string, locale: string) {
  return (
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value ?? currency
  );
}

// Income and expense differ by sign as well as colour. Zero is neither.
export function formatSigned(
  amount: number,
  type: 'INCOME' | 'EXPENSE',
  currency: string,
  locale: string,
) {
  const sign = amount === 0 ? '' : type === 'INCOME' ? '+' : MINUS;
  return `${sign}${formatMoney(amount, currency, locale)}`;
}
