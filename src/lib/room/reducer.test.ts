import { describe, expect, it, vi } from 'vitest';
import type { GameDef } from '@/games/types';

const counter = vi.hoisted((): GameDef<{ n: number }, { type: 'inc' }> => ({
  id: 'counter',
  name: 'Counter',
  blurb: 'test',
  lengths: [2, 5],
  init: ({ seed }) => ({ n: seed }),
  reduce: (s, a) => (a.type === 'inc' ? { n: s.n + 1 } : s),
  View: () => null,
  isOver: (s) => s.n >= 10,
}));

vi.mock('@/games/registry', () => ({
  games: [counter],
  gameById: (id: string) => (id === 'counter' ? counter : undefined),
}));

import { initialRoom, roomReduce } from './reducer';

const picking = () => roomReduce(initialRoom(false), { type: 'ready' }, 'a');

describe('roomReduce', () => {
  it('lobby -> picking only for host', () => {
    const lobby = initialRoom(false);
    expect(roomReduce(lobby, { type: 'ready' }, 'b')).toBe(lobby);
    expect(picking().phase).toBe('picking');
    expect(initialRoom(true).phase).toBe('picking');
  });

  it('only the host picks, and length must be allowed', () => {
    const p = picking();
    expect(roomReduce(p, { type: 'pick_game', gameId: 'counter' }, 'b')).toBe(p);
    const g = roomReduce(p, { type: 'pick_game', gameId: 'counter' }, 'a');
    expect(g.gameId).toBe('counter');
    expect(g.lengthMin).toBe(2);
    expect(roomReduce(g, { type: 'pick_length', lengthMin: 10 }, 'a')).toBe(g);
    expect(roomReduce(g, { type: 'pick_length', lengthMin: 5 }, 'a').lengthMin).toBe(5);
    expect(roomReduce(p, { type: 'pick_game', gameId: 'nope' }, 'a')).toBe(p);
  });

  it('start sets endsAt, seeds the game and enters playing', () => {
    let s = roomReduce(picking(), { type: 'pick_game', gameId: 'counter' }, 'a');
    s = roomReduce(s, { type: 'pick_length', lengthMin: 5 }, 'a');
    const started = roomReduce(s, { type: 'start', seed: 3, now: 1000 }, 'a');
    expect(started.phase).toBe('playing');
    expect(started.endsAt).toBe(1000 + 5 * 60_000);
    expect(started.gameState).toEqual({ n: 3 });
    expect(started.startCount).toBe(1);
  });

  it('start needs a game', () => {
    const p = picking();
    expect(roomReduce(p, { type: 'start', seed: 1, now: 0 }, 'a')).toBe(p);
  });

  const playing = () => {
    let s = roomReduce(picking(), { type: 'pick_game', gameId: 'counter' }, 'a');
    return roomReduce(s, { type: 'start', seed: 1, now: 0 }, 'a');
  };

  it('applies game actions from either seat and ends when isOver', () => {
    let s = playing();
    s = roomReduce(s, { type: 'game', action: { type: 'inc' } }, 'b');
    expect(s.gameState.n).toBe(2);
    for (let i = 0; i < 8; i++) s = roomReduce(s, { type: 'game', action: { type: 'inc' } }, 'a');
    expect(s.phase).toBe('ended');
    expect(s.endReason).toBe('over');
  });

  it('ignores game actions outside playing', () => {
    const p = picking();
    expect(roomReduce(p, { type: 'game', action: { type: 'inc' } }, 'a')).toBe(p);
  });

  it('tick ends the game when time is up', () => {
    const s = playing();
    expect(roomReduce(s, { type: 'tick', now: 1000 }, 'a')).toBe(s);
    const ended = roomReduce(s, { type: 'tick', now: 2 * 60_000 }, 'a');
    expect(ended.phase).toBe('ended');
    expect(ended.endReason).toBe('time');
  });

  it('play again restarts the same game; another returns to picking', () => {
    const ended = roomReduce(playing(), { type: 'end' }, 'b');
    expect(ended.endReason).toBe('left');
    const again = roomReduce(ended, { type: 'play_again', seed: 5, now: 50 }, 'b');
    expect(again.phase).toBe('playing');
    expect(again.gameState).toEqual({ n: 5 });
    expect(again.startCount).toBe(2);
    expect(again.startKind).toBe('again');
    const another = roomReduce(ended, { type: 'another' }, 'a');
    expect(another.phase).toBe('picking');
    expect(another.gameState).toBeNull();
    expect(another.gameId).toBe('counter');
  });

  it('play again and another do nothing mid-game', () => {
    const s = playing();
    expect(roomReduce(s, { type: 'play_again', seed: 1, now: 0 }, 'a')).toBe(s);
    expect(roomReduce(s, { type: 'another' }, 'a')).toBe(s);
  });
});
