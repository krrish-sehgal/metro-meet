import { describe, expect, it } from 'vitest';
import { currentCard, initIce, reduceIce } from './reducer';

const start = (seed = 7) => reduceIce(initIce({ seed }), { type: 'deck', deck: 'metro' }, 'a');

describe('icebreaker reducer', () => {
  it('starts with no deck and ignores card actions until one is chosen', () => {
    const s = initIce({ seed: 1 });
    expect(s.deck).toBeNull();
    expect(reduceIce(s, { type: 'reveal' }, 'a')).toBe(s);
    expect(currentCard(s)).toBeNull();
  });

  it('choosing a deck is deterministic per seed', () => {
    expect(start(7).order).toEqual(start(7).order);
    expect(start(7).order).not.toEqual(start(8).order);
    expect(currentCard(start())).toEqual(expect.any(String));
  });

  it('reveal then next passes the turn', () => {
    let s = start();
    expect(s.asker).toBe('a');
    expect(reduceIce(s, { type: 'next' }, 'a')).toBe(s);
    s = reduceIce(s, { type: 'reveal' }, 'a');
    expect(s.revealed).toBe(true);
    expect(s.asked).toBe(1);
    expect(reduceIce(s, { type: 'reveal' }, 'b')).toBe(s);
    s = reduceIce(s, { type: 'next' }, 'b');
    expect(s.asker).toBe('b');
    expect(s.revealed).toBe(false);
    expect(s.pos).toBe(1);
  });

  it('skip keeps the asker and does not count the card', () => {
    let s = reduceIce(start(), { type: 'reveal' }, 'a');
    const first = currentCard(s);
    s = reduceIce(s, { type: 'skip' }, 'b');
    expect(s.asker).toBe('a');
    expect(s.asked).toBe(0);
    expect(s.skipped).toBe(1);
    expect(s.revealed).toBe(false);
    expect(currentCard(s)).not.toBe(first);
  });

  it('can go back to deck choice only while the card is face down', () => {
    const s = start();
    expect(reduceIce(s, { type: 'change_deck' }, 'a').deck).toBeNull();
    const shown = reduceIce(s, { type: 'reveal' }, 'a');
    expect(reduceIce(shown, { type: 'change_deck' }, 'a')).toBe(shown);
  });

  it('has a Christmas deck', () => {
    const s = reduceIce(initIce({ seed: 3 }), { type: 'deck', deck: 'christmas' }, 'a');
    expect(s.order.length).toBe(30);
    expect(currentCard(s)).toEqual(expect.any(String));
  });

  it('wraps around the deck', () => {
    let s = start();
    const len = s.order.length;
    const first = currentCard(s);
    for (let i = 0; i < len; i++) {
      s = reduceIce(s, { type: 'reveal' }, 'a');
      s = reduceIce(s, { type: 'next' }, 'a');
    }
    expect(currentCard(s)).toBe(first);
  });
});
