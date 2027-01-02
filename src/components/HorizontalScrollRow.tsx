import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalScrollRowProps {
  children: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  rowClassName?: string;
  scrollStepPx?: number;
  testId?: string;
}

/**
 * Single-row horizontal scroller with:
 * - Always-visible interactive scrollbar below the row (works on macOS, iOS, Android, Windows & Linux)
 * - Left / Right arrow buttons
 * - Mouse wheel horizontal scrolling (yields at edges so page scroll never traps)
 * - Touch swipe support + click/drag scrollbar thumb
 */
export const HorizontalScrollRow: React.FC<HorizontalScrollRowProps> = ({
  children,
  ariaLabel,
  className = '',
  rowClassName = 'gap-2',
  scrollStepPx = 220,
  testId
}) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ startX: number; startScrollLeft: number } | null>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [thumbMetrics, setThumbMetrics] = useState({
    widthPct: 100,
    leftPct: 0,
    valueNow: 0,
    scrollable: false
  });

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const scrollW = el.scrollWidth;
    const clientW = el.clientWidth;
    const maxLeft = Math.max(0, scrollW - clientW);
    const scrollable = maxLeft > 1;

    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(scrollable && el.scrollLeft < maxLeft - 1);

    if (!scrollable || scrollW <= 0) {
      setThumbMetrics({ widthPct: 100, leftPct: 0, valueNow: 0, scrollable: false });
      return;
    }

    const rawWidthPct = (clientW / scrollW) * 100;
    const widthPct = Math.max(18, Math.min(92, rawWidthPct));
    const ratio = Math.max(0, Math.min(1, el.scrollLeft / maxLeft));
    const leftPct = ratio * (100 - widthPct);
    setThumbMetrics({
      widthPct,
      leftPct,
      valueNow: Math.round(ratio * 100),
      scrollable: true
    });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateScrollState();

    const onScroll = () => updateScrollState();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScrollState);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
      Array.from(el.children).forEach((child) => ro?.observe(child));
    }

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateScrollState);
      ro?.disconnect();
    };
  }, [updateScrollState, children]);

  const scrollByDir = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * scrollStepPx, behavior: 'smooth' });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxLeft = el.scrollWidth - el.clientWidth;
    if (maxLeft <= 1) return;

    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
      const next = el.scrollLeft + e.deltaY;
      const movingRight = e.deltaY > 0;
      const canMove = movingRight ? el.scrollLeft < maxLeft - 1 : el.scrollLeft > 1;
      if (canMove) {
        e.preventDefault();
        el.scrollLeft = Math.max(0, Math.min(maxLeft, next));
      }
    }
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    const track = trackRef.current;
    if (!el || !track || !thumbMetrics.scrollable) return;
    // Ignore direct clicks on thumb (handled by thumb pointerdown)
    if ((e.target as HTMLElement)?.dataset?.hscrollThumb === 'true') return;

    const rect = track.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const maxLeft = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: clickRatio * maxLeft, behavior: 'smooth' });
  };

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || !thumbMetrics.scrollable) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startScrollLeft: el.scrollLeft
    };
  };

  const handleThumbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = scrollerRef.current;
    const track = trackRef.current;
    if (!drag || !el || !track) return;

    const maxLeft = el.scrollWidth - el.clientWidth;
    const trackWidth = Math.max(1, track.getBoundingClientRect().width);
    const availableTravel = Math.max(1, trackWidth * (1 - thumbMetrics.widthPct / 100));
    const dx = e.clientX - drag.startX;
    const nextScroll = drag.startScrollLeft + (dx / availableTravel) * maxLeft;
    el.scrollLeft = Math.max(0, Math.min(maxLeft, nextScroll));
  };

  const handleThumbPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    dragStateRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const showArrows = canScrollLeft || canScrollRight;

  return (
    <div className={`min-w-0 space-y-1.5 ${className}`}>
      <div className="relative flex items-center gap-1 min-w-0">
        {showArrows && (
          <button
            type="button"
            onClick={() => scrollByDir(-1)}
            disabled={!canScrollLeft}
            aria-label={ariaLabel ? `Scroll ${ariaLabel} left` : 'Scroll left'}
            className="shrink-0 w-7 h-7 rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors z-10"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollerRef}
          data-testid={testId}
          role="region"
          aria-label={ariaLabel}
          onWheel={handleWheel}
          className={`flex-1 min-w-0 flex flex-nowrap items-stretch overflow-x-auto overflow-y-hidden touch-pan-x no-scrollbar ${rowClassName}`}
        >
          {children}
        </div>

        {showArrows && (
          <button
            type="button"
            onClick={() => scrollByDir(1)}
            disabled={!canScrollRight}
            aria-label={ariaLabel ? `Scroll ${ariaLabel} right` : 'Scroll right'}
            className="shrink-0 w-7 h-7 rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors z-10"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Always-visible scrollbar below every row */}
      <div
        ref={trackRef}
        data-testid={testId ? `${testId}-scrollbar` : undefined}
        role="scrollbar"
        aria-orientation="horizontal"
        aria-label={ariaLabel ? `${ariaLabel} scrollbar` : 'Horizontal scrollbar'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={thumbMetrics.valueNow}
        onPointerDown={handleTrackPointerDown}
        className={`relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700/80 border border-slate-300/70 dark:border-slate-600/70 select-none ${
          thumbMetrics.scrollable ? 'cursor-pointer' : 'opacity-65'
        } ${showArrows ? 'px-0' : ''}`}
      >
        <div
          data-hscroll-thumb="true"
          onPointerDown={handleThumbPointerDown}
          onPointerMove={handleThumbPointerMove}
          onPointerUp={handleThumbPointerUp}
          onPointerCancel={handleThumbPointerUp}
          style={{
            width: `${thumbMetrics.widthPct}%`,
            left: `${thumbMetrics.leftPct}%`
          }}
          className={`absolute top-0.5 bottom-0.5 rounded-full transition-colors ${
            thumbMetrics.scrollable
              ? 'bg-slate-500 hover:bg-slate-600 active:bg-blue-600 dark:bg-slate-400 dark:hover:bg-slate-300 cursor-grab active:cursor-grabbing'
              : 'bg-slate-400/70 dark:bg-slate-500/70'
          }`}
        />
      </div>
    </div>
  );
};

export default HorizontalScrollRow;
