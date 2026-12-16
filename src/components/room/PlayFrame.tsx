'use client';

import { DisplayPanel } from '@/components/DisplayPanel';
import { Timer } from '@/components/Timer';
import { gameById } from '@/games/registry';
import type { Seat } from '@/games/types';
import type { RoomState } from '@/lib/room/types';
import r from './room.module.css';

export function PlayFrame({
  room,
  seat,
  onePhone,
  timeLeftMs,
  dispatch,
}: {
  room: RoomState;
  seat: Seat;
  onePhone: boolean;
  timeLeftMs: number;
  dispatch(action: unknown, as?: Seat): void;
}) {
  const game = room.gameId ? gameById(room.gameId) : undefined;
  if (!game) return null;
  const View = game.View;
  return (
    <>
      <DisplayPanel label="Time left">
        <div className={r.timerRow}>
          <Timer ms={timeLeftMs} />
        </div>
      </DisplayPanel>
      <View state={room.gameState} seat={seat} onePhone={onePhone} dispatch={dispatch} timeLeftMs={timeLeftMs} />
    </>
  );
}
