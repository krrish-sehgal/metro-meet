import { describe, expect, it } from 'vitest';
import { init, reduce, isOver, summary, writerOf, type TwoTruthsState } from './reducer';

const T = ['I have been to Goa', 'I can juggle', 'I have a pet parrot'];

describe('two truths reducer', () => {
  it('only the writer can submit, with valid input', () => {
    const s = init({ seed: 1 });
    expect(reduce(s, { type: 'submit', statements: T, lie: 1 }, 'b')).toBe(s);
    expect(reduce(s, { type: 'submit', statements: [T[0], T[1], '  '], lie: 1 }, 'a')).toBe(s);
    expect(reduce(s, { type: 'submit', statements: [T[0], T[1], 'x'.repeat(81)], lie: 1 }, 'a')).toBe(s);
    expect(reduce(s, { type: 'submit', statements: T, lie: 3 }, 'a')).toBe(s);
    const ok = reduce(s, { type: 'submit', statements: T, lie: 1 }, 'a');
    expect(ok.phase).toBe('guessing');
    expect([...ok.order].sort()).toEqual([0, 1, 2]);
  });

  it('shuffle is deterministic', () => {
    const a = reduce(init({ seed: 7 }), { type: 'submit', statements: T, lie: 0 }, 'a');
    const b = reduce(init({ seed: 7 }), { type: 'submit', statements: T, lie: 0 }, 'a');
    expect(a.order).toEqual(b.order);
  });

  it('scores a correct guess and ignores the writer guessing', () => {
    let s = reduce(init({ seed: 2 }), { type: 'submit', statements: T, lie: 2 }, 'a');
    expect(reduce(s, { type: 'guess', pick: 0 }, 'a')).toBe(s);
    s = reduce(s, { type: 'guess', pick: s.order.indexOf(2) }, 'b');
    expect(s.phase).toBe('reveal');
    expect(s.scores).toEqual({ a: 0, b: 1 });
    expect(reduce(s, { type: 'guess', pick: 0 }, 'b')).toBe(s);
  });

  it('swaps roles and ends after four rounds', () => {
    let s: TwoTruthsState = init({ seed: 3 });
    for (let r = 0; r < 4; r++) {
      const w = writerOf(r);
      expect(w).toBe(r % 2 === 0 ? 'a' : 'b');
      s = reduce(s, { type: 'submit', statements: T, lie: 0 }, w);
      s = reduce(s, { type: 'guess', pick: r === 0 ? s.order.indexOf(0) : (s.order.indexOf(0) + 1) % 3 }, w === 'a' ? 'b' : 'a');
      s = reduce(s, { type: 'next' }, 'a');
    }
    expect(s.phase).toBe('done');
    expect(isOver(s)).toBe(true);
    expect(s.scores).toEqual({ a: 0, b: 1 });
    expect(summary(s)).toBe('Player 2 spotted 1 of 2 lies, Player 1 0');
  });

  it('ignores next before reveal', () => {
    const s = init({ seed: 4 });
    expect(reduce(s, { type: 'next' }, 'a')).toBe(s);
  });
});
