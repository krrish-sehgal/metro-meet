'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { BottomBar } from '@/components/BottomBar';
import { ModePicker, type PlayMode } from '@/components/ModePicker';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedCount } from '@/components/LedCount';
import { LedText } from '@/components/LedText';
import { Intro } from '@/components/Intro';
import { MascotSays } from '@/components/MascotSays';
import { LineBadge } from '@/components/LineBadge';
import { RouteStrip } from '@/components/RouteStrip';
import { SoundToggle } from '@/components/SoundToggle';
import { Screen } from '@/components/Screen';
import { track } from '@/lib/analytics';
import { LINES, getLine as findLine, type LineId } from '@/lib/lines';
import { useLinePresence } from '@/lib/presence';
import { locateOnce, nearestAcrossLines, useAutoStation, type LineHit } from '@/lib/geo';
import {
  applyLineTheme,
  getLine,
  getMode,
  getStation,
  isFirstVisit,
  markSeen,
  setLine,
  setMode as saveMode,
  setStation,
} from '@/lib/prefs';
import s from './page.module.css';

export default function Home() {
  const [ready, setReady] = useState(false);
  const [finding, setFinding] = useState(false);
  const [findMsg, setFindMsg] = useState<string | null>(null);
  const [choices, setChoices] = useState<LineHit[] | null>(null);
  const [justAt, setJustAt] = useState<number | null>(null);
  const [lineId, setLineId] = useState<LineId | null>(null);
  const [view, setView] = useState<'intro' | 'home' | 'pick'>('home');
  const [firstVisit, setFirstVisit] = useState(false);
  const [mode, setModeState] = useState<PlayMode>('host');
  const [manual, setManual] = useState<number | null>(null);

  useEffect(() => {
    const first = isFirstVisit();
    const l = getLine();
    setLineId(l);
    setFirstVisit(first);
    if (first) setView('intro');
    setModeState(getMode());
    setManual(getStation());
    applyLineTheme(l);
    setReady(true);
    track('site_opened', {
      first_visit: first,
      referrer: document.referrer ? new URL(document.referrer).hostname : '',
    });
  }, []);

  const line = findLine(lineId);
  const auto = useAutoStation((line?.id ?? null) as LineId);
  const following = auto.status === 'on';
  const current = following && auto.station !== null ? auto.station : manual ?? undefined;
  const presence = useLinePresence(line?.id ?? null, { station: current });

  function pick(id: LineId, via: 'location' | 'manual' = 'manual', station?: number) {
    setLine(id);
    setLineId(id);
    setManual(station ?? null);
    setStation(station ?? null);
    setView('home');
    setChoices(null);
    setFindMsg(null);
    setJustAt(via === 'location' && station !== undefined ? station : null);
    track('line_picked', { line: id, via });
    if (via === 'location') auto.enable();
  }

  async function findMyLine() {
    setFinding(true);
    setFindMsg(null);
    setChoices(null);
    const r = await locateOnce();
    setFinding(false);
    if (!r.ok) {
      setFindMsg(
        r.reason === 'denied'
          ? 'Location is off for this site. Pick your line instead.'
          : 'Could not get your location. Pick your line instead.',
      );
      return;
    }
    const hits = nearestAcrossLines(r.lat, r.lng);
    if (hits.length === 0) setFindMsg('No metro station nearby. Pick your line instead.');
    else if (hits.length === 1) pick(hits[0].lineId, 'location', hits[0].station);
    else setChoices(hits);
  }

  function enter() {
    markSeen();
    setFirstVisit(false);
    setView('home');
    if (!getLine()) void findMyLine();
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

  if (view === 'intro') return <Intro onEnter={enter} />;

  if (view === 'pick') {
    return (
      <Screen
        title="Which line are you on?"
        back={{ label: 'Back', onClick: () => setView('home') }}
        right={<SoundToggle />}
      >
        <ul className={s.lines}>
          {LINES.map((l) => (
            <li key={l.id}>
              <button type="button" className={s.lineBtn} onClick={() => pick(l.id)} aria-label={l.name}>
                <LineBadge line={l} />
              </button>
            </li>
          ))}
        </ul>
      </Screen>
    );
  }

  const effectiveMode: PlayMode = !line && mode === 'line' ? 'host' : mode;
  const href = { host: '/host', line: '/line', solo: '/solo' }[effectiveMode];

  const lineLc = line ? line.name.toLowerCase() : '';
  let says: string;
  if (finding) says = 'finding your station...';
  else if (!line) says = "tell me your line and i'll show you who's around.";
  else if (!presence.configured) says = `you're on the ${lineLc}. the person next to you is one question away.`;
  else if (presence.total >= 3) says = `hey, ${presence.total} people are on the ${lineLc} right now. play a game and have a chat.`;
  else if (presence.total === 2) says = `hey, 1 other person is on the ${lineLc} right now. play a game and have a chat.`;
  else says = `you're the first one on the ${lineLc}. the person next to you counts too.`;

  const hereName = line && (current !== undefined || justAt !== null) ? line.stations[current ?? justAt!] : null;
  let geoNote: string | null = null;
  if (auto.status === 'denied') geoNote = 'Location is blocked for this site. Allow it in your browser settings.';
  else if (auto.status === 'unavailable') geoNote = 'Location is not available on this device.';
  else if (following && auto.station === null) geoNote = 'Not near a station on this line';

  return (
    <Screen title="Metro Meet" tagline="Don't be a stranger" right={<SoundToggle />} wide>
      <div className={s.cols}>
      <div className={s.left}>
      <DisplayPanel label={line ? `${line.name} route` : 'Metro Meet board'}>
        <div className={s.hero}>
          <LedText size="md">{line ? line.name : 'Metro Meet'}</LedText>
          <MascotSays>{says}</MascotSays>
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
          {line && presence.configured && (
            <LedCount value={presence.total} caption={`on ${line.name} right now`} />
          )}
        </div>
      </DisplayPanel>
      <div className={s.change}>
        {!line && (
          <Button variant="quiet" full={false} onClick={findMyLine} disabled={finding}>
            Find my line
          </Button>
        )}
        <Button variant="quiet" full={false} onClick={() => setView('pick')}>
          {line ? 'Change line' : 'Pick a line'}
        </Button>
      </div>
      {!line && findMsg && (
        <p className={s.note} role="status">
          {findMsg}
        </p>
      )}
      {choices && (
        <div className={s.choices}>
          <h2 className={s.ask}>
            You are at {findLine(choices[0].lineId)?.stations[choices[0].station]}. Which line?
          </h2>
          <ul className={s.lines}>
            {choices.map((h) => {
              const l = findLine(h.lineId)!;
              return (
                <li key={h.lineId}>
                  <button type="button" className={s.lineBtn} onClick={() => pick(h.lineId, 'location', h.station)} aria-label={l.name}>
                    <LineBadge line={l} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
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
      </div>
      <div className={s.right}>
      <ModePicker
        value={effectiveMode}
        onChange={changeMode}
        disabled={line ? undefined : { line: 'Pick a line first' }}
      />
      <BottomBar>
        <Button href={href}>Play</Button>
        <Button variant="quiet" href="/join">
          Have a code? Join a game
        </Button>
        <Button variant="quiet" onClick={() => setView('intro')}>
          What is this?
        </Button>
      </BottomBar>
      </div>
      </div>
    </Screen>
  );
}
