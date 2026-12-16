import { describe, expect, it } from 'vitest';
import { PACKS, init, reduce, shown, summary, isOver, type SeriesState } from './reducer';

const correctOf = (s: SeriesState) => shown(s).correct;
const wrongOf = (s: SeriesState) => (correctOf(s) + 1) % 4;

const start = (seed: number, lengthMin: 2 | 5 = 2, pack: 'tv' | 'marvel' = 'tv') =>
  reduce(init({ seed, lengthMin }), { type: 'pack', pack }, 'a');

describe('series trivia content', () => {
  it('meets per-pack minimums and is well formed', () => {
    expect(PACKS.tv.length).toBeGreaterThanOrEqual(150);
    expect(PACKS.marvel.length).toBeGreaterThanOrEqual(60);
    for (const pack of Object.values(PACKS)) {
      for (const q of pack) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(Number.isInteger(q.answer)).toBe(true);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(4);
      }
    }
  });
});

describe('series showdown reducer', () => {
  it('is deterministic per seed and sized by length', () => {
    expect(start(5)).toEqual(start(5));
    expect(start(5, 2).slots).toHaveLength(6);
    expect(start(5, 5, 'marvel').slots).toHaveLength(12);
    const ids = start(9, 5).slots.map((x) => x.i);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives 2 + 1 bonus to the faster correct player', () => {
    let s = start(1);
    s = reduce(s, { type: 'answer', qi: 0, choice: correctOf(s), ms: 3000 }, 'a');
    expect(s.phase).toBe('asking');
    s = reduce(s, { type: 'answer', qi: 0, choice: correctOf(s), ms: 2000 }, 'b');
    expect(s.phase).toBe('reveal');
    expect(s.scores).toEqual({ a: 2, b: 3 });
    expect(s.bonus).toBe('b');
  });

  it('no bonus without timings or when only one is right', () => {
    let s = start(1);
    s = reduce(s, { type: 'answer', qi: 0, choice: correctOf(s) }, 'a');
    s = reduce(s, { type: 'answer', qi: 0, choice: correctOf(s) }, 'b');
    expect(s.scores).toEqual({ a: 2, b: 2 });
    let t = start(1);
    t = reduce(t, { type: 'answer', qi: 0, choice: correctOf(t), ms: 100 }, 'a');
    t = reduce(t, { type: 'answer', qi: 0, choice: wrongOf(t), ms: 50 }, 'b');
    expect(t.scores).toEqual({ a: 2, b: 0 });
    expect(t.bonus).toBeNull();
  });

  it('timeout reveals with missing answers, once', () => {
    let s = start(2);
    s = reduce(s, { type: 'answer', qi: 0, choice: correctOf(s), ms: 500 }, 'a');
    s = reduce(s, { type: 'timeout', qi: 0 }, 'a');
    expect(s.phase).toBe('reveal');
    expect(s.scores).toEqual({ a: 2, b: 0 });
    expect(reduce(s, { type: 'timeout', qi: 0 }, 'b')).toBe(s);
  });

  it('starts in pack phase, ignores questions until a pack is picked, and pack picks once', () => {
    const s0 = init({ seed: 1, lengthMin: 2 });
    expect(s0.phase).toBe('pack');
    expect(reduce(s0, { type: 'answer', qi: 0, choice: 0 }, 'a')).toBe(s0);
    expect(reduce(s0, { type: 'pack', pack: 'nope' as never }, 'a')).toBe(s0);
    const s1 = reduce(s0, { type: 'pack', pack: 'marvel' }, 'b');
    expect(s1.phase).toBe('asking');
    expect(s1.pack).toBe('marvel');
    expect(reduce(s1, { type: 'pack', pack: 'tv' }, 'a')).toBe(s1);
  });

  it('ignores invalid actions', () => {
    const s = start(3);
    expect(reduce(s, { type: 'next', qi: 0 }, 'a')).toBe(s);
    expect(reduce(s, { type: 'answer', qi: 1, choice: 0 }, 'a')).toBe(s);
    expect(reduce(s, { type: 'answer', qi: 0, choice: 7 }, 'a')).toBe(s);
    const once = reduce(s, { type: 'answer', qi: 0, choice: 0 }, 'a');
    expect(reduce(once, { type: 'answer', qi: 0, choice: 1 }, 'a')).toBe(once);
  });

  it('plays through to done and summarises', () => {
    let s = start(4);
    for (let i = 0; i < 6; i++) {
      s = reduce(s, { type: 'answer', qi: i, choice: correctOf(s) }, 'a');
      s = reduce(s, { type: 'answer', qi: i, choice: wrongOf(s) }, 'b');
      s = reduce(s, { type: 'next', qi: i }, 'a');
      s = reduce(s, { type: 'next', qi: i }, 'b');
    }
    expect(s.phase).toBe('done');
    expect(isOver(s)).toBe(true);
    expect(s.scores).toEqual({ a: 12, b: 0 });
    expect(summary(s)).toBe('Player 1 wins, 12 to 0');
  });
});
