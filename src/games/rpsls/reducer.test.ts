import { describe, it, expect } from 'vitest';
import { init, reduce, judge, MOVES, RULES, isOver, summary, type Move } from './reducer';

describe('rpsls rules', () => {
  it('has exactly 10 winning rules and every pair has one winner', () => {
    let count = 0;
    for (const w of MOVES) count += Object.keys(RULES[w]).length;
    expect(count).toBe(10);
    for (const x of MOVES)
      for (const y of MOVES) {
        if (x === y) continue;
        expect(Boolean(RULES[x][y])).not.toBe(Boolean(RULES[y][x]));
      }
  });
  it('gives the expected sentences', () => {
    expect(judge('paper', 'spock')).toEqual({ winner: 'a', sentence: 'Paper disproves Spock' });
    expect(judge('spock', 'paper')).toEqual({ winner: 'b', sentence: 'Paper disproves Spock' });
    expect(judge('rock', 'scissors').sentence).toBe('Rock crushes scissors');
    expect(judge('lizard', 'lizard').winner).toBe('draw');
  });
});

const play = (s: ReturnType<typeof init>, a: Move, b: Move) => {
  s = reduce(s, { type: 'pick', move: a }, 'a');
  return reduce(s, { type: 'pick', move: b }, 'b');
};

describe('rpsls reducer', () => {
  it('holds picks until both are in, and ignores re-picks', () => {
    let s = reduce(init({ seed: 1 }), { type: 'pick', move: 'rock' }, 'a');
    expect(s.phase).toBe('picking');
    expect(reduce(s, { type: 'pick', move: 'paper' }, 'a')).toBe(s);
    s = reduce(s, { type: 'pick', move: 'scissors' }, 'b');
    expect(s.phase).toBe('reveal');
    expect(s.scores).toEqual({ a: 1, b: 0 });
  });
  it('replays on a draw without scoring', () => {
    let s = play(init({ seed: 1 }), 'rock', 'rock');
    expect(s.scores).toEqual({ a: 0, b: 0 });
    s = reduce(s, { type: 'next' }, 'a');
    expect(s.phase).toBe('picking');
    expect(s.picks).toEqual({});
  });
  it('ignores invalid moves and early next', () => {
    const s = init({ seed: 1 });
    expect(reduce(s, { type: 'pick', move: 'fire' as Move }, 'a')).toBe(s);
    expect(reduce(s, { type: 'next' }, 'a')).toBe(s);
  });
  it('first to 3 wins, then finishes after the final reveal', () => {
    let s = init({ seed: 1 });
    for (let i = 0; i < 3; i++) {
      s = play(s, 'rock', 'scissors');
      expect(isOver(s)).toBe(false);
      s = reduce(s, { type: 'next' }, 'a');
    }
    expect(s.winner).toBe('a');
    expect(isOver(s)).toBe(true);
    expect(summary(s)).toBe('Player 1 won 3 to 0');
    expect(reduce(s, { type: 'pick', move: 'rock' }, 'b')).toBe(s);
  });
});
