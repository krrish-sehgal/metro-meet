import { mulberry32, shuffle } from '@/lib/prng';
import type { Seat } from '../types';
import packs from '@/content/would-you-rather.json';

export type Pack = 'mixed' | 'christmas' | 'avengers';
export const PACKS: { id: Pack; label: string; hint: string }[] = [
  { id: 'mixed', label: 'Mixed', hint: 'College, food, travel' },
  { id: 'christmas', label: 'Christmas', hint: 'Winter break and Secret Santa' },
  { id: 'avengers', label: 'Avengers', hint: 'Heroes and powers' },
];
const bank = packs as Record<Pack, { a: string; b: string }[]>;

export type Choice = 'a' | 'b';

export interface WyrState {
  seed: number;
  pack: Pack | null;
  order: number[];
  idx: number;
  answers: Partial<Record<Seat, Choice>>;
  phase: 'pack' | 'answering' | 'reveal';
  /** Questions both players have answered. */
  asked: number;
  matches: number;
  finished: boolean;
}

export type WyrAction = { type: 'pack'; pack: Pack } | { type: 'answer'; choice: Choice } | { type: 'next' };

export function init({ seed }: { seed: number }): WyrState {
  return { seed, pack: null, order: [], idx: 0, answers: {}, phase: 'pack', asked: 0, matches: 0, finished: false };
}

export function currentQuestion(state: WyrState): { a: string; b: string } {
  const list = bank[state.pack ?? 'mixed'];
  return list[state.order[Math.min(state.idx, state.order.length - 1)]] ?? list[0];
}

export function reduce(state: WyrState, action: WyrAction, seat: Seat): WyrState {
  if (state.finished) return state;
  if (action.type === 'pack') {
    if (state.phase !== 'pack' || !bank[action.pack] || !PACKS.some((p) => p.id === action.pack)) return state;
    const rng = mulberry32(state.seed);
    const order = shuffle(
      Array.from({ length: bank[action.pack].length }, (_, i) => i),
      rng,
    );
    return { ...state, pack: action.pack, order, idx: 0, answers: {}, phase: 'answering' };
  }
  if (action.type === 'answer') {
    if (state.phase !== 'answering') return state;
    if (action.choice !== 'a' && action.choice !== 'b') return state;
    if (state.answers[seat]) return state;
    const answers = { ...state.answers, [seat]: action.choice };
    if (!answers.a || !answers.b) return { ...state, answers };
    return {
      ...state,
      answers,
      phase: 'reveal',
      asked: state.asked + 1,
      matches: state.matches + (answers.a === answers.b ? 1 : 0),
    };
  }
  if (action.type === 'next') {
    if (state.phase !== 'reveal') return state;
    const idx = state.idx + 1;
    if (idx >= state.order.length) return { ...state, finished: true };
    return { ...state, idx, answers: {}, phase: 'answering' };
  }
  return state;
}

export function isOver(state: WyrState): boolean {
  return state.finished;
}

export function summary(state: WyrState): string {
  return `You matched on ${state.matches} of ${state.asked}`;
}
