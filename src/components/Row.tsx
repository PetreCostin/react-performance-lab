import { memo, type CSSProperties } from 'react';
import type { Transaction } from '../data/generate';

const money = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });

interface Props {
  row: Transaction;
  style?: CSSProperties;
}

/** memo: rows whose data didn't change are skipped when the parent re-renders. */
export const Row = memo(function Row({ row, style }: Props) {
  return (
    <div className="row" role="row" style={style}>
      <span role="cell">{row.id}</span>
      <span role="cell">{row.date}</span>
      <span role="cell">{row.merchant}</span>
      <span role="cell" className="tag">
        {row.category}
      </span>
      <span role="cell">{row.city}</span>
      <span role="cell" className="num">
        {money.format(row.amount / 100)}
      </span>
    </div>
  );
});
