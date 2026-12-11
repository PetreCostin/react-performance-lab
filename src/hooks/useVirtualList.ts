import { useCallback, useEffect, useRef, useState } from 'react';

export interface Range {
  start: number; // first rendered index (inclusive)
  end: number; // last rendered index (exclusive)
  offsetTop: number; // px from the top to the first rendered row
  totalHeight: number;
}

/**
 * Which rows are visible? Only these (plus a few extra above and below, the
 * "overscan") get rendered. The rest is empty space of the right height, so
 * the scrollbar still behaves normally.
 */
export function computeRange(
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  count: number,
  overscan = 5,
): Range {
  const totalHeight = count * rowHeight;
  if (count === 0) return { start: 0, end: 0, offsetTop: 0, totalHeight };

  const firstVisible = Math.floor(Math.max(0, scrollTop) / rowHeight);
  const visibleCount = Math.ceil(viewportHeight / rowHeight);
  const start = Math.max(0, firstVisible - overscan);
  const end = Math.min(count, firstVisible + visibleCount + overscan);
  return { start, end, offsetTop: start * rowHeight, totalHeight };
}

export function useVirtualList(count: number, rowHeight: number, overscan = 5) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(600);
  const frame = useRef(0);

  // Batch scroll updates to one per animation frame.
  const onScroll = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (containerRef.current) setScrollTop(containerRef.current.scrollTop);
    });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(([entry]) => entry && setViewportHeight(entry.contentRect.height))
      : undefined;
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    if (containerRef.current) containerRef.current.scrollTop = 0;
    setScrollTop(0);
  }, []);

  return { containerRef, onScroll, scrollToTop, range: computeRange(scrollTop, viewportHeight, rowHeight, count, overscan) };
}
