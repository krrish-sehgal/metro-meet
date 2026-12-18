import type { ReactNode } from 'react';
import { Mascot, type MascotMood } from './Mascot';
import s from './MascotSays.module.css';

/** The mascot with an LED-style speech bubble. Meant to sit on a DisplayPanel. */
export function MascotSays({ children, mood = 'cycle' }: { children: ReactNode; mood?: MascotMood }) {
  return (
    <div className={s.row}>
      <div className={s.mascot}>
        <Mascot mood={mood} size={44} />
      </div>
      <p className={s.bubble} role="status" aria-live="polite">
        {children}
      </p>
    </div>
  );
}
