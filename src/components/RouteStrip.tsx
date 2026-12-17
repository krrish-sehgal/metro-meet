'use client';

import { useEffect, useRef, useState } from 'react';
import type { Line } from '@/lib/lines';
import s from './RouteStrip.module.css';

export interface RouteStripProps {
  line: Line;
  byStation?: Record<number, number>;
  current?: number;
  animate?: boolean;
  onPick?(index: number): void;
}

export function RouteStrip({ line, byStation, current, animate, onPick }: RouteStripProps) {
  const [shown, setShown] = useState(animate ? 0 : line.stations.length);
  const curRef = useRef<HTMLElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const n = line.stations.length;

  // the single orchestrated moment: dots light up one by one
  useEffect(() => {
    if (!animate) {
      setShown(n);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(n);
      return;
    }
    setShown(0);
    const step = Math.max(12, Math.min(60, 1400 / n));
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= n) clearInterval(t);
    }, step);
    return () => clearInterval(t);
  }, [animate, n, line.id]);

  // desktop: wheel scrolls sideways, mouse drag pans, clicks after a drag are swallowed
  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = sc.scrollWidth - sc.clientWidth;
      if (max <= 0) return;
      const next = sc.scrollLeft + e.deltaY;
      if ((e.deltaY < 0 && sc.scrollLeft <= 0) || (e.deltaY > 0 && sc.scrollLeft >= max)) return;
      e.preventDefault();
      sc.scrollLeft = Math.max(0, Math.min(max, next));
    };
    let startX = 0;
    let startLeft = 0;
    let dragging = false;
    let moved = false;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startLeft = sc.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        sc.setPointerCapture?.(e.pointerId);
        sc.dataset.drag = '';
      }
      if (moved) sc.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      dragging = false;
      delete sc.dataset.drag;
    };
    const onClickCapture = (e: MouseEvent) => {
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    };
    sc.addEventListener('wheel', onWheel, { passive: false });
    sc.addEventListener('pointerdown', onDown);
    sc.addEventListener('pointermove', onMove);
    sc.addEventListener('pointerup', onUp);
    sc.addEventListener('pointercancel', onUp);
    sc.addEventListener('click', onClickCapture, true);
    return () => {
      sc.removeEventListener('wheel', onWheel);
      sc.removeEventListener('pointerdown', onDown);
      sc.removeEventListener('pointermove', onMove);
      sc.removeEventListener('pointerup', onUp);
      sc.removeEventListener('pointercancel', onUp);
      sc.removeEventListener('click', onClickCapture, true);
    };
  }, []);

  const nudge = (dir: -1 | 1) => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sc.scrollBy({ left: dir * sc.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    // centre the current station without scrolling the page itself
    const sc = scrollerRef.current;
    const el = curRef.current;
    if (!sc || !el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = el.getBoundingClientRect();
    const b = sc.getBoundingClientRect();
    const left = sc.scrollLeft + (a.left - b.left) + a.width / 2 - sc.clientWidth / 2;
    sc.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
  }, [current, line.id]);

  return (
    <div className={s.wrap}>
      <button type="button" className={[s.arrow, s.prev].join(' ')} aria-label="Scroll stations left" onClick={() => nudge(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <button type="button" className={[s.arrow, s.next].join(' ')} aria-label="Scroll stations right" onClick={() => nudge(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    <div ref={scrollerRef} className={s.scroller} role="list" tabIndex={0} aria-label={`${line.name} stations`}>
      <div className={s.track}>
        {line.stations.map((name, idx) => {
          const count = byStation?.[idx] ?? 0;
          const lit = animate ? idx < shown : true;
          const isCur = current === idx;
          const cls = [s.dot, lit && (count > 0 || animate) ? s.lit : '', isCur ? s.cur : ''].join(' ');
          const label = `${name}${count > 0 ? `, ${count} here` : ''}${isCur ? ', you are here' : ''}`;
          const inner = (
            <>
              <span className={cls} aria-hidden="true" />
              <span className={[s.name, isCur ? s.curName : ''].join(' ')}>{name}</span>
            </>
          );
          return onPick ? (
            <button
              key={name + idx}
              type="button"
              role="listitem"
              className={s.stop}
              aria-label={label}
              aria-current={isCur ? 'location' : undefined}
              onClick={() => onPick(idx)}
              ref={isCur ? (el) => void (curRef.current = el) : undefined}
            >
              {inner}
            </button>
          ) : (
            <span
              key={name + idx}
              role="listitem"
              className={s.stop}
              aria-label={label}
              aria-current={isCur ? 'location' : undefined}
              ref={isCur ? (el) => void (curRef.current = el) : undefined}
            >
              {inner}
            </span>
          );
        })}
      </div>
    </div>
    </div>
  );
}
