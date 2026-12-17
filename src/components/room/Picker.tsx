'use client';

import { useRef } from 'react';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { games } from '@/games/registry';
import { blip } from '@/lib/sound';
import type { RoomAction, RoomState } from '@/lib/room/types';
import { GameArt } from './GameArt';
import s from './Picker.module.css';
import r from './room.module.css';

const tileName: Record<string, string> = {
  icebreaker: 'Icebreakers',
  'would-you-rather': 'Would you rather',
  rpsls: 'Rock paper Spock',
  'truth-or-dare': 'Truth or dare',
  'series-showdown': 'Series showdown',
  'two-truths': 'Two truths, one lie',
};

export function Picker({
  room,
  canChoose,
  dispatch,
}: {
  room: RoomState;
  canChoose: boolean;
  dispatch(a: RoomAction): void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedGame = games.find((g) => g.id === room.gameId);
  const focusIndex = Math.max(0, games.findIndex((g) => g.id === room.gameId));

  const choose = (id: string) => {
    if (!canChoose) return;
    blip('select');
    dispatch({ type: 'pick_game', gameId: id });
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (!canChoose) return;
    let next = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % games.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + games.length) % games.length;
    else return;
    e.preventDefault();
    refs.current[next]?.focus();
    choose(games[next].id);
  };

  return (
    <>
      <div className={r.body}>
        <h2 className={r.heading}>{canChoose ? 'Pick a game' : 'Player 1 is choosing'}</h2>
        {!canChoose && <p className={r.sub}>You will see their pick here as they make it.</p>}
        <div className={s.grid} role="radiogroup" aria-label="Games">
          {games.map((g, i) => {
            const selected = room.gameId === g.id;
            return (
              <button
                key={g.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={g.name}
                tabIndex={i === focusIndex ? 0 : -1}
                disabled={!canChoose}
                className={[s.tile, selected ? s.selected : ''].join(' ')}
                onClick={() => choose(g.id)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className={s.art}>
                  <GameArt gameId={g.id} animate={selected} />
                  {selected && (
                    <span className={s.badge} aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    </span>
                  )}
                </span>
                <span className={s.name}>{tileName[g.id] ?? g.name}</span>
              </button>
            );
          })}
        </div>
        <p className={s.blurb} aria-live="polite">
          {selectedGame ? selectedGame.blurb : canChoose ? 'Tap a game to pick it.' : ''}
        </p>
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
