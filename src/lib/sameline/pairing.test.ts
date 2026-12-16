import { describe, expect, it } from 'vitest';
import {
  makeCode, normalizePeers, orderPool, pairFor, pairOff, shouldAccept, UP_MS, type Peer,
} from './pairing';

const p = (vid: string, since: number, up = true): Peer => ({ vid, since, upForGame: up });

describe('pairing', () => {
  it('orders by since then vid and pairs in order', () => {
    const peers = [p('d', 4), p('b', 2), p('a', 2), p('c', 3), p('e', 9)];
    const pool = orderPool(peers);
    expect(pool.map((x) => x.vid)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(pairOff(pool).map(([x, y]) => [x.vid, y.vid])).toEqual([['a', 'b'], ['c', 'd']]);
  });

  it('ignores peers who are not up for a game and excluded ones', () => {
    const peers = [p('a', 1), p('b', 2, false), p('c', 3)];
    expect(pairFor('a', peers)?.partner.vid).toBe('c');
    expect(pairFor('a', peers, new Set(['c']))).toBeNull();
  });

  it('both sides agree on host and partner', () => {
    const peers = [p('x', 5), p('y', 2)];
    expect(pairFor('y', peers)).toMatchObject({ host: true, partner: { vid: 'x' } });
    expect(pairFor('x', peers)).toMatchObject({ host: false, partner: { vid: 'y' } });
  });

  it('odd one out gets no pair', () => {
    expect(pairFor('e', [p('a', 1), p('b', 2), p('e', 3)])).toBeNull();
  });

  it('guest accepts only a message naming it and the expected partner', () => {
    const peers = [p('h', 1), p('g', 2), p('z', 3)];
    expect(shouldAccept({ type: 'pair', a: 'h', b: 'g', code: 'ABCDE' }, 'g', peers)).toBe(true);
    expect(shouldAccept({ type: 'pair', a: 'z', b: 'g', code: 'ABCDE' }, 'g', peers)).toBe(false);
    expect(shouldAccept({ type: 'pair', a: 'h', b: 'q', code: 'ABCDE' }, 'g', peers)).toBe(false);
    // host never accepts
    expect(shouldAccept({ type: 'pair', a: 'g', b: 'h', code: 'ABCDE' }, 'h', peers)).toBe(false);
  });

  it('normalizes: dedupes, drops junk, expires stale flags', () => {
    const now = 10_000_000;
    const out = normalizePeers(
      [null, { vid: '' }, { vid: 'a', since: now - 10, upForGame: true }, { vid: 'a', since: now - 5, upForGame: true },
        { vid: 'old', since: now - UP_MS - 1, upForGame: true }],
      now,
    );
    expect(out.find((x) => x.vid === 'a')?.since).toBe(now - 10);
    expect(out.find((x) => x.vid === 'old')?.upForGame).toBe(false);
    expect(out).toHaveLength(2);
  });

  it('makes 5 character codes', () => {
    expect(makeCode()).toMatch(/^[A-Z2-9]{5}$/);
  });
});
