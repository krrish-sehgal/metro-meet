import type { FC } from 'react';

export type Seat = 'a' | 'b';
export type Length = 2 | 5 | 10;

export interface GameViewProps<S, A> {
  state: S;
  /** The seat this device plays. In one-phone mode this is always 'a'; the View handles both seats itself. */
  seat: Seat;
  onePhone: boolean;
  /** `as` is only used in one-phone mode, to say which seat is acting. */
  dispatch(action: A, as?: Seat): void;
  timeLeftMs: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface GameDef<S = any, A = any> {
  id: string;
  name: string;
  blurb: string;
  lengths: Length[];
  init(ctx: { seed: number; lengthMin: Length }): S;
  /** Pure and deterministic. Must ignore invalid actions by returning the same state. */
  reduce(state: S, action: A, seat: Seat): S;
  View: FC<GameViewProps<S, A>>;
  /** When true the room moves to the end screen even if time is left. */
  isOver?(state: S): boolean;
  /** One short line for the end screen, e.g. "You matched on 6 of 8". */
  summary?(state: S): string;
}

export const other = (s: Seat): Seat => (s === 'a' ? 'b' : 'a');
export const seatName = (s: Seat): string => (s === 'a' ? 'Player 1' : 'Player 2');
