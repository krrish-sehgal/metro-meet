import { mulberry32, shuffle } from '@/lib/prng';
import { other, seatName, type Seat } from '../types';

export const MAX_LEN = 80;
export const ROUNDS = 4; // 2 each

export interface TwoTruthsState {
  seed: number;
  round: number;
  phase: 'writing' | 'guessing' | 'reveal' | 'done';
  /** Statements in written order. Lives only in game state. */
  statements: string[];
  /** Index (written order) of the lie. */
  lie: number;
  /** order[k] = written index shown at position k to the guesser. */
  order: number[];
  /** Position (shown order) the guesser picked. */
  guess: number | null;
  scores: Record<Seat, number>;
  /** Per round: whether the guesser got it right. */
  results: boolean[];
}

export type TwoTruthsAction =
  | { type: 'submit'; statements: string[]; lie: number }
  | { type: 'guess'; pick: number }
  | { type: 'next' };

export const writerOf = (round: number): Seat => (round % 2 === 0 ? 'a' : 'b');
export const guesserOf = (round: number): Seat => other(writerOf(round));

export function init({ seed }: { seed: number }): TwoTruthsState {
  return {
    seed,
    round: 0,
    phase: 'writing',
    statements: [],
    lie: -1,
    order: [],
    guess: null,
    scores: { a: 0, b: 0 },
    results: [],
  };
}

export function reduce(s: TwoTruthsState, action: TwoTruthsAction, seat: Seat): TwoTruthsState {
  switch (action.type) {
    case 'submit': {
      if (s.phase !== 'writing' || seat !== writerOf(s.round)) return s;
      const { statements, lie } = action;
      if (!Array.isArray(statements) || statements.length !== 3) return s;
      if (!Number.isInteger(lie) || lie < 0 || lie > 2) return s;
      const clean = statements.map((t) => (typeof t === 'string' ? t.trim() : ''));
      if (clean.some((t) => t.length === 0 || t.length > MAX_LEN)) return s;
      const order = shuffle([0, 1, 2], mulberry32(s.seed + (s.round + 1) * 7919));
      return { ...s, phase: 'guessing', statements: clean, lie, order, guess: null };
    }
    case 'guess': {
      if (s.phase !== 'guessing' || seat !== guesserOf(s.round)) return s;
      if (!Number.isInteger(action.pick) || action.pick < 0 || action.pick > 2) return s;
      const right = s.order[action.pick] === s.lie;
      const scores = { ...s.scores };
      if (right) scores[seat] += 1;
      return { ...s, phase: 'reveal', guess: action.pick, scores, results: [...s.results, right] };
    }
    case 'next': {
      if (s.phase !== 'reveal') return s;
      if (s.round + 1 >= ROUNDS) return { ...s, phase: 'done' };
      return { ...s, round: s.round + 1, phase: 'writing', statements: [], lie: -1, order: [], guess: null };
    }
    default:
      return s;
  }
}

export const isOver = (s: TwoTruthsState): boolean => s.phase === 'done';

export function summary(s: TwoTruthsState): string {
  const { a, b } = s.scores;
  if (a === b) return `Both spotted ${a} of 2 lies`;
  const w: Seat = a > b ? 'a' : 'b';
  return `${seatName(w)} spotted ${s.scores[w]} of 2 lies, ${seatName(other(w))} ${s.scores[other(w)]}`;
}
