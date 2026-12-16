'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { BottomBar } from '@/components/BottomBar';
import { Card } from '@/components/Card';
import { Mascot } from '@/components/Mascot';
import { ModePicker, type PlayMode } from '@/components/ModePicker';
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
import { useAutoStation } from '@/lib/geo';
import {
  applyLineTheme,
  getLine,
  getMode,
  getStation,
  isAdult,
  isLineSkipped,
  setAdult,
  setLine,
  setLineSkipped,
  setMode as saveMode,
  setStation,
} from '@/lib/prefs';
import s from './page.module.css';

export default function Home() {
  const [ready, setReady] = useState(false);
  const [adult, setAdultState] = useState(false);
  const [lineId, setLineId] = useState<LineId | null>(null);
  const [picking, setPicking] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [mode, setModeState] = useState<PlayMode>('host');
  const [manual, setManual] = useState<number | null>(null);

  useEffect(() => {
    const a = isAdult();
    const l = getLine();
    setAdultState(a);
    setLineId(l);
    setSkipped(isLineSkipped());
    setModeState(getMode());
    setManual(getStation());
    applyLineTheme(l);
    setReady(true);
    track('site_opened', {
      first_visit: !a,
      referrer: document.referrer ? new URL(document.referrer).hostname : '',
    });
  }, []);

  const line = findLine(lineId);
  const auto = useAutoStation((line?.id ?? null) as LineId);
  const following = auto.status === 'on';
  const current = following && auto.station !== null ? auto.station : manual ?? undefined;
  const presence = useLinePresence(line?.id ?? null, { station: current });

  function pick(id: LineId) {
    setLine(id);
    setLineId(id);
    setSkipped(false);
    setManual(null);
    setPicking(false);
    track('line_picked', { line: id });
  }

  function skip() {
    setLineSkipped(true);
    setLineId(null);
    setSkipped(true);
    setPicking(false);
    applyLineTheme(null);
  }

  function changeMode(m: PlayMode) {
    setModeState(m);
    saveMode(m);
  }

  function pickStation(i: number) {
    setManual(i);
    setStation(i);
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

  if ((!line && !skipped) || picking) {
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
        <BottomBar>
          {line ? (
            <Button variant="quiet" onClick={() => setPicking(false)}>
              Keep {line.name}
            </Button>
          ) : (
            <Button variant="quiet" onClick={skip}>
              Skip for now
            </Button>
          )}
        </BottomBar>
      </Screen>
    );
  }

  const effectiveMode: PlayMode = !line && mode === 'line' ? 'host' : mode;
  const href = { host: '/host', line: '/line', solo: '/solo' }[effectiveMode];

  let tickerLines = ['Are you on Metro Meet?', 'Pick a line to see who is around'];
  if (line) {
    const first = line.stations[0];
    const last = line.stations[line.stations.length - 1];
    tickerLines = [`${first} to ${last}`, `${line.stations.length} stations`, 'Are you on Metro Meet?'];
  }
  if (new Date().getMonth() === 11) tickerLines.push('Christmas packs are in the games');

  const hereName = line && current !== undefined ? line.stations[current] : null;
  let geoNote: string | null = null;
  if (auto.status === 'denied') geoNote = 'Location is blocked for this site. Allow it in your browser settings.';
  else if (auto.status === 'unavailable') geoNote = 'Location is not available on this device.';
  else if (following && auto.station === null) geoNote = 'Not near a station on this line';

  return (
    <Screen title="Metro Meet">
      <DisplayPanel label={line ? `${line.name} route` : 'Metro Meet board'}>
        <div className={s.hero}>
          <LedText size="md">{line ? line.name : 'Metro Meet'}</LedText>
          <Mascot size={44} />
          {line && (
            <RouteStrip
              line={line}
              byStation={presence.byStation}
              current={current}
              animate
              onPick={following ? undefined : pickStation}
            />
          )}
          {hereName && <LedText size="sm">You are at {hereName}</LedText>}
          {line && presence.configured ? (
            <LedCount value={presence.total} caption={`on ${line.name} right now`} />
          ) : (
            <LedTicker lines={tickerLines} />
          )}
        </div>
      </DisplayPanel>
      <div className={s.change}>
        <Button variant="quiet" full={false} onClick={() => setPicking(true)}>
          {line ? 'Change line' : 'Pick a line'}
        </Button>
      </div>
      {line && auto.supported && (
        <div className={s.follow}>
          <button
            type="button"
            role="switch"
            aria-checked={following || auto.status === 'asking'}
            className={s.switch}
            onClick={() => (following || auto.status === 'asking' ? auto.disable() : auto.enable())}
          >
            <span className={s.switchLabel}>Follow my station</span>
            <span className={[s.knob, following ? s.knobOn : ''].join(' ')} aria-hidden="true" />
          </button>
          {geoNote && <p className={s.note}>{geoNote}</p>}
          <p className={s.note}>Your location stays on this phone. Only the station is shared.</p>
        </div>
      )}
      <ModePicker
        value={effectiveMode}
        onChange={changeMode}
        disabled={line ? undefined : { line: 'Pick a line first' }}
      />
      <BottomBar>
        <Button href={href}>Play</Button>
      </BottomBar>
    </Screen>
  );
}
