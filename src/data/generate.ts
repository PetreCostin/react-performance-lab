export interface Transaction {
  id: number;
  date: string; // YYYY-MM-DD
  merchant: string;
  category: string;
  city: string;
  amount: number; // bani (integer)
}

export const CATEGORIES = ['groceries', 'transport', 'restaurants', 'utilities', 'shopping', 'health', 'travel', 'entertainment'];
const MERCHANTS = ['Kaufland', 'Lidl', 'Mega Image', 'Uber', 'Bolt', 'eMAG', 'Altex', 'Catena', 'Starbucks', 'Netflix', 'Spotify', 'Enel', 'Digi', 'Decathlon', 'IKEA', 'CFR Calatori', 'Wizz Air', 'Glovo', 'Tazz', 'Cinema City'];
const CITIES = ['Bucuresti', 'Cluj-Napoca', 'Iasi', 'Timisoara', 'Constanta', 'Brasov', 'Sibiu', 'Oradea'];

/** Small, fast, seeded PRNG: the same seed always gives the same dataset. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic: the main thread and the Web Worker each generate the same
 * data from the seed, instead of copying 100k objects between threads.
 */
export function generateTransactions(count: number, seed = 42): Transaction[] {
  const rand = mulberry32(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)]!;
  const start = Date.UTC(2025, 0, 1);
  const rows: Transaction[] = new Array(count);

  for (let i = 0; i < count; i++) {
    const date = new Date(start + Math.floor(rand() * 700) * 86_400_000).toISOString().slice(0, 10);
    rows[i] = {
      id: i + 1,
      date,
      merchant: pick(MERCHANTS),
      category: pick(CATEGORIES),
      city: pick(CITIES),
      amount: Math.round(rand() * rand() * 200_000) + 100,
    };
  }
  return rows;
}
