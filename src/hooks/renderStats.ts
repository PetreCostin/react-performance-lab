import { useLayoutEffect, useSyncExternalStore, type RefObject } from 'react';

export interface RenderStats {
  renders: number;
  lastMs: number;
}

/**
 * A tiny external store. Writing a measurement here re-renders only the
 * component that displays it, never the table being measured (otherwise
 * measuring would cause the renders it measures).
 */
export function createStatsStore() {
  let value: RenderStats = { renders: 0, lastMs: 0 };
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    record(ms: number) {
      value = { renders: value.renders + 1, lastMs: ms };
      listeners.forEach((l) => l());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type StatsStore = ReturnType<typeof createStatsStore>;

/**
 * Put this after the measured subtree. Its layout effect runs once React has
 * rendered and committed everything before it, so the elapsed time since the
 * parent started rendering is the real update cost. Unlike <Profiler>, this
 * also works in production builds.
 */
export function CommitProbe({ startRef, store }: { startRef: RefObject<number>; store: StatsStore }) {
  useLayoutEffect(() => {
    store.record(performance.now() - startRef.current);
  });
  return null;
}

export function useStats(store: StatsStore): RenderStats {
  return useSyncExternalStore(store.subscribe, store.get);
}
