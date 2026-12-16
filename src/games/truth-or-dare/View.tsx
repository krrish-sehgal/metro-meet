'use client';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { BottomBar } from '@/components/BottomBar';
import { blip } from '@/lib/sound';
import { seatName, type GameViewProps } from '../types';
import { MAX_SKIPS, type TodAction, type TodState } from './reducer';
import styles from './View.module.css';

export function View({ state, seat, onePhone, dispatch }: GameViewProps<TodState, TodAction>) {
  const actor = state.turn;
  const myTurn = onePhone || seat === actor;
  const act = (a: TodAction) => {
    blip('tap');
    dispatch(a, onePhone ? actor : undefined);
  };
  const skipsLeft = MAX_SKIPS - state.skips[actor];
  const who = onePhone ? seatName(actor) : myTurn ? 'You' : seatName(actor);

  if (state.phase === 'choose') {
    return (
      <div className={styles.wrap}>
        <Card className={styles.turn}>
          <h2 className={styles.title}>{myTurn ? (onePhone ? `${who}, your turn` : 'Your turn') : `${who} is choosing`}</h2>
          <p className={styles.sub}>
            {myTurn ? 'Pick one. You get a random card.' : 'Waiting for them to pick truth or dare.'}
          </p>
        </Card>
        {myTurn && (
          <BottomBar>
            <div className={styles.row}>
              <Button onClick={() => act({ type: 'choose', kind: 'truth' })} disabled={state.truthDeck.length === 0}>
                Truth
              </Button>
              <Button onClick={() => act({ type: 'choose', kind: 'dare' })} disabled={state.dareDeck.length === 0}>
                Dare
              </Button>
            </div>
          </BottomBar>
        )}
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <DisplayPanel label={state.kind === 'truth' ? 'Truth card' : 'Dare card'}>
        <div className={styles.card}>
          <LedText size="md">{state.kind === 'truth' ? 'Truth' : 'Dare'}</LedText>
          <LedText size="sm">{state.card}</LedText>
        </div>
      </DisplayPanel>
      <Card className={styles.turn}>
        <p className={styles.sub}>
          {myTurn
            ? onePhone
              ? `${who}, do it or skip. Skips left: ${skipsLeft}.`
              : `Do it, or skip. Skips left: ${skipsLeft}.`
            : `${who} is on this one. Watch and wait.`}
        </p>
      </Card>
      {myTurn && (
        <BottomBar>
          <div className={styles.row}>
            <Button variant="secondary" onClick={() => act({ type: 'skip' })} disabled={skipsLeft <= 0}>
              Skip
            </Button>
            <Button onClick={() => act({ type: 'done' })}>Done</Button>
          </div>
        </BottomBar>
      )}
    </div>
  );
}
