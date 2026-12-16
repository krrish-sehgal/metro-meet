import type { Seat } from '../types';

export type Move = 'rock' | 'paper' | 'scissors' | 'lizard' | 'spock';
export const MOVES: Move[] = ['rock', 'paper', 'scissors', 'lizard', 'spock'];
export const MOVE_LABEL: Record<Move, string> = {
  rock: 'Rock',
  paper: 'Paper',
  scissors: 'Scissors',
  lizard: 'Lizard',
  spock: 'Spock',
};
export const TARGET = 3;

/** winner -> loser -> sentence */
export const RULES: Record<Move, Partial<Record<Move, string>>> = {
  rock: { scissors: 'Rock crushes scissors', lizard: 'Rock crushes lizard' },
  paper: { rock: 'Paper covers rock', spock: 'Paper disproves Spock' },
  scissors: { paper: 'Scissors cut paper', lizard: 'Scissors decapitate lizard' },
  lizard: { spock: 'Lizard poisons Spock', paper: 'Lizard eats paper' },
  spock: { scissors: 'Spock smashes scissors', rock: 'Spock vaporizes rock' },
};

export interface RpslsState {
  seed: number;
  round: number;
  scores: Record<Seat, number>;
  picks: Partial<Record<Seat, Move>>;
  phase: 'picking' | 'reveal';
  last: { a: Move; b: Move; winner: Seat | 'draw'; sentence: string } | null;
  winner: Seat | null;
  /** True after the deciding reveal has been acknowledged. */
  finished: boolean;
}

export type RpslsAction = { type: 'pick'; move: Move } | { type: 'next' };

export function init({ seed }: { seed: number }): RpslsState {
  return { seed, round: 1, scores: { a: 0, b: 0 }, picks: {}, phase: 'picking', last: null, winner: null, finished: false };
}

export function judge(a: Move, b: Move): { winner: Seat | 'draw'; sentence: string } {
  if (a === b) return { winner: 'draw', sentence: 'Same pick, replay' };
  const s = RULES[a][b];
  if (s) return { winner: 'a', sentence: s };
  return { winner: 'b', sentence: RULES[b][a] as string };
}

export function reduce(state: RpslsState, action: RpslsAction, seat: Seat): RpslsState {
  if (state.finished) return state;
  if (action.type === 'pick') {
    if (state.winner) return state;
    if (state.phase !== 'picking') return state;
    if (!MOVES.includes(action.move)) return state;
    if (state.picks[seat]) return state;
    const picks = { ...state.picks, [seat]: action.move };
    if (!picks.a || !picks.b) return { ...state, picks };
    const res = judge(picks.a, picks.b);
    const scores = { ...state.scores };
    if (res.winner !== 'draw') scores[res.winner] += 1;
    const winner = scores.a >= TARGET ? 'a' : scores.b >= TARGET ? 'b' : null;
    return {
      ...state,
      picks,
      scores,
      phase: 'reveal',
      last: { a: picks.a, b: picks.b, winner: res.winner, sentence: res.sentence },
      winner,
    };
  }
  if (action.type === 'next') {
    if (state.phase !== 'reveal') return state;
    if (state.winner) return { ...state, finished: true };
    return { ...state, phase: 'picking', picks: {}, round: state.round + 1 };
  }
  return state;
}

export function isOver(state: RpslsState): boolean {
  return state.finished;
}

export function summary(state: RpslsState): string {
  const { a, b } = state.scores;
  if (state.winner) return `${state.winner === 'a' ? 'Player 1' : 'Player 2'} won ${Math.max(a, b)} to ${Math.min(a, b)}`;
  if (a === b) return `Level at ${a} each`;
  return `${a > b ? 'Player 1' : 'Player 2'} led ${Math.max(a, b)} to ${Math.min(a, b)}`;
}
