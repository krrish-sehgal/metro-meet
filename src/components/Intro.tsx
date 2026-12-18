'use client';

import { Button } from './Button';
import s from './Intro.module.css';

/** First-visit page: plain words on the steel page, one button. All copy is lowercase on purpose. */
export function Intro({ onEnter }: { onEnter(): void }) {
  const p = (i: number) => ({ className: s.p, style: { ['--i' as string]: i } });
  return (
    <main className={s.page}>
      <div className={s.col}>
        <p className={s.brand} {...{ style: { ['--i' as string]: 0 } }}>
          metro meet
        </p>
        <p {...p(1)}>
          the person next to you is a stranger.
          <br />
          they don&apos;t have to be.
        </p>
        <p {...p(2)}>
          ask them one thing: <strong>&ldquo;are you on metro meet?&rdquo;</strong>
        </p>
        <p {...p(3)}>
          they scan. you play a quick game.
          <br />
          then you just keep talking.
        </p>
        <p {...p(4)}>don&apos;t be a stranger. have a fun ride.</p>
        <div className={s.cta} style={{ ['--i' as string]: 5 }}>
          <Button onClick={onEnter}>enter</Button>
        </div>
      </div>
    </main>
  );
}
