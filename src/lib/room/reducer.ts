import { gameById } from '@/games/registry';
import type { Seat } from '@/games/types';
import type { RoomAction, RoomState } from './types';

export function initialRoom(local: boolean): RoomState {
  return {
    phase: local ? 'picking' : 'lobby',
    gameId: null,
    lengthMin: null,
    endsAt: null,
    gameState: null,
    endReason: null,
    startCount: 0,
    startKind: null,
  };
}

function begin(state: RoomState, gameId: string, lengthMin: NonNullable<RoomState['lengthMin']>, seed: number, now: number, kind: 'start' | 'again'): RoomState {
  const game = gameById(gameId);
  if (!game || !game.lengths.includes(lengthMin)) return state;
  const gameState = game.init({ seed, lengthMin });
  const over = game.isOver?.(gameState) ?? false;
  return {
    ...state,
    phase: over ? 'ended' : 'playing',
    gameId,
    lengthMin,
    endsAt: now + lengthMin * 60_000,
    gameState,
    endReason: over ? 'over' : null,
    startCount: state.startCount + 1,
    startKind: kind,
  };
}

/**
 * Pure room reducer. Seat 'a' is the host. Picking and starting are host only;
 * game actions, play again, another game and end are open to both seats.
 * Invalid actions return the same state object.
 */
export function roomReduce(state: RoomState, action: RoomAction, seat: Seat): RoomState {
  switch (action.type) {
    case 'ready':
      return seat === 'a' && state.phase === 'lobby' ? { ...state, phase: 'picking' } : state;

    case 'pick_game': {
      if (seat !== 'a' || state.phase !== 'picking') return state;
      const game = gameById(action.gameId);
      if (!game) return state;
      const keep = state.lengthMin && game.lengths.includes(state.lengthMin) ? state.lengthMin : game.lengths[0];
      return { ...state, gameId: game.id, lengthMin: keep };
    }

    case 'pick_length': {
      if (seat !== 'a' || state.phase !== 'picking' || !state.gameId) return state;
      const game = gameById(state.gameId);
      if (!game || !game.lengths.includes(action.lengthMin)) return state;
      return { ...state, lengthMin: action.lengthMin };
    }

    case 'start':
      if (seat !== 'a' || state.phase !== 'picking' || !state.gameId || !state.lengthMin) return state;
      return begin(state, state.gameId, state.lengthMin, action.seed ?? 1, action.now ?? 0, 'start');

    case 'game': {
      if (state.phase !== 'playing' || !state.gameId) return state;
      const game = gameById(state.gameId);
      if (!game) return state;
      const next = game.reduce(state.gameState, action.action, seat);
      if (next === state.gameState) return state;
      if (game.isOver?.(next)) return { ...state, gameState: next, phase: 'ended', endReason: 'over' };
      return { ...state, gameState: next };
    }

    case 'tick':
      if (state.phase !== 'playing' || state.endsAt == null || action.now == null) return state;
      return action.now >= state.endsAt ? { ...state, phase: 'ended', endReason: 'time' } : state;

    case 'play_again':
      if (state.phase !== 'ended' || !state.gameId || !state.lengthMin) return state;
      return begin(state, state.gameId, state.lengthMin, action.seed ?? 1, action.now ?? 0, 'again');

    case 'another':
      if (state.phase !== 'ended') return state;
      return { ...state, phase: 'picking', gameState: null, endsAt: null, endReason: null };

    case 'end':
      return state.phase === 'playing' ? { ...state, phase: 'ended', endReason: 'left' } : state;

    default:
      return state;
  }
}
