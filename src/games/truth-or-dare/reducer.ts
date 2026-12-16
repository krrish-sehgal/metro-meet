import { mulberry32, shuffle } from '@/lib/prng';
import { other, type Seat } from '../types';
import truths from '@/content/truths.json';
import dares from '@/content/dares.json';

export type Kind = 'truth' | 'dare';
export const MAX_SKIPS = 2;

export interface TodState {
  turn: Seat;
  phase: 'choose' | 'card';
  kind: Kind | null;
  card: string | null;
  truthDeck: number[];
  dareDeck: number[];
  skips: Record<Seat, number>;
  truthsDone: number;
  daresDone: number;
}

export type TodAction = { type: 'choose'; kind: Kind } | { type: 'done' } | { type: 'skip' };

export function init({ seed }: { seed: number }): TodState {
  const rng = mulberry32(seed);
  const idx = (n: number) => Array.from({ length: n }, (_, i) => i);
  return {
    turn: 'a',
    phase: 'choose',
    kind: null,
    card: null,
    truthDeck: shuffle(idx(truths.length), rng),
    dareDeck: shuffle(idx(dares.length), rng),
    skips: { a: 0, b: 0 },
    truthsDone: 0,
    daresDone: 0,
  };
}

export function reduce(state: TodState, action: TodAction, seat: Seat): TodState {
  if (seat !== state.turn) return state;
  switch (action.type) {
    case 'choose': {
      if (state.phase !== 'choose') return state;
      if (action.kind === 'truth') {
        if (state.truthDeck.length === 0) return state;
        const [i, ...rest] = state.truthDeck;
        return { ...state, phase: 'card', kind: 'truth', card: truths[i], truthDeck: rest };
      }
      if (action.kind === 'dare') {
        if (state.dareDeck.length === 0) return state;
        const [i, ...rest] = state.dareDeck;
        return { ...state, phase: 'card', kind: 'dare', card: dares[i], dareDeck: rest };
      }
      return state;
    }
    case 'done': {
      if (state.phase !== 'card' || !state.kind) return state;
      return {
        ...state,
        turn: other(state.turn),
        phase: 'choose',
        kind: null,
        card: null,
        truthsDone: state.truthsDone + (state.kind === 'truth' ? 1 : 0),
        daresDone: state.daresDone + (state.kind === 'dare' ? 1 : 0),
      };
    }
    case 'skip': {
      if (state.phase !== 'card') return state;
      if (state.skips[seat] >= MAX_SKIPS) return state;
      return {
        ...state,
        turn: other(state.turn),
        phase: 'choose',
        kind: null,
        card: null,
        skips: { ...state.skips, [seat]: state.skips[seat] + 1 },
      };
    }
    default:
      return state;
  }
}

export function isOver(state: TodState): boolean {
  return state.truthDeck.length === 0 && state.dareDeck.length === 0 && state.phase === 'choose';
}

export function summary(state: TodState): string {
  const t = state.truthsDone;
  const d = state.daresDone;
  return `${t} ${t === 1 ? 'truth' : 'truths'} and ${d} ${d === 1 ? 'dare' : 'dares'} done`;
}
