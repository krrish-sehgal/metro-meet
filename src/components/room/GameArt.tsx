'use client';

import { useEffect, useState } from 'react';
import s from './GameArt.module.css';

const N = 16;
type Px = [number, number];
type Art = { frames: [string[], string[]] };

/** Rows of '#' (lit) and '.' (unlit), 16x16. */
function parse(rows: string[]): Set<string> {
  const out = new Set<string>();
  rows.forEach((row, y) => [...row].forEach((c, x) => c === '#' && out.add(`${x},${y}`)));
  return out;
}
const toRows = (set: Set<string>): string[] =>
  Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => (set.has(`${x},${y}`) ? '#' : '.')).join(''));

function tweak(rows: string[], add: Px[] = [], remove: Px[] = []): string[] {
  const set = parse(rows);
  remove.forEach(([x, y]) => set.delete(`${x},${y}`));
  add.forEach(([x, y]) => set.add(`${x},${y}`));
  return toRows(set);
}
const mirror = (pts: Px[]): Px[] => pts.map(([x, y]) => [15 - x, y]);
function fromPts(pts: Px[]): string[] {
  return toRows(new Set(pts.map(([x, y]) => `${x},${y}`)));
}

// icebreaker: two speech bubbles, the "typing" dots swap sides
const BUBBLES = [
  '................',
  '.##########.....',
  '.#........#.....',
  '.#........#.....',
  '.#........#.....',
  '.##########.....',
  '..##............',
  '..#.............',
  '.....##########.',
  '.....#........#.',
  '.....#........#.',
  '.....#........#.',
  '.....##########.',
  '..........##....',
  '...........#....',
  '................',
];
const ICE: Art = {
  frames: [
    tweak(BUBBLES, [[4, 3], [6, 3], [8, 3]]),
    tweak(BUBBLES, [[8, 10], [10, 10], [12, 10]]),
  ],
};

// would you rather: a stem that forks into two arrows
const leftHalf: Px[] = [
  [1, 2], [2, 2], [3, 2], [1, 3], [1, 4],
  [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8],
  [7, 9], [7, 10], [7, 11], [7, 12], [7, 13], [7, 14],
];
const leftHead: Px[] = [[1, 2], [2, 2], [3, 2], [1, 3], [1, 4]];
const rightHead = mirror(leftHead);
const forkAll: Px[] = [...leftHalf, ...mirror(leftHalf)];
const key = (p: Px) => `${p[0]},${p[1]}`;
const without = (pts: Px[], drop: Px[]): Px[] => {
  const d = new Set(drop.map(key));
  return pts.filter((p) => !d.has(key(p)));
};
const WYR: Art = {
  frames: [
    fromPts(without(forkAll, rightHead.filter(([x, y]) => !(x === 14 && y === 2)))),
    fromPts(without(forkAll, leftHead.filter(([x, y]) => !(x === 1 && y === 2)))),
  ],
};

// rock paper scissors lizard spock: the five-point star of moves
const STAR = [
  '................',
  '.......##.......',
  '.......##.......',
  '......####......',
  '......####......',
  '..############..',
  '...##########...',
  '....########....',
  '.....######.....',
  '.....######.....',
  '....###..###....',
  '....##....##....',
  '...###....###...',
  '...##......##...',
  '................',
  '................',
];
const RPSLS: Art = {
  frames: [STAR, tweak(STAR, [[0, 7], [15, 7], [7, 0], [8, 0]], [[7, 1], [8, 1]])],
};

