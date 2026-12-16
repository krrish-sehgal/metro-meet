'use client';

import { useEffect, useMemo, useState } from 'react';
import s from './Mascot.module.css';

export type MascotMood = 'walk' | 'hop' | 'play' | 'idle' | 'cycle';
type Phase = 'walk' | 'hop' | 'play' | 'idle';

const N = 16;

/** Builds a 16x16 lit-pixel grid: a round metro token with eyes. */
function frame(opts: { dy?: number; feet?: number[]; blink?: boolean; down?: boolean; handheld?: 0 | 1 | 2; squash?: boolean }): string[] {
  const g: number[][] = Array.from({ length: N }, () => Array(N).fill(0));
  const dy = opts.dy ?? 0;
  const cx = 7.5;
  const cy = 7.5 + dy;
  const ry = opts.squash ? 4.4 : 5.6;
  const cyy = opts.squash ? cy + 1 : cy;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = ((x - cx) / 5.6) ** 2 + ((y - cyy) / ry) ** 2;
      if (d <= 1) g[y][x] = 1;
    }
  const ey = Math.round(cyy) - 1 + (opts.down ? 1 : 0);
  const eyeRows = opts.blink ? [ey + 1] : [ey, ey + 1];
  for (const y of eyeRows) {
    if (y >= 0 && y < N) {
      g[y][5] = 0;
      g[y][10] = 0;
    }
  }
  // token slot on the forehead
  const sy = Math.round(cyy) - 4;
  for (let y = sy; y <= sy + 1; y++) if (y >= 0 && y < N && g[y][7] === 1) g[y][7] = 0;
  // feet
  const fy = Math.min(N - 1, Math.round(cyy) + 6);
  for (const x of opts.feet ?? []) g[fy][x] = 1;
  // handheld device with thumbs
  if (opts.handheld) {
    const hy = Math.round(cyy) + 1;
    for (let y = hy; y < hy + 3; y++) for (let x = 6; x < 10; x++) g[y][x] = 0;
    for (let x = 6; x < 10; x++) {
      g[hy][x] = 1;
      g[hy + 2][x] = 1;
    }
    g[hy + 1][6] = 1;
    g[hy + 1][9] = 1;
    g[hy + 1][opts.handheld === 1 ? 7 : 8] = 1;
  }
  return g.map((r) => r.join(''));
}

const FRAMES: Record<Phase, string[][]> = {
  walk: [frame({ feet: [5, 6, 10], dy: 0 }), frame({ feet: [6, 9, 10], dy: 0 })],
  hop: [frame({ squash: true }), frame({ dy: -2 }), frame({ dy: -3 }), frame({ dy: -2 }), frame({ squash: true })],
  play: [frame({ down: true, handheld: 1, feet: [5, 10] }), frame({ down: true, handheld: 2, feet: [5, 10] })],
  idle: [frame({ feet: [5, 10] }), frame({ feet: [5, 10] }), frame({ feet: [5, 10] }), frame({ feet: [5, 10], blink: true })],
};

const FRAME_MS: Record<Phase, number> = { walk: 220, hop: 170, play: 260, idle: 420 };
const PHASE_MS: Record<Phase, number> = { walk: 6000, hop: 1700, play: 3600, idle: 1500 };
const ORDER: Phase[] = ['walk', 'hop', 'play', 'idle'];

export interface MascotProps {
  mood?: MascotMood;
  size?: number;
}

/**
 * A small amber dot-matrix token character. Fills the width of its parent as a
 * non-interactive lane; the sprite walks along it in whole steps.
 */
export function Mascot({ mood = 'cycle', size = 48 }: MascotProps) {
  const [reduced, setReduced] = useState(true);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [tick, setTick] = useState(0);
  const [x, setX] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  const phase: Phase = reduced ? 'idle' : mood === 'cycle' ? ORDER[phaseIdx % ORDER.length] : mood;

  useEffect(() => {
    if (reduced || mood !== 'cycle') return;
    const t = setTimeout(() => setPhaseIdx((i) => i + 1), PHASE_MS[ORDER[phaseIdx % ORDER.length]]);
    return () => clearTimeout(t);
  }, [reduced, mood, phaseIdx]);

  useEffect(() => {
    if (reduced) return;
    setTick(0);
    const t = setInterval(() => {
      setTick((n) => n + 1);
      if (phase === 'walk') {
        setX((cur) => {
          const next = cur + dir * 6;
          if (next > 100 || next < 0) {
            setDir((d) => (d === 1 ? -1 : 1));
            return cur;
          }
          return next;
        });
      }
    }, FRAME_MS[phase]);
    return () => clearInterval(t);
  }, [phase, reduced, dir]);

  const frames = FRAMES[phase];
  const rows = frames[reduced ? 0 : tick % frames.length];
  const rects = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    rows.forEach((r, y) => [...r].forEach((c, xx) => c === '1' && out.push({ x: xx, y })));
    return out;
  }, [rows]);

  return (
    <div className={s.lane} style={{ height: size }} aria-hidden="true">
      <svg
        className={[s.sprite, dir === -1 && phase === 'walk' ? s.flip : ''].join(' ')}
        style={{ width: size, left: `calc((100% - ${size}px) * ${x / 100})` }}
        viewBox={`0 0 ${N} ${N}`}
        shapeRendering="crispEdges"
      >
        {rects.map((p) => (
          <rect key={`${p.x}-${p.y}`} x={p.x + 0.08} y={p.y + 0.08} width={0.84} height={0.84} rx={0.25} />
        ))}
      </svg>
    </div>
  );
}
