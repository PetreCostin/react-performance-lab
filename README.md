# React Performance Lab

![CI](https://github.com/PetreCostin/react-performance-lab/actions/workflows/ci.yml/badge.svg)

An interactive demo of **React performance techniques** on a 100,000-row dataset. Each optimization has an on/off switch, and the app measures the effect live.

**Live demo:** https://petrecostin.github.io/react-performance-lab/

## The techniques

| Technique | Problem it solves | Implementation |
| --- | --- | --- |
| **Virtualization** | 100k DOM nodes freeze the browser | Custom `useVirtualList` hook renders only the visible rows (about 20) plus overscan. Pure `computeRange()` math, unit tested |
| **Web Worker** | Filtering and sorting 100k rows blocks the UI thread | `query.worker.ts` runs the query off the main thread and returns an `Int32Array` of indexes through a **transferable** buffer (zero-copy) |
| **Seeded data generation** | Copying 100k objects to a worker is slow | Main thread and worker each generate identical data from the same seed (`mulberry32` PRNG) |
| **Stale response protection** | A slow old query could overwrite a newer result | Request ids: answers to outdated queries are ignored |
| **`useDeferredValue`** | Typing feels laggy while results update | The input updates immediately and the expensive query uses the deferred value |
| **`React.memo` rows** | Unchanged rows re-render | Rows skip rendering when their data is the same |
| **rAF-batched scrolling** | Many scroll events per frame | At most one state update per animation frame |
| **Measuring without side effects** | `<Profiler>` doesn't work in production builds, and measuring can trigger re-renders | A `CommitProbe` layout effect times render + commit, and writes to an external store (`useSyncExternalStore`) so only the stats widget re-renders |

## Results

Production build, headless Chrome, 100,000 rows, searching "Wizz" (4,945 matches):

| | Time |
| --- | --- |
| Query in Web Worker | ~20–60 ms (UI stays responsive) |
| Update with virtualization | **~5 ms** (21 DOM rows) |
| Update without virtualization | **~86 ms** (4,945 DOM rows) |

These numbers come from one machine. Open the demo and compare on yours.

## Project structure

```
src/
  data/
    generate.ts        seeded dataset generator
    query.ts           pure filter/sort → Int32Array of indexes
    query.worker.ts    the same query in a Web Worker
  hooks/
    useQuery.ts        worker vs main thread, stale-response handling
    useVirtualList.ts  computeRange() + scroll handling
    renderStats.ts     CommitProbe + tiny external store
  components/
    Tables.tsx         VirtualTable and NaiveTable
    Row.tsx            memoized row
  App.tsx              controls and stats
tests/                 12 tests: virtualization math, query logic, UI behavior
```

## Getting started

```bash
npm install
npm run dev
npm test
npm run build && npm run preview   # measure the production build
```

## License

MIT
