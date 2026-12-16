'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { gameById } from '@/games/registry';
import type { Seat } from '@/games/types';
import type { RoomAction, RoomState } from '@/lib/room/types';
import r from './room.module.css';

export function PlayFrame({
  room,
  seat,
  onePhone,
  dispatch,
  roomDispatch,
}: {
  room: RoomState;
  seat: Seat;
  onePhone: boolean;
  dispatch(action: unknown, as?: Seat): void;
  roomDispatch(a: RoomAction): void;
}) {
  const [confirm, setConfirm] = useState(false);
  const game = room.gameId ? gameById(room.gameId) : undefined;
  if (!game) return null;
  const View = game.View;
  return (
    <>
      <div className={r.endRow}>
        {confirm ? (
          <>
            <Button variant="secondary" full={false} onClick={() => roomDispatch({ type: 'end' })}>
              Yes, end the game
            </Button>
            <Button variant="quiet" full={false} onClick={() => setConfirm(false)}>
              Keep playing
            </Button>
          </>
        ) : (
          <Button variant="quiet" full={false} onClick={() => setConfirm(true)}>
            End game
          </Button>
        )}
      </div>
      <View
        state={room.gameState}
        seat={seat}
        onePhone={onePhone}
        dispatch={dispatch}
        timeLeftMs={Number.POSITIVE_INFINITY}
      />
    </>
  );
}
