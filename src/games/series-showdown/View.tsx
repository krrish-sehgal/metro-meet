'use client';

import { useEffect, useRef, useState } from 'react';
import type { GameViewProps, Seat } from '../types';
import { other, seatName } from '../types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { ScoreBar } from '@/components/ScoreBar';
import { PassPhone } from '@/components/PassPhone';
import { BottomBar } from '@/components/BottomBar';
import { blip } from '@/lib/sound';
import { PACK_LABELS, QUESTION_MS, shown, type Pack, type SeriesAction, type SeriesState } from './reducer';
import styles from './View.module.css';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function View({ state, seat, onePhone, dispatch }: GameViewProps<SeriesState, SeriesAction>) {
  const { qi, phase, answers, scores, slots, bonus } = state;
  const startRef = useRef<number>(0);
  const [msLeft, setMsLeft] = useState(QUESTION_MS);
  const [passedQi, setPassedQi] = useState(-1);
  const asking = phase === 'asking';
  const packChosen = phase !== 'pack';
  const { q, options, correct } = packChosen
    ? shown(state)
    : { q: { show: '', q: '', options: [], answer: 0 }, options: [] as string[], correct: 0 };

  // Per-question 12s timer, local to this device. Two devices may both fire it; the reducer ignores the repeat.
  useEffect(() => {
    if (!asking || onePhone) return;
    startRef.current = performance.now();
    setMsLeft(QUESTION_MS);
    const id = window.setInterval(() => {
      const left = QUESTION_MS - (performance.now() - startRef.current);
      if (left <= 0) {
        window.clearInterval(id);
        setMsLeft(0);
        dispatch({ type: 'timeout', qi });
      } else {
        setMsLeft(left);
      }
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi, asking, onePhone]);

  useEffect(() => {
    if (phase === 'reveal') blip('reveal');
  }, [phase, qi]);

  if (phase === 'pack') {
    return (
      <div className={styles.page}>
        <h2 className={styles.question}>Pick a question pack</h2>
        <ChoiceGrid
          columns={1}
          options={(Object.keys(PACK_LABELS) as Pack[]).map((id) => ({ id, label: PACK_LABELS[id] }))}
          onPick={(id) => {
            blip('tap');
            dispatch({ type: 'pack', pack: id as Pack });
          }}
        />
      </div>
    );
  }

  const header = (
    <div className={styles.head}>
      <ScoreBar a={scores.a} b={scores.b} labelA="Player 1" labelB="Player 2" />
      <p className={styles.count}>
        Question {Math.min(qi + 1, slots.length)} of {slots.length}
      </p>
    </div>
  );

  if (phase === 'done') {
    return (
      <div className={styles.page}>
        {header}
        <DisplayPanel label="Final score">
          <LedText size="md">{scores.a} to {scores.b}</LedText>
        </DisplayPanel>
      </div>
    );
  }

  const questionCard = (
    <Card className={styles.card}>
      <p className={styles.show}>{q.show}</p>
      <h2 className={styles.question}>{q.q}</h2>
    </Card>
  );

  if (phase === 'reveal') {
    const rows = (['a', 'b'] as Seat[]).map((p) => {
      const rec = answers[p];
      const ok = rec?.choice === correct;
      const pts = ok ? 2 + (bonus === p ? 1 : 0) : 0;
      const what = rec ? (ok ? 'got it' : 'missed') : 'ran out of time';
      return `${seatName(p)} ${what}${pts ? `, +${pts}` : ''}`;
    });
    const last = qi + 1 >= slots.length;
    return (
      <div className={styles.page}>
        {header}
        {questionCard}
        <DisplayPanel label="Answer" className={styles.reveal}>
          <LedText size="sm">Right answer</LedText>
          <LedText size="md">{options[correct]}</LedText>
          {rows.map((r) => (
            <LedText key={r} size="sm">{r}</LedText>
          ))}
          {bonus && <LedText size="sm">{seatName(bonus)} was faster, +1</LedText>}
        </DisplayPanel>
        <BottomBar>
          <Button onClick={() => dispatch({ type: 'next', qi })}>{last ? 'See result' : 'Next question'}</Button>
        </BottomBar>
      </div>
    );
  }

  // Asking phase.
  const grid = (who: Seat, mine: number | undefined) => (
    <ChoiceGrid
      columns={1}
      options={options.map((label, i) => ({ id: String(i), label: `${LETTERS[i]}. ${label}` }))}
      selected={mine === undefined ? undefined : String(mine)}
      disabled={mine !== undefined}
      onPick={(id) => {
        blip('tap');
        const choice = Number(id);
        if (onePhone) dispatch({ type: 'answer', qi, choice }, who);
        else dispatch({ type: 'answer', qi, choice, ms: Math.round(performance.now() - startRef.current) });
      }}
    />
  );

  if (onePhone) {
    const p1Done = !!answers.a;
    if (p1Done && passedQi !== qi) {
      return <PassPhone to={seatName('b')} onContinue={() => setPassedQi(qi)} />;
    }
    const who: Seat = p1Done ? 'b' : 'a';
    return (
      <div className={styles.page}>
        {header}
        {questionCard}
        <p className={styles.turn}>{seatName(who)}, pick your answer</p>
        {grid(who, undefined)}
      </div>
    );
  }

  const mine = answers[seat];
  const secs = Math.ceil(msLeft / 1000);
  return (
    <div className={styles.page}>
      {header}
      {questionCard}
      <p className={styles.turn} aria-live="polite">
        {mine ? `Waiting for ${seatName(other(seat))}` : `${secs} seconds left`}
      </p>
      {grid(seat, mine?.choice)}
    </div>
  );
}
