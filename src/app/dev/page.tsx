'use client';

import { useState } from 'react';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { DisplayPanel } from '@/components/DisplayPanel';
import { Mascot } from '@/components/Mascot';
import { ModePicker, type PlayMode } from '@/components/ModePicker';
import { LedCount } from '@/components/LedCount';
import { LedText } from '@/components/LedText';
import { LedTicker } from '@/components/LedTicker';
import { LineBadge } from '@/components/LineBadge';
import { PassPhone } from '@/components/PassPhone';
import { RouteStrip } from '@/components/RouteStrip';
import { ScoreBar } from '@/components/ScoreBar';
import { Screen } from '@/components/Screen';
import { SoundToggle } from '@/components/SoundToggle';
import { IconButton } from '@/components/IconButton';
import { JoinCodeForm } from '@/components/JoinCodeForm';
import { Sheet } from '@/components/Sheet';
import { Timer } from '@/components/Timer';
import { LINES } from '@/lib/lines';
import s from './dev.module.css';

export default function Dev() {
  const [open, setOpen] = useState(false);
  const [pass, setPass] = useState(false);
  const [pick, setPick] = useState('b');
  const [mode, setMode] = useState<PlayMode>('host');
  const red = LINES[0];

  return (
    <Screen title="Components" right={<Button variant="quiet" full={false} onClick={() => setOpen(true)}>Sheet</Button>}>
      <section className={s.block}>
        <h2>Line badges</h2>
        <div className={s.row}>
          {LINES.map((l) => (
            <LineBadge key={l.id} line={l} size="sm" />
          ))}
        </div>
      </section>

      <section className={s.block}>
        <h2>Display panel</h2>
        <DisplayPanel label="Sample display">
          <div className={s.stack}>
            <LedText size="sm">Small LED text</LedText>
            <LedText size="md">Medium LED text</LedText>
            <LedCount value={12} caption="on Red Line right now" />
            <LedTicker lines={['Are you on Metro Meet?', 'Next stop, a quick game', 'Two minutes is enough']} />
            <Timer ms={125000} />
          </div>
        </DisplayPanel>
      </section>

      <section className={s.block}>
        <h2>Route strip</h2>
        <DisplayPanel label="Route strip sample">
          <RouteStrip line={red} byStation={{ 3: 2, 7: 1, 12: 4 }} current={7} animate />
        </DisplayPanel>
      </section>

      <section className={s.block}>
        <h2>Mascot</h2>
        <DisplayPanel label="Mascot sample">
          <Mascot mood="cycle" size={48} />
        </DisplayPanel>
        <DisplayPanel label="Mascot moods">
          <div className={s.stack}>
            <Mascot mood="walk" size={32} />
            <Mascot mood="hop" size={32} />
            <Mascot mood="play" size={32} />
          </div>
        </DisplayPanel>
      </section>

      <section className={s.block}>
        <h2>Mode picker</h2>
        <ModePicker value={mode} onChange={setMode} />
        <ModePicker value="host" onChange={() => {}} disabled={{ line: 'Pick a line first' }} />
      </section>

      <section className={s.block}>
        <h2>Sound, icon button, join code</h2>
        <div className={s.row}>
          <SoundToggle />
          <IconButton label="Sample" onClick={() => {}}>
            <svg viewBox="0 0 24 24"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
          </IconButton>
        </div>
        <JoinCodeForm />
      </section>

      <section className={s.block}>
        <h2>Buttons</h2>
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="quiet">Quiet</Button>
        <Button disabled>Disabled</Button>
        <Button href="/">Link button</Button>
      </section>

      <section className={s.block}>
        <h2>Card and choices</h2>
        <Card>A quiet white card with plain text.</Card>
        <ChoiceGrid
          columns={2}
          selected={pick}
          onPick={setPick}
          options={[
            { id: 'a', label: 'Rock' },
            { id: 'b', label: 'Paper', hint: 'Covers rock' },
            { id: 'c', label: 'Scissors' },
            { id: 'd', label: 'Lizard' },
          ]}
        />
        <ScoreBar a={2} b={1} target={3} />
      </section>

      <section className={s.block}>
        <h2>Pass the phone</h2>
        {pass ? <PassPhone to="Player 2" onContinue={() => setPass(false)} /> : <Button variant="secondary" onClick={() => setPass(true)}>Show interstitial</Button>}
      </section>

      <Sheet open={open} onClose={() => setOpen(false)} title="Sample sheet">
        <Button variant="secondary" onClick={() => setOpen(false)}>Leave</Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>Report</Button>
      </Sheet>

      <BottomBar>
        <Button href="/">Back home</Button>
      </BottomBar>
    </Screen>
  );
}
