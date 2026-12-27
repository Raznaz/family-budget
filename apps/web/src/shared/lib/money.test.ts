import { describe, expect, it } from 'vitest';
import { formatMoney, formatSigned } from './money';

describe('formatMoney', () => {
  it.each([
    [0.3, '€0.30'],
    [150.5, '€150.50'],
    [1500, '€1,500'],
  ])('shows %s as %s', (amount, shown) => {
    expect(formatMoney(amount, 'EUR', 'en')).toBe(shown);
  });
});

describe('formatSigned', () => {
  it('signs by type, but not a zero', () => {
    expect(formatSigned(5, 'INCOME', 'EUR', 'en')).toBe('+€5');
    expect(formatSigned(5, 'EXPENSE', 'EUR', 'en')).toBe('−€5');
    expect(formatSigned(0, 'EXPENSE', 'EUR', 'en')).toBe('€0');
  });
});
