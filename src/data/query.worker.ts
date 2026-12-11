/// <reference lib="webworker" />
import { generateTransactions } from './generate';
import { runQuery, type Query } from './query';

export interface WorkerRequest {
  id: number;
  count: number;
  query: Query;
}

let rows: ReturnType<typeof generateTransactions> | undefined;
let rowsCount = 0;

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, count, query } = event.data;
  if (!rows || rowsCount !== count) {
    rows = generateTransactions(count); // same seed as the main thread, so the data is identical
    rowsCount = count;
  }
  const result = runQuery(rows, query);
  // Transfer the buffer instead of copying it.
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, ...result }, [result.indices.buffer]);
};
