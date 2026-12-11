import { useEffect, useRef, useState } from 'react';
import type { Transaction } from '../data/generate';
import { runQuery, type Query, type QueryResult } from '../data/query';
import type { WorkerRequest } from '../data/query.worker';

/**
 * Runs filter/sort either in a Web Worker (the UI never freezes) or on the
 * main thread (for comparison). Responses to old queries are ignored, so a
 * slow result can never overwrite a newer one.
 */
export function useQuery(rows: Transaction[], query: Query, useWorker: boolean) {
  const [result, setResult] = useState<QueryResult | null>(null);
  const [pending, setPending] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const latestId = useRef(0);
  const workerSupported = typeof Worker !== 'undefined';

  useEffect(() => {
    if (!useWorker || !workerSupported) return;
    const worker = new Worker(new URL('../data/query.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<QueryResult & { id: number }>) => {
      if (e.data.id !== latestId.current) return; // stale response
      setResult({ indices: e.data.indices, totalAmount: e.data.totalAmount, ms: e.data.ms });
      setPending(false);
    };
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [useWorker, workerSupported]);

  useEffect(() => {
    const id = ++latestId.current;
    const worker = workerRef.current;
    if (useWorker && worker) {
      setPending(true);
      const message: WorkerRequest = { id, count: rows.length, query };
      worker.postMessage(message);
    } else {
      setResult(runQuery(rows, query)); // blocks the main thread
      setPending(false);
    }
  }, [rows, query, useWorker]);

  return { result, pending, workerSupported };
}
