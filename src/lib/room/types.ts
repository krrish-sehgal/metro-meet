import type { Length } from '@/games/types';

export type Phase = 'lobby' | 'picking' | 'playing' | 'ended';
export type EndReason = 'time' | 'over' | 'left';

export interface RoomState {
  phase: Phase;
  gameId: string | null;
  lengthMin: Length | null;
  /** Host clock, ms epoch. */
  endsAt: number | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  gameState: any;
  endReason: EndReason | null;
  /** Increments every time a game starts (fresh pick or play again). */
  startCount: number;
  startKind: 'start' | 'again' | null;
}

/**
 * `seed` and `now` are stamped by useRoom on the host so the reducer stays pure.
 * Callers (screens) never need to set them.
 */
export type RoomAction =
  | { type: 'ready' }
  | { type: 'pick_game'; gameId: string }
  | { type: 'pick_length'; lengthMin: Length }
  | { type: 'start'; seed?: number; now?: number }
  | { type: 'game'; action: unknown }
  | { type: 'tick'; now?: number }
  | { type: 'play_again'; seed?: number; now?: number }
  | { type: 'another' }
  | { type: 'end' };

export type RoomMsg =
  | { k: 'snap'; epoch: string; v: number; room: RoomState; hostNow: number }
  | { k: 'act'; action: RoomAction; seat: 'a' | 'b' }
  | { k: 'sync' };
