import { describe, expect, it } from 'vitest';
import { monthRange } from './model';

describe('monthRange', () => {
  it.each([
    [new Date(2026, 11, 1), '2026-12-01', '2026-12-31'],
    [new Date(2026, 0, 31, 23, 59), '2026-01-01', '2026-01-31'],
    [new Date(2026, 1, 1), '2026-02-01', '2026-02-28'],
    [new Date(2028, 1, 1), '2028-02-01', '2028-02-29'],
  ])('%s covers %s to %s', (month, dateFrom, dateTo) => {
    expect(monthRange(month)).toEqual({ dateFrom, dateTo });
  });
});
