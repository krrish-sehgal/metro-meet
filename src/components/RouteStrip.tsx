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
    <div ref={scrollerRef} className={s.scroller} role="list" aria-label={`${line.name} stations`}>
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
  );
}
