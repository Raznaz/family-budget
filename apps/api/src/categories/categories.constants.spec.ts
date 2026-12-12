import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  DEFAULT_CATEGORIES,
} from './categories.constants';

describe('category constants', () => {
  it('has no duplicate icons or colors', () => {
    expect(new Set(CATEGORY_ICONS).size).toBe(CATEGORY_ICONS.length);
    expect(new Set(CATEGORY_COLORS).size).toBe(CATEGORY_COLORS.length);
  });

  it('uses only #rrggbb colors', () => {
    for (const c of CATEGORY_COLORS) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('default categories use listed icons and colors', () => {
    for (const c of DEFAULT_CATEGORIES) {
      expect(CATEGORY_ICONS).toContain(c.icon);
      expect(CATEGORY_COLORS).toContain(c.color);
    }
  });

  it('default categories are unique by name and type, 8 expense + 2 income', () => {
    const keys = DEFAULT_CATEGORIES.map((c) => `${c.type}:${c.name}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(DEFAULT_CATEGORIES.filter((c) => c.type === 'EXPENSE')).toHaveLength(
      8,
    );
    expect(DEFAULT_CATEGORIES.filter((c) => c.type === 'INCOME')).toHaveLength(
      2,
    );
  });
});
