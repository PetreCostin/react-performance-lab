import type { Transaction } from './generate';

export type SortKey = 'date' | 'amount' | 'merchant';

export interface Query {
  search: string;
  category: string; // '' = all
  sortKey: SortKey;
  sortDir: 'asc' | 'desc';
}

export interface QueryResult {
  /** Indexes into the full dataset. An Int32Array can be transferred between threads without copying. */
  indices: Int32Array;
  totalAmount: number;
  ms: number;
}

/** Filters and sorts the dataset. Pure, so it runs the same on the main thread, in a worker or in tests. */
export function runQuery(rows: Transaction[], query: Query): QueryResult {
  const start = performance.now();
  const search = query.search.trim().toLowerCase();

  const matches: number[] = [];
  let totalAmount = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    if (query.category && r.category !== query.category) continue;
    if (search && !r.merchant.toLowerCase().includes(search) && !r.city.toLowerCase().includes(search)) continue;
    matches.push(i);
    totalAmount += r.amount;
  }

  const dir = query.sortDir === 'asc' ? 1 : -1;
  const key = query.sortKey;
  matches.sort((a, b) => {
    const x = rows[a]![key];
    const y = rows[b]![key];
    if (x < y) return -dir;
    if (x > y) return dir;
    return a - b; // stable tie-break
  });

  return { indices: Int32Array.from(matches), totalAmount, ms: performance.now() - start };
}