// truth or dare: a question mark beside an exclamation mark
const TOD_A = [
  '................',
  '................',
  '..#####..###....',
  '.##...##.###....',
  '.##...##.###....',
  '......##.###....',
  '.....##..###....',
  '....##...###....',
  '....##...###....',
  '....##...###....',
  '.........###....',
  '....##...........',
  '....##...###....',
  '.........###....',
  '................',
  '................',
].map((r) => r.slice(0, 16).padEnd(16, '.'));
// shift the marks right so the pair is centred
const shiftRight = (rows: string[], n: number) => rows.map((r) => ('.'.repeat(n) + r).slice(0, 16));
const TOD_BASE = shiftRight(TOD_A, 2);
const TOD: Art = {
  frames: [
    TOD_BASE,
    // exclamation bar hops up one row
    tweak(TOD_BASE, [[11, 1], [12, 1], [13, 1]], [[11, 10], [12, 10], [13, 10]]),
  ],
};

// series showdown: a retro TV with antenna
const TV = [
  '................',
  '...#........#...',
  '....#......#....',
  '.....#....#.....',
  '......#..#......',
  '.##############.',
  '.#............#.',
  '.#.########...#.',
  '.#.#......#.#.#.',
  '.#.#......#...#.',
  '.#.#......#.#.#.',
  '.#.########...#.',
  '.#............#.',
  '.##############.',
  '..##........##..',
  '................',
].map((r) => r.padEnd(16, '.').slice(0, 16));
const SERIES: Art = {
  frames: [tweak(TV, [[5, 9], [6, 8]]), tweak(TV, [[7, 9], [8, 10]])],
};

// two truths, one lie: tick, tick, cross
const TICK: Px[] = [[4, 0], [3, 1], [0, 2], [2, 2], [1, 3]];
const CROSS: Px[] = [[0, 0], [4, 0], [1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [0, 4], [4, 4]];
const at = (pts: Px[], dx: number, dy: number): Px[] => pts.map(([x, y]) => [x + dx, y + dy]);
const line = (y: number, x0: number, x1: number): Px[] => {
  const out: Px[] = [];
  for (let x = x0; x <= x1; x++) out.push([x, y], [x, y + 1]);
  return out;
};
const TICKS_ONLY: Px[] = [...at(TICK, 2, 1), ...line(2, 8, 14), ...at(TICK, 2, 6), ...line(7, 8, 13)];
const CROSS_PART: Px[] = [...at(CROSS, 2, 10), ...line(11, 8, 12)];
const TWO: Art = {
  frames: [fromPts([...TICKS_ONLY, ...CROSS_PART]), fromPts([...TICKS_ONLY, ...at(CROSS, 2, 10)])],
};

// fallback: a die
const DIE_BASE = (() => {
  const pts: Px[] = [];
  for (let i = 2; i <= 13; i++) pts.push([i, 2], [i, 13], [2, i], [13, i]);
  return fromPts(pts);
})();
const DICE: Art = {
  frames: [
    tweak(DIE_BASE, [[5, 5], [10, 5], [7, 7], [8, 8], [5, 10], [10, 10]]),
    tweak(DIE_BASE, [[5, 5], [5, 7], [5, 10], [10, 5], [10, 7], [10, 10]]),
  ],
};

const ART: Record<string, Art> = {
  icebreaker: ICE,
  'would-you-rather': WYR,
  rpsls: RPSLS,
  'truth-or-dare': TOD,
  'series-showdown': SERIES,
  'two-truths': TWO,
};

export function GameArt({ gameId, size, animate = false }: { gameId: string; size?: number; animate?: boolean }) {
  const art = ART[gameId] ?? DICE;
  const [f, setF] = useState(0);

  useEffect(() => {
    if (!animate) {
      setF(0);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setF((n) => 1 - n), 600);
    return () => clearInterval(id);
  }, [animate]);

  const rows = art.frames[f];
  const cells: React.ReactNode[] = [];
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      cells.push(
        c === '#' ? (
          <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.42} className={s.on} />
        ) : (
          <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.2} className={s.off} />
        ),
      );
    }),
  );

  return (
    <div className={s.glass} style={size ? { width: size, height: size } : undefined} aria-hidden="true">
      <svg viewBox={`0 0 ${N} ${N}`} className={s.svg} preserveAspectRatio="xMidYMid meet">
        {cells}
      </svg>
    </div>
  );
}
