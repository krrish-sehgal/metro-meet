'use client';

import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { games } from '@/games/registry';
import { blip } from '@/lib/sound';
import type { RoomAction, RoomState } from '@/lib/room/types';
import s from './Picker.module.css';
import r from './room.module.css';

export function Picker({
  room,
  canChoose,
  dispatch,
}: {
  room: RoomState;
  canChoose: boolean;
  dispatch(a: RoomAction): void;
}) {
  return (
    <>
      <div className={r.body}>
        <h2 className={r.heading}>{canChoose ? 'Pick a game' : 'Player 1 is choosing'}</h2>
        {!canChoose && <p className={r.sub}>You will see their pick here as they make it.</p>}
        <ul className={s.list}>
          {games.map((g) => {
            const selected = room.gameId === g.id;
            return (
              <li key={g.id}>
                <button
                  type="button"
                  className={[s.item, selected ? s.selected : ''].join(' ')}
                  disabled={!canChoose}
                  aria-pressed={selected}
                  onClick={() => {
                    blip('tap');
                    dispatch({ type: 'pick_game', gameId: g.id });
                  }}
                >
                  <span className={s.text}>
                    <span className={s.name}>{g.name}</span>
                    <span className={s.blurb}>{g.blurb}</span>
                  </span>
                  <span className={s.tick} aria-hidden="true">
                    {selected && (
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <BottomBar>
        {canChoose ? (
          <Button disabled={!room.gameId} onClick={() => dispatch({ type: 'start' })}>
            Start game
          </Button>
        ) : (
          <p className={s.waiting} role="status">
            Waiting for Player 1 to start.
          </p>
        )}
      </BottomBar>
    </>
  );
}
