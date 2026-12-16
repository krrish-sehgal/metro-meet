'use client';

import { useEffect } from 'react';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { blip } from '@/lib/sound';
import { seatName, type GameViewProps } from '@/games/types';
import { currentCard, DECKS, type DeckId, type IceAction, type IceState } from './reducer';
import s from './View.module.css';

export function View({ state, seat, onePhone, dispatch }: GameViewProps<IceState, IceAction>) {
  useEffect(() => {
    if (state.revealed) blip('reveal');
  }, [state.revealed, state.pos]);

  if (!state.deck) {
    return (
      <div className={s.wrap}>
        <h2 className={s.heading}>Pick a deck</h2>
        <p className={s.sub}>Either of you can choose. Cards come in turns.</p>
        <ChoiceGrid
          columns={1}
          options={DECKS.map((d) => ({ id: d.id, label: d.label, hint: d.hint }))}
          onPick={(id) => {
            blip('tap');
            dispatch({ type: 'deck', deck: id as DeckId }, seat);
          }}
        />
      </div>
    );
  }

  const asker = state.asker;
  const target = asker === 'a' ? 'b' : 'a';
  const who = onePhone
    ? `${seatName(asker)} asks ${seatName(target)}`
    : seat === asker
      ? `You ask ${seatName(target)}`
      : `${seatName(asker)} asks you`;
  const text = currentCard(state) ?? '';
  const canDraw = !state.revealed && (onePhone || seat === asker);

  return (
    <div className={s.wrap}>
      <p className={s.who} aria-live="polite">
        {who}
      </p>
      <button
        type="button"
        className={[s.card, state.revealed ? s.flipped : ''].join(' ')}
        onClick={() => canDraw && dispatch({ type: 'reveal' }, asker)}
        disabled={!canDraw}
        aria-label={state.revealed ? text : canDraw ? 'Draw a card' : 'Waiting for the card'}
      >
        <span className={[s.face, s.front].join(' ')} aria-hidden={state.revealed}>
          <DisplayPanel className={s.panel} label="Card back">
            <LedText size="lg">{canDraw ? 'Tap to draw' : 'Waiting'}</LedText>
          </DisplayPanel>
        </span>
        <span className={[s.face, s.back].join(' ')} aria-hidden={!state.revealed}>
          <span className={s.question}>{text}</span>
        </span>
      </button>
      {!state.revealed && !canDraw && <p className={s.sub}>{seatName(asker)} is drawing a card.</p>}
      <BottomBar>
        {state.revealed ? (
          <>
            <Button onClick={() => dispatch({ type: 'next' }, asker)}>Next card</Button>
            <Button variant="secondary" onClick={() => dispatch({ type: 'skip' }, asker)}>
              Skip this one
            </Button>
          </>
        ) : (
          <Button variant="quiet" onClick={() => dispatch({ type: 'change_deck' }, seat)}>
            Change deck
          </Button>
        )}
      </BottomBar>
    </div>
  );
}
