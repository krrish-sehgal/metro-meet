import { describe, it, expect } from 'vitest';
import { init as rawInit, reduce, summary, isOver, type Pack } from './reducer';
import packs from '@/content/would-you-rather.json';

const questions = packs.mixed;
const init = ({ seed, pack = 'mixed' }: { seed: number; pack?: Pack }) =>
  reduce(rawInit({ seed }), { type: 'pack', pack }, 'a');

describe('would you rather', () => {
  it('starts on the pack step and ignores answers until a pack is chosen', () => {
    const s = rawInit({ seed: 1 });
    expect(s.phase).toBe('pack');
    expect(reduce(s, { type: 'answer', choice: 'a' }, 'a')).toBe(s);
    expect(reduce(s, { type: 'pack', pack: 'bogus' as Pack }, 'a')).toBe(s);
  });
  it('has 30 questions in each themed pack, and either seat can pick', () => {
    expect(packs.christmas.length).toBe(30);
    expect(packs.avengers.length).toBe(30);
    const s = reduce(rawInit({ seed: 1 }), { type: 'pack', pack: 'christmas' }, 'b');
    expect(s.pack).toBe('christmas');
    expect(s.order.length).toBe(30);
    expect(s.phase).toBe('answering');
    expect(reduce(s, { type: 'pack', pack: 'avengers' }, 'a')).toBe(s);
  });
  it('is deterministic and covers all questions', () => {
    expect(init({ seed: 3 })).toEqual(init({ seed: 3 }));
    expect(new Set(init({ seed: 3 }).order).size).toBe(questions.length);
  });
  it('reveals only after both answer and ignores re-answers', () => {
    let s = reduce(init({ seed: 1 }), { type: 'answer', choice: 'a' }, 'a');
    expect(s.phase).toBe('answering');
    expect(reduce(s, { type: 'answer', choice: 'b' }, 'a')).toBe(s);
    s = reduce(s, { type: 'answer', choice: 'a' }, 'b');
    expect(s.phase).toBe('reveal');
    expect(s.matches).toBe(1);
    expect(s.asked).toBe(1);
  });
  it('counts mismatches as asked but not matched', () => {
    let s = init({ seed: 1 });
    s = reduce(s, { type: 'answer', choice: 'a' }, 'a');
    s = reduce(s, { type: 'answer', choice: 'b' }, 'b');
    s = reduce(s, { type: 'next' }, 'a');
    expect(s.idx).toBe(1);
    expect(s.phase).toBe('answering');
    expect(s.answers).toEqual({});
    expect(summary(s)).toBe('You matched on 0 of 1');
  });
  it('ignores next before reveal and invalid choices', () => {
    const s = init({ seed: 1 });
    expect(reduce(s, { type: 'next' }, 'a')).toBe(s);
    expect(reduce(s, { type: 'answer', choice: 'c' as 'a' }, 'a')).toBe(s);
  });
  it('finishes when questions run out', () => {
    let s = init({ seed: 1 });
    for (let i = 0; i < questions.length; i++) {
      s = reduce(s, { type: 'answer', choice: 'a' }, 'a');
      s = reduce(s, { type: 'answer', choice: 'a' }, 'b');
      s = reduce(s, { type: 'next' }, 'a');
    }
    expect(isOver(s)).toBe(true);
    expect(summary(s)).toBe(`You matched on ${questions.length} of ${questions.length}`);
  });
});
