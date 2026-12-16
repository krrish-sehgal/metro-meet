'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { BottomBar } from '@/components/BottomBar';
import { Card } from '@/components/Card';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedCount } from '@/components/LedCount';
import { LedText } from '@/components/LedText';
import { LedTicker } from '@/components/LedTicker';
import { LineBadge } from '@/components/LineBadge';
import { RouteStrip } from '@/components/RouteStrip';
import { Screen } from '@/components/Screen';
import { track } from '@/lib/analytics';
import { LINES, getLine as findLine, type LineId } from '@/lib/lines';
import { useLinePresence } from '@/lib/presence';
import { applyLineTheme, getLine, isAdult, setAdult, setLine } from '@/lib/prefs';
import s from './page.module.css';

export default function Home() {
  const [ready, setReady] = useState(false);
  const [adult, setAdultState] = useState(false);
  const [lineId, setLineId] = useState<LineId | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    const a = isAdult();
    const l = getLine();
    setAdultState(a);
    setLineId(l);
    applyLineTheme(l);
    setReady(true);
    track('site_opened', {
      first_visit: !a,
      referrer: document.referrer ? new URL(document.referrer).hostname : '',
    });
  }, []);

  const line = findLine(lineId);
  const presence = useLinePresence(line?.id ?? null);

  function pick(id: LineId) {
    setLine(id);
    setLineId(id);
    setPicking(false);
    track('line_picked', { line: id });
  }

  if (!ready) return <Screen>{null}</Screen>;

  if (!adult) {
    return (
      <Screen title="Metro Meet">
        <p className={s.lead}>Play a quick game with someone on your metro ride.</p>
        <Card>
          <p className={s.notice}>We use one cookie to remember this device. No name, no number.</p>
        </Card>
        <BottomBar>
          <Button
            onClick={() => {
              setAdult(true);
              setAdultState(true);
            }}
          >
            I am 18 or older
          </Button>
        </BottomBar>
      </Screen>
    );
  }

  if (!line || picking) {
    return (
      <Screen title="Which line are you on?">
        <ul className={s.lines}>
          {LINES.map((l) => (
            <li key={l.id}>
              <button type="button" className={s.lineBtn} onClick={() => pick(l.id)} aria-label={l.name}>
                <LineBadge line={l} />
              </button>
            </li>
          ))}
        </ul>
        {line && (
          <BottomBar>
            <Button variant="quiet" onClick={() => setPicking(false)}>
              Keep {line.name}
            </Button>
          </BottomBar>
        )}
      </Screen>
    );
  }

  const first = line.stations[0];
  const last = line.stations[line.stations.length - 1];
  const tickerLines = [`${first} to ${last}`, `${line.stations.length} stations`, 'Are you on Metro Meet?'];
  if (new Date().getMonth() === 11) tickerLines.push('Christmas packs are in the games');

  return (
    <Screen title="Metro Meet">
      <DisplayPanel label={`${line.name} route`}>
        <div className={s.hero}>
          <LedText size="md">{line.name}</LedText>
          <RouteStrip line={line} byStation={presence.byStation} animate />
          {presence.configured ? (
            <LedCount value={presence.total} caption={`on ${line.name} right now`} />
          ) : (
            <LedTicker lines={tickerLines} />
          )}
        </div>
      </DisplayPanel>
      <div className={s.change}>
        <Button variant="quiet" full={false} onClick={() => setPicking(true)}>
          Change line
        </Button>
      </div>
      <Card>
        <h2 className={s.howTitle}>How it works</h2>
        <ol className={s.how}>
          <li>Show your screen to the person next to you.</li>
          <li>They scan the code with their camera.</li>
          <li>Play a game for 2, 5 or 10 minutes.</li>
        </ol>
      </Card>
      <BottomBar>
        <Button href="/host">Play with someone next to me</Button>
        <Button variant="secondary" href="/line">
          Play with someone on this line
        </Button>
        <Button variant="secondary" href="/solo">
          Play on one phone
        </Button>
      </BottomBar>
    </Screen>
  );
}
