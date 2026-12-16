'use client';

import type { ReactNode } from 'react';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { gameById } from '@/games/registry';
import type { RoomAction, RoomState } from '@/lib/room/types';
import r from './room.module.css';

export function EndScreen({
  room,
  dispatch,
  onDone,
  extra,
}: {
  room: RoomState;
  dispatch(a: RoomAction): void;
  onDone(): void;
  extra?: ReactNode;
}) {
  const game = room.gameId ? gameById(room.gameId) : undefined;
  const summary = game?.summary?.(room.gameState);
  const title = room.endReason === 'time' ? "Time's up" : room.endReason === 'left' ? 'Game ended' : 'Game over';
  return (
    <>
      <div className={r.endGrid}>
        <DisplayPanel label={title}>
          <LedText size="lg">{title}</LedText>
        </DisplayPanel>
        {game && (
          <Card>
            <p className={r.sub}>{game.name}</p>
            {summary && <p className={r.summary}>{summary}</p>}
          </Card>
        )}
        {extra}
      </div>
      <BottomBar>
        <Button onClick={() => dispatch({ type: 'play_again' })}>Play again</Button>
        <Button variant="secondary" onClick={() => dispatch({ type: 'another' })}>
          Another game
        </Button>
        <Button variant="quiet" onClick={onDone}>
          Done
        </Button>
      </BottomBar>
    </>
  );
}
