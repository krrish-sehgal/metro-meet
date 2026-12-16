'use client';

import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { games } from '@/games/registry';
import type { Length } from '@/games/types';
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
  const choose = (gameId: string, len?: Length) => {
    blip('tap');
    if (room.gameId !== gameId) dispatch({ type: 'pick_game', gameId });
    if (len) dispatch({ type: 'pick_length', lengthMin: len });
  };

  return (
    <>
      <div className={r.body}>
        <h2 className={r.heading}>{canChoose ? 'Pick a game' : 'Player 1 is choosing'}</h2>
        {!canChoose && <p className={r.sub}>You will see their pick here as they make it.</p>}
        <ul className={s.list}>
          {games.map((g) => {
            const selected = room.gameId === g.id;
            return (
              <li key={g.id} className={[s.item, selected ? s.selected : ''].join(' ')}>
                <button
                  type="button"
                  className={s.main}
                  disabled={!canChoose}
                  aria-pressed={selected}
                  onClick={() => choose(g.id)}
                >
                  <span className={s.name}>{g.name}</span>
                  <span className={s.blurb}>{g.blurb}</span>
                </button>
                <div className={s.lengths} role="group" aria-label={`${g.name} length`}>
                  {g.lengths.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={[s.chip, selected && room.lengthMin === l ? s.chipOn : ''].join(' ')}
                      disabled={!canChoose}
                      aria-pressed={selected && room.lengthMin === l}
                      onClick={() => choose(g.id, l)}
                    >
                      {l} min
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <BottomBar>
        {canChoose ? (
          <Button disabled={!room.gameId || !room.lengthMin} onClick={() => dispatch({ type: 'start' })}>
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
