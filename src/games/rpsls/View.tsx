'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { ScoreBar } from '@/components/ScoreBar';
import { PassPhone } from '@/components/PassPhone';
import { BottomBar } from '@/components/BottomBar';
import { blip } from '@/lib/sound';
import { seatName, type GameViewProps, type Seat } from '../types';
import { MOVES, MOVE_LABEL, TARGET, type Move, type RpslsAction, type RpslsState } from './reducer';
import styles from './View.module.css';

const HINTS: Record<Move, string> = {
  rock: 'Crushes scissors, lizard',
  paper: 'Covers rock, disproves Spock',
  scissors: 'Cut paper, decapitate lizard',
  lizard: 'Poisons Spock, eats paper',
  spock: 'Smashes scissors, vaporizes rock',
};
const OPTIONS = MOVES.map((m) => ({ id: m, label: MOVE_LABEL[m], hint: HINTS[m] }));

export function View({ state, seat, onePhone, dispatch }: GameViewProps<RpslsState, RpslsAction>) {
  const [passedRound, setPassedRound] = useState(0);

  useEffect(() => {
    if (state.phase === 'reveal') blip(state.winner ? 'win' : 'reveal');
  }, [state.phase, state.winner]);

  const pick = (move: Move, as: Seat) => {
    blip('tap');
    dispatch({ type: 'pick', move }, onePhone ? as : undefined);
  };

  const scoreBar = <ScoreBar a={state.scores.a} b={state.scores.b} labelA="Player 1" labelB="Player 2" target={TARGET} />;

  if (state.phase === 'reveal' && state.last) {
    const { a, b, winner, sentence } = state.last;
    const headline =
      winner === 'draw'
        ? 'Draw. Go again.'
        : onePhone
          ? `${seatName(winner)} wins the round`
          : winner === seat
            ? 'You win the round'
            : 'They win the round';
    const nextLabel = state.winner ? 'See result' : 'Next round';
    return (
      <div className={styles.wrap}>
        {scoreBar}
        <DisplayPanel label="Round result">
          <div className={styles.reveal}>
            <div className={styles.picks}>
              <div>
                <LedText size="sm">{onePhone || seat === 'a' ? (onePhone ? 'Player 1' : 'You') : 'Them'}</LedText>
                <LedText size="md">{MOVE_LABEL[onePhone || seat === 'a' ? a : b]}</LedText>
              </div>
              <div>
                <LedText size="sm">{onePhone ? 'Player 2' : seat === 'a' ? 'Them' : 'You'}</LedText>
                <LedText size="md">{MOVE_LABEL[onePhone || seat === 'a' ? b : a]}</LedText>
              </div>
            </div>
            <LedText size="sm">{sentence}</LedText>
            <LedText size="md">{headline}</LedText>
          </div>
        </DisplayPanel>
        <BottomBar>
          <Button onClick={() => dispatch({ type: 'next' }, onePhone ? 'a' : undefined)}>{nextLabel}</Button>
        </BottomBar>
      </div>
    );
  }

  // Picking phase
  let actingSeat: Seat = seat;
  if (onePhone) actingSeat = !state.picks.a ? 'a' : 'b';

  if (onePhone && state.picks.a && !state.picks.b && passedRound !== state.round) {
    return <PassPhone to="Player 2" onContinue={() => setPassedRound(state.round)} />;
  }

  const mine = state.picks[actingSeat];
  return (
    <div className={styles.wrap}>
      {scoreBar}
      <Card className={styles.prompt}>
        <h2 className={styles.title}>
          {onePhone ? `${seatName(actingSeat)}, pick one` : mine ? 'Locked in' : 'Pick one'}
        </h2>
        <p className={styles.sub}>
          {mine
            ? 'Waiting for the other player. Your pick stays hidden.'
            : 'Your pick is hidden until both of you have chosen.'}
        </p>
      </Card>
      <ChoiceGrid
        options={OPTIONS}
        selected={mine}
        disabled={Boolean(mine)}
        columns={1}
        onPick={(id) => pick(id as Move, actingSeat)}
      />
    </div>
  );
}
