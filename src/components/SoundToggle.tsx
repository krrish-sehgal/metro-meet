'use client';

import { useEffect, useState } from 'react';
import { blip, isSoundOn, onSoundChange, setSoundOn } from '@/lib/sound';
import s from './SoundToggle.module.css';

export function SoundToggle() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    setOn(isSoundOn());
    return onSoundChange(setOn);
  }, []);

  return (
    <button
      type="button"
      className={s.btn}
      aria-pressed={on}
      aria-label={on ? 'Sound on' : 'Sound off'}
      onClick={() => {
        const next = !on;
        setSoundOn(next);
        setOn(next);
        if (next) blip('select');
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        <g className={[s.waves, on ? s.show : ''].join(' ')}>
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
          <path d="M18 6.8a7.5 7.5 0 0 1 0 10.4" />
        </g>
        <g className={[s.mute, on ? '' : s.show].join(' ')}>
          <path d="M16 9.5l5 5" />
          <path d="M21 9.5l-5 5" />
        </g>
      </svg>
    </button>
  );
}
