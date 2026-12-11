import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { NaiveTable, VirtualTable } from './components/Tables';
import { CATEGORIES, generateTransactions } from './data/generate';
import type { Query, SortKey } from './data/query';
import { useQuery } from './hooks/useQuery';
import { CommitProbe, createStatsStore, useStats, type StatsStore } from './hooks/renderStats';

const SIZES = [10_000, 100_000, 250_000];
const money = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON', maximumFractionDigits: 0 });

export function App({ initialSize = 100_000 }: { initialSize?: number }) {
  const [size, setSize] = useState(initialSize);
  const [virtualized, setVirtualized] = useState(true);
  const [useWorker, setUseWorker] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [statsStore] = useState(createStatsStore);

  // Start of this render. <CommitProbe> after the table reads it once React
  // has committed the table to the DOM.
  const renderStart = useRef(0);
  renderStart.current = performance.now();

  // Generated once per size, not on every render.
  const rows = useMemo(() => generateTransactions(size), [size]);

  // The input updates right away. The expensive query uses the deferred value.
  const deferredSearch = useDeferredValue(search);
  const query: Query = useMemo(
    () => ({ search: deferredSearch, category, sortKey, sortDir }),
    [deferredSearch, category, sortKey, sortDir],
  );
  const { result, pending, workerSupported } = useQuery(rows, query, useWorker);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'merchant' ? 'asc' : 'desc');
    }
  };

  return (
    <div className="app">
      <header>
        <h1>React Performance Lab</h1>
        <p className="muted">Turn the optimizations on and off and watch the render times.</p>
      </header>

      <section className="controls" aria-label="Controls">
        <label>
          Rows
          <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s.toLocaleString()}
              </option>
            ))}
          </select>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={virtualized} onChange={(e) => setVirtualized(e.target.checked)} />
          Virtualization
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={useWorker && workerSupported}
            disabled={!workerSupported}
            onChange={(e) => setUseWorker(e.target.checked)}
          />
          Web Worker
        </label>
        <input type="search" placeholder="Search merchant or city…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <div className="sort" role="group" aria-label="Sort">
          {(['date', 'amount', 'merchant'] as SortKey[]).map((key) => (
            <button key={key} onClick={() => toggleSort(key)} aria-pressed={sortKey === key}>
              {key} {sortKey === key ? (sortDir === 'asc' ? '↑' : '↓') : ''}
            </button>
          ))}
        </div>
      </section>

      <section className="stats" aria-label="Statistics">
        <Stat label="Matching rows" value={result ? result.indices.length.toLocaleString() : '…'} />
        <Stat label="Total amount" value={result ? money.format(result.totalAmount / 100) : '…'} />
        <Stat label={`Query (${useWorker && workerSupported ? 'worker' : 'main thread'})`} value={result ? `${result.ms.toFixed(1)} ms` : '…'} />
        <RenderStatsView store={statsStore} />
        {pending && <span className="badge">updating…</span>}
      </section>

      {result && (
        <>
          {virtualized ? <VirtualTable rows={rows} indices={result.indices} /> : <NaiveTable rows={rows} indices={result.indices} />}
          <CommitProbe startRef={renderStart} store={statsStore} />
        </>
      )}
    </div>
  );
}

function RenderStatsView({ store }: { store: StatsStore }) {
  const stats = useStats(store);
  return (
    <>
      <Stat label="Last update (render + commit)" value={`${stats.lastMs.toFixed(1)} ms`} />
      <Stat label="Updates" value={String(stats.renders)} />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
