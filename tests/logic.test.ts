import { describe, expect, it } from 'vitest';
import { generateTransactions } from '../src/data/generate';
import { runQuery, type Query } from '../src/data/query';
import { computeRange } from '../src/hooks/useVirtualList';

describe('computeRange (virtualization math)', () => {
  it('renders only the visible rows plus overscan', () => {
    // 600px viewport, 30px rows: 20 visible rows; scrolled to row 100
    const range = computeRange(3000, 600, 30, 100_000, 5);
    expect(range).toEqual({ start: 95, end: 125, offsetTop: 95 * 30, totalHeight: 3_000_000 });
  });

  it('clamps at the top and the bottom', () => {
    expect(computeRange(0, 600, 30, 100, 5)).toMatchObject({ start: 0, end: 25 });
    expect(computeRange(2_700, 600, 30, 100, 5)).toMatchObject({ start: 85, end: 100 });
    expect(computeRange(-50, 600, 30, 100, 5).start).toBe(0); // iOS overscroll bounce
  });

  it('handles empty lists', () => {
    expect(computeRange(0, 600, 30, 0)).toEqual({ start: 0, end: 0, offsetTop: 0, totalHeight: 0 });
  });
});

describe('generateTransactions', () => {
  it('is deterministic for a seed (so the worker can rebuild the same data)', () => {
    expect(generateTransactions(500, 7)).toEqual(generateTransactions(500, 7));
    expect(generateTransactions(500, 7)).not.toEqual(generateTransactions(500, 8));
  });
});

describe('runQuery', () => {
  const rows = generateTransactions(5_000);
  const base: Query = { search: '', category: '', sortKey: 'date', sortDir: 'desc' };

  it('filters by category and search text (merchant or city, case-insensitive)', () => {
    const { indices } = runQuery(rows, { ...base, category: 'travel', search: 'CLUJ' });
    expect(indices.length).toBeGreaterThan(0);
    for (const i of indices) {
      expect(rows[i]!.category).toBe('travel');
      expect(rows[i]!.city.toLowerCase().includes('cluj') || rows[i]!.merchant.toLowerCase().includes('cluj')).toBe(true);
    }
  });

  it('sorts in both directions', () => {
    const asc = runQuery(rows, { ...base, sortKey: 'amount', sortDir: 'asc' }).indices;
    const amounts = Array.from(asc, (i) => rows[i]!.amount);
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));

    const desc = runQuery(rows, { ...base, sortKey: 'merchant', sortDir: 'desc' }).indices;
    expect(rows[desc[0]!]!.merchant >= rows[desc[desc.length - 1]!]!.merchant).toBe(true);
  });

  it('computes the total of the matching rows', () => {
    const { indices, totalAmount } = runQuery(rows, { ...base, category: 'health' });
    expect(totalAmount).toBe(Array.from(indices).reduce((s, i) => s + rows[i]!.amount, 0));
  });

  it('handles 100,000 rows quickly', () => {
    const big = generateTransactions(100_000);
    const { ms, indices } = runQuery(big, { ...base, search: 'a', sortKey: 'amount' });
    expect(indices.length).toBeGreaterThan(0);
    expect(ms).toBeLessThan(1_000);
  });
});
