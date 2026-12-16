'use client';

import { useEffect, useState } from 'react';
import { LedText } from './LedText';
import s from './LedTicker.module.css';

export function LedTicker({ lines, intervalMs = 4000 }: { lines: string[]; intervalMs?: number }) {
  const [i, setI] = useState(0);
  const count = lines.length;

  useEffect(() => {
    if (count < 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % count), intervalMs);
    return () => clearInterval(t);
  }, [count, intervalMs]);

  if (count === 0) return null;
  return (
    <div className={s.ticker} role="status" aria-live="off">
      <span key={i} className={s.line}>
        <LedText size="md">{lines[i % count]}</LedText>
      </span>
    </div>
  );
}
