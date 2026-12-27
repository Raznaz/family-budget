import { describe, expect, it } from 'vitest';
import { pickRing, ringLayout } from './ring';

const groups = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `g${i}` }));
const spent = (amounts: number[]) =>
  new Map(amounts.map((amount, i) => [`g${i}`, amount]));
const ids = (list: { id: string }[]) => list.map((g) => g.id);

describe('pickRing', () => {
  it('shows all of up to eight groups', () => {
    const ring = pickRing(groups(8), spent([]));
    expect(ring.shown).toHaveLength(8);
    expect(ring.hidden).toEqual([]);
  });

  it('keeps the seven largest in list order', () => {
    const ring = pickRing(groups(9), spent([1, 9, 2, 8, 3, 7, 4, 6, 5]));
    expect(ids(ring.shown)).toEqual(['g1', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8']);
    expect(ids(ring.hidden)).toEqual(['g0', 'g2']);
  });

  it('breaks ties by list order', () => {
    expect(ids(pickRing(groups(10), spent([])).hidden)).toEqual([
      'g7',
      'g8',
      'g9',
    ]);
  });

  it('gives the open group the place of the smallest of the seven', () => {
    const ring = pickRing(groups(9), spent([9, 8, 7, 6, 5, 4, 3, 2, 1]), 'g8');
    expect(ids(ring.shown)).toEqual(['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g8']);
  });
});

describe('ringLayout', () => {
  it('puts the first slot at the top and the rest around', () => {
    const { slots } = ringLayout([0, 0, 0, 0]);
    expect(slots.map((s) => [Math.round(s.x), Math.round(s.y)])).toEqual([
      [50, 15],
      [85, 50],
      [50, 85],
      [15, 50],
    ]);
    expect(slots.map((s) => s.up)).toEqual([true, false, false, false]);
  });

  it('draws no slices for a month without expenses', () => {
    expect(ringLayout([0, 0]).slices).toEqual([]);
  });

  it('draws a whole ring for a single group', () => {
    const { slices } = ringLayout([0, 5]);
    expect(slices.map((s) => s.slot)).toEqual([1]);
    expect(slices[0].arc).toMatch(/^M.+A130 130 0 1 1 /);
    expect(slices[0].arc).not.toContain('NaN');
    // The ends of an almost full arc must stay apart, or SVG cannot draw it.
    const [start, end, innerEnd, innerStart] = [
      ...slices[0].arc.matchAll(/(?:M|L|0 \d \d )([\d.]+ [\d.]+)/g),
    ].map((m) => m[1]);
    expect(end).not.toBe(start);
    expect(innerStart).not.toBe(innerEnd);
  });

  it('keeps a tiny share as its own slice', () => {
    expect(ringLayout([1000, 0.01]).slices.map((s) => s.slot)).toEqual([0, 1]);
  });
});
