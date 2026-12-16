'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { PassPhone } from '@/components/PassPhone';
import { BottomBar } from '@/components/BottomBar';
import { blip } from '@/lib/sound';
import { seatName, type GameViewProps, type Seat } from '../types';
import { currentQuestion, PACKS, type Choice, type Pack, type WyrAction, type WyrState } from './reducer';
import styles from './View.module.css';

export function View({ state, seat, onePhone, dispatch }: GameViewProps<WyrState, WyrAction>) {
  const [passedIdx, setPassedIdx] = useState(-1);
  const q = currentQuestion(state);
  const picker = onePhone ? 'a' : seat;

  useEffect(() => {
    if (state.phase === 'reveal') blip('reveal');
  }, [state.phase]);

  const answer = (choice: Choice, as: Seat) => {
    blip('tap');
    dispatch({ type: 'answer', choice }, onePhone ? as : undefined);
  };

  if (state.phase === 'pack') {
    return (
      <div className={styles.wrap}>
        <Card className={styles.prompt}>
          <h2 className={styles.title}>Pick a pack</h2>
          <p className={styles.sub}>Either of you can choose. Tap one to start.</p>
        </Card>
        <ChoiceGrid
          options={PACKS.map((p) => ({ id: p.id, label: p.label, hint: p.hint }))}
          columns={1}
          onPick={(id) => {
            blip('tap');
            dispatch({ type: 'pack', pack: id as Pack }, onePhone ? picker : undefined);
          }}
        />
      </div>
    );
  }

  if (state.phase === 'reveal') {
    const a = state.answers.a as Choice;
    const b = state.answers.b as Choice;
    const match = a === b;
    const me = onePhone ? 'Player 1' : seat === 'a' ? 'You' : 'Them';
    const you = onePhone ? 'Player 2' : seat === 'a' ? 'Them' : 'You';
    const first = onePhone || seat === 'a' ? a : b;
    const second = onePhone || seat === 'a' ? b : a;
    return (
      <div className={styles.wrap}>
        <DisplayPanel label="Answers">
          <div className={styles.reveal}>
            <LedText size="md">{match ? 'Match' : 'Different picks'}</LedText>
            <div className={styles.ans}>
              <LedText size="sm">{me}</LedText>
              <LedText size="sm">{first === 'a' ? q.a : q.b}</LedText>
            </div>
            <div className={styles.ans}>
              <LedText size="sm">{you}</LedText>
              <LedText size="sm">{second === 'a' ? q.a : q.b}</LedText>
            </div>
          </div>
        </DisplayPanel>
        <p className={styles.tally}>
          Matched on {state.matches} of {state.asked} so far.
        </p>
        <BottomBar>
          <Button onClick={() => dispatch({ type: 'next' }, onePhone ? 'a' : undefined)}>Next question</Button>
        </BottomBar>
      </div>
    );
  }

  let actingSeat: Seat = seat;
  if (onePhone) actingSeat = !state.answers.a ? 'a' : 'b';

  if (onePhone && state.answers.a && !state.answers.b && passedIdx !== state.idx) {
    return <PassPhone to="Player 2" onContinue={() => setPassedIdx(state.idx)} />;
  }

  const mine = state.answers[actingSeat];
  return (
    <div className={styles.wrap}>
      <Card className={styles.prompt}>
        <h2 className={styles.title}>
          {onePhone ? `${seatName(actingSeat)}, would you rather` : 'Would you rather'}
        </h2>
        <p className={styles.sub}>
          {mine ? 'Locked in. Waiting for the other player.' : 'Your answer stays hidden until both of you pick.'}
        </p>
      </Card>
      <ChoiceGrid
        options={[
          { id: 'a', label: q.a },
          { id: 'b', label: q.b },
        ]}
        selected={mine}
        disabled={Boolean(mine)}
        columns={1}
        onPick={(id) => answer(id as Choice, actingSeat)}
      />
    </div>
  );
}
