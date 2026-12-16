import trivia from '@/content/series-trivia.json';
import { mulberry32, shuffle } from '@/lib/prng';
import { other, seatName, type Length, type Seat } from '../types';

export interface Trivia {
  show: string;
  q: string;
  options: string[];
  answer: number;
}

export type Pack = 'tv' | 'marvel';
export const PACKS: Record<Pack, Trivia[]> = trivia as Record<Pack, Trivia[]>;
export const PACK_LABELS: Record<Pack, string> = { tv: 'TV series', marvel: 'Marvel' };

export interface AnswerRecord {
  choice: number;
}

export interface Slot {
  /** Index into QUESTIONS. */
  i: number;
  /** perm[k] = original option index shown at position k. */
  perm: number[];
}

export interface SeriesState {
  seed: number;
  lengthMin: Length;
  pack: Pack | null;
  slots: Slot[];
  qi: number;
  phase: 'pack' | 'asking' | 'reveal' | 'done';
  scores: Record<Seat, number>;
  answers: Partial<Record<Seat, AnswerRecord>>;
}

export type SeriesAction =
  | { type: 'pack'; pack: Pack }
  | { type: 'answer'; qi: number; choice: number }
  | { type: 'next'; qi: number };

export const questionCount = (lengthMin: Length): number => (lengthMin <= 2 ? 6 : 12);

export function init({ seed, lengthMin }: { seed: number; lengthMin: Length }): SeriesState {
  return { seed, lengthMin, pack: null, slots: [], qi: 0, phase: 'pack', scores: { a: 0, b: 0 }, answers: {} };
}

function buildSlots(seed: number, pack: Pack, lengthMin: Length): Slot[] {
  const rng = mulberry32(seed);
  const bank = PACKS[pack];
  const order = shuffle(bank.map((_, i) => i), rng).slice(0, questionCount(lengthMin));
  return order.map((i) => ({ i, perm: shuffle([0, 1, 2, 3], rng) }));
}

export const currentSlot = (s: SeriesState): Slot => s.slots[Math.min(s.qi, s.slots.length - 1)];

/** The question with options in the order shown to players, plus the shown index of the right option. */
export function shown(s: SeriesState): { q: Trivia; options: string[]; correct: number } {
  const slot = currentSlot(s);
  const q = PACKS[s.pack ?? 'tv'][slot.i];
  return {
    q,
    options: slot.perm.map((p) => q.options[p]),
    correct: slot.perm.indexOf(q.answer),
  };
}

function reveal(s: SeriesState): SeriesState {
  const { correct } = shown(s);
  const scores = { ...s.scores };
  (['a', 'b'] as Seat[]).forEach((p) => {
    if (s.answers[p]?.choice === correct) scores[p] += 1;
  });
  return { ...s, phase: 'reveal', scores };
}

export function reduce(s: SeriesState, action: SeriesAction, seat: Seat): SeriesState {
  if (action.type === 'pack') {
    if (s.phase !== 'pack' || !(action.pack in PACKS)) return s;
    return { ...s, pack: action.pack, phase: 'asking', slots: buildSlots(s.seed, action.pack, s.lengthMin) };
  }
  if (s.phase === 'done' || s.phase === 'pack' || action.qi !== s.qi) return s;
  switch (action.type) {
    case 'answer': {
      if (s.phase !== 'asking' || s.answers[seat]) return s;
      if (!Number.isInteger(action.choice) || action.choice < 0 || action.choice > 3) return s;
      const next = { ...s, answers: { ...s.answers, [seat]: { choice: action.choice } } };
      return next.answers.a && next.answers.b ? reveal(next) : next;
    }
    case 'next': {
      if (s.phase !== 'reveal') return s;
      if (s.qi + 1 >= s.slots.length) return { ...s, phase: 'done' };
      return { ...s, qi: s.qi + 1, phase: 'asking', answers: {} };
    }
    default:
      return s;
  }
}

export const isOver = (s: SeriesState): boolean => s.phase === 'done';

export function summary(s: SeriesState): string {
  const { a, b } = s.scores;
  if (a === b) return `A draw, ${a} points each`;
  const w: Seat = a > b ? 'a' : 'b';
  return `${seatName(w)} wins, ${s.scores[w]} to ${s.scores[other(w)]}`;
}
