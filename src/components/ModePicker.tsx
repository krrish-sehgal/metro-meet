'use client';

import { useId } from 'react';
import { blip } from '@/lib/sound';
import s from './ModePicker.module.css';

export type PlayMode = 'host' | 'line' | 'solo';

export const PLAY_MODES: { id: PlayMode; label: string; hint: string }[] = [
  { id: 'host', label: 'Someone next to me', hint: 'Show a code, they scan it' },
  { id: 'line', label: 'Someone on this line', hint: 'Find a player on your line' },
  { id: 'solo', label: 'One phone', hint: 'Pass the phone back and forth' },
];

export interface ModePickerProps {
  value: PlayMode;
  onChange(mode: PlayMode): void;
  /** Mode id to the reason it is unavailable, shown as the hint. */
  disabled?: Partial<Record<PlayMode, string>>;
}

export function ModePicker({ value, onChange, disabled }: ModePickerProps) {
  const name = useId();
  return (
    <fieldset className={s.set}>
      <legend className="sr-only">How do you want to play?</legend>
      {PLAY_MODES.map((m) => {
        const off = disabled?.[m.id];
        const on = value === m.id && !off;
        return (
          <label key={m.id} className={[s.row, on ? s.on : '', off ? s.off : ''].join(' ')}>
            <input
              className={s.input}
              type="radio"
              name={name}
              value={m.id}
              checked={on}
              disabled={!!off}
              onChange={() => {
                blip('select');
                onChange(m.id);
              }}
            />
            <span className={s.text}>
              <span className={s.label}>{m.label}</span>
              <span className={s.hint}>{off ?? m.hint}</span>
            </span>
            <span className={s.tick} aria-hidden="true">
              {on && (
                <svg viewBox="0 0 24 24" width="24" height="24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="square" />
                </svg>
              )}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
