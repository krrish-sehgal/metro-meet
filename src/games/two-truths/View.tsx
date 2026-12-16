'use client';

import { useState } from 'react';
import type { GameViewProps, Seat } from '../types';
import { seatName } from '../types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { ScoreBar } from '@/components/ScoreBar';
import { PassPhone } from '@/components/PassPhone';
import { BottomBar } from '@/components/BottomBar';
import { blip } from '@/lib/sound';
import { MAX_LEN, ROUNDS, guesserOf, writerOf, type TwoTruthsAction, type TwoTruthsState } from './reducer';
import styles from './View.module.css';

function WriterForm({ onSubmit }: { onSubmit(statements: string[], lie: number): void }) {
  const [texts, setTexts] = useState(['', '', '']);
  const [lie, setLie] = useState<number | null>(null);
  const ready = lie !== null && texts.every((t) => t.trim().length > 0);

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && lie !== null) {
          blip('tap');
          onSubmit(texts.map((t) => t.trim()), lie);
        }
      }}
    >
      <p className={styles.hint}>Write two true things and one lie about yourself. Mark the lie.</p>
      {texts.map((t, i) => (
        <Card key={i} className={styles.field}>
          <label htmlFor={`tt-${i}`} className={styles.label}>
            Statement {i + 1}
          </label>
          <input
            id={`tt-${i}`}
            className={styles.input}
            type="text"
            value={t}
            maxLength={MAX_LEN}
            autoComplete="off"
            autoCorrect="off"
            onChange={(e) => setTexts((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <div className={styles.row}>
            <label className={styles.lie}>
              <input type="radio" name="tt-lie" checked={lie === i} onChange={() => setLie(i)} />
              <span>This one is the lie</span>
            </label>
            <span className={styles.count} aria-live="off">
              {t.length} of {MAX_LEN}
            </span>
          </div>
        </Card>
      ))}
      <BottomBar>
        <Button type="submit" disabled={!ready}>
          Send to the other player
        </Button>
      </BottomBar>
    </form>
  );
}

export default function View({ state, seat, onePhone, dispatch }: GameViewProps<TwoTruthsState, TwoTruthsAction>) {
  const { round, phase, scores, statements, order, lie, guess } = state;
  const [passedWrite, setPassedWrite] = useState(0); // highest round whose writer pass screen was acknowledged
  const [passedGuess, setPassedGuess] = useState(-1);
  const writer = writerOf(round);
  const guesser = guesserOf(round);

  const header = (
    <div className={styles.head}>
      <ScoreBar a={scores.a} b={scores.b} labelA="Player 1" labelB="Player 2" />
      <p className={styles.hint}>Round {Math.min(round + 1, ROUNDS)} of {ROUNDS}</p>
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

  if (phase === 'writing') {
    if (onePhone) {
      if (round > 0 && passedWrite < round) {
        return <PassPhone to={seatName(writer)} onContinue={() => setPassedWrite(round)} />;
      }
      return (
        <div className={styles.page}>
          {header}
          <h2 className={styles.title}>{seatName(writer)}, write your statements</h2>
          <WriterForm key={round} onSubmit={(st, l) => dispatch({ type: 'submit', statements: st, lie: l }, writer)} />
        </div>
      );
    }
    if (seat === writer) {
      return (
        <div className={styles.page}>
          {header}
          <h2 className={styles.title}>Your turn to write</h2>
          <WriterForm key={round} onSubmit={(st, l) => dispatch({ type: 'submit', statements: st, lie: l })} />
        </div>
      );
    }
    return (
      <div className={styles.page}>
        {header}
        <DisplayPanel label="Waiting">
          <LedText size="md">{seatName(writer)} is writing</LedText>
        </DisplayPanel>
      </div>
    );
  }

  const shownTexts = order.map((i) => statements[i]);

  if (phase === 'guessing') {
    if (onePhone && passedGuess !== round) {
      return <PassPhone to={seatName(guesser)} onContinue={() => setPassedGuess(round)} />;
    }
    if (!onePhone && seat !== guesser) {
      return (
        <div className={styles.page}>
          {header}
          <DisplayPanel label="Waiting">
            <LedText size="md">{seatName(guesser)} is guessing</LedText>
          </DisplayPanel>
        </div>
      );
    }
    return (
      <div className={styles.page}>
        {header}
        <h2 className={styles.title}>Which one is the lie?</h2>
        <ChoiceGrid
          columns={1}
          options={shownTexts.map((label, i) => ({ id: String(i), label }))}
          onPick={(id) => {
            blip('tap');
            const a: TwoTruthsAction = { type: 'guess', pick: Number(id) };
            if (onePhone) dispatch(a, guesser);
            else dispatch(a);
          }}
        />
      </div>
    );
  }

  // Reveal.
  const right = guess !== null && order[guess] === lie;
  const who: Seat = guesser;
  const last = round + 1 >= ROUNDS;
  return (
    <div className={styles.page}>
      {header}
      <DisplayPanel label="Reveal" className={styles.reveal}>
        <LedText size="md">{right ? `${seatName(who)} spotted the lie` : `${seatName(who)} was fooled`}</LedText>
        {shownTexts.map((t, i) => {
          const isLie = order[i] === lie;
          return (
            <div key={i} className={styles.item}>
              <LedText size="sm">{isLie ? 'Lie' : 'Truth'}{guess === i ? ', picked' : ''}</LedText>
              <p className={styles.itemText}>{t}</p>
            </div>
          );
        })}
      </DisplayPanel>
      <BottomBar>
        <Button onClick={() => dispatch({ type: 'next' })}>{last ? 'See result' : 'Next round'}</Button>
      </BottomBar>
    </div>
  );
}
