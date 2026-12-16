import { describe, it, expect } from 'vitest';
import { init, reduce, summary, isOver } from './reducer';

const s0 = () => init({ seed: 42 });

describe('truth or dare', () => {
  it('is deterministic for a seed', () => {
    expect(init({ seed: 7 })).toEqual(init({ seed: 7 }));
  });
  it('ignores actions from the wrong seat', () => {
    const s = s0();
    expect(reduce(s, { type: 'choose', kind: 'truth' }, 'b')).toBe(s);
  });
  it('draws a card, then done passes the turn and counts', () => {
    let s = reduce(s0(), { type: 'choose', kind: 'truth' }, 'a');
    expect(s.phase).toBe('card');
    expect(s.card).toBeTruthy();
    s = reduce(s, { type: 'done' }, 'a');
    expect(s.turn).toBe('b');
    expect(s.truthsDone).toBe(1);
    expect(summary(s)).toBe('1 truth and 0 dares done');
  });
  it('ignores done before a card, and choose during a card', () => {
    const s = s0();
    expect(reduce(s, { type: 'done' }, 'a')).toBe(s);
    const c = reduce(s, { type: 'choose', kind: 'dare' }, 'a');
    expect(reduce(c, { type: 'choose', kind: 'truth' }, 'a')).toBe(c);
  });
  it('limits skips to 2 per player', () => {
    let s = s0();
    const skipTurn = (seat: 'a' | 'b') => {
      s = reduce(s, { type: 'choose', kind: 'dare' }, seat);
      s = reduce(s, { type: 'skip' }, seat);
    };
    skipTurn('a');
    skipTurn('b');
    skipTurn('a');
    expect(s.skips.a).toBe(2);
    skipTurn('b');
    // a's third skip is refused
    s = reduce(s, { type: 'choose', kind: 'dare' }, 'a');
    const before = s;
    expect(reduce(s, { type: 'skip' }, 'a')).toBe(before);
    expect(s.skips.a).toBe(2);
  });
  it('never repeats a card', () => {
    let s = s0();
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const seat = s.turn;
      s = reduce(s, { type: 'choose', kind: 'truth' }, seat);
      expect(seen.has(s.card!)).toBe(false);
      seen.add(s.card!);
      s = reduce(s, { type: 'done' }, seat);
    }
    expect(isOver(s)).toBe(false);
  });
});
