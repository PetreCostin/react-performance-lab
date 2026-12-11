import { useEffect } from 'react';
import type { Transaction } from '../data/generate';
import { useVirtualList } from '../hooks/useVirtualList';
import { Row } from './Row';

export const ROW_HEIGHT = 36;
export const NAIVE_LIMIT = 10_000;

interface TableProps {
  rows: Transaction[];
  indices: Int32Array;
}

const Header = () => (
  <div className="row header" role="row">
    {['#', 'Date', 'Merchant', 'Category', 'City', 'Amount'].map((h) => (
      <span key={h} role="columnheader">
        {h}
      </span>
    ))}
  </div>
);

/** Renders only about 30 rows, whatever the result size. */
export function VirtualTable({ rows, indices }: TableProps) {
  const { containerRef, onScroll, scrollToTop, range } = useVirtualList(indices.length, ROW_HEIGHT);

  // Jump back to the top when the result set changes.
  useEffect(scrollToTop, [indices, scrollToTop]);

  const visible = [];
  for (let i = range.start; i < range.end; i++) {
    const row = rows[indices[i]!]!;
    visible.push(<Row key={row.id} row={row} style={{ position: 'absolute', top: i * ROW_HEIGHT, height: ROW_HEIGHT }} />);
  }

  return (
    <div className="table" role="table" aria-rowcount={indices.length}>
      <Header />
      <div className="viewport" ref={containerRef} onScroll={onScroll} data-testid="viewport">
        <div style={{ height: range.totalHeight, position: 'relative' }}>{visible}</div>
      </div>
    </div>
  );
}

/** The naive version: one DOM row per result (capped, or the tab would freeze). */
export function NaiveTable({ rows, indices }: TableProps) {
  const count = Math.min(indices.length, NAIVE_LIMIT);
  const items = [];
  for (let i = 0; i < count; i++) {
    const row = rows[indices[i]!]!;
    items.push(<Row key={row.id} row={row} style={{ height: ROW_HEIGHT }} />);
  }
  return (
    <div className="table" role="table" aria-rowcount={indices.length}>
      <Header />
      <div className="viewport">{items}</div>
      {indices.length > NAIVE_LIMIT && (
        <p className="note">Showing the first {NAIVE_LIMIT.toLocaleString()} rows. More would freeze the browser.</p>
      )}
    </div>
  );
}
