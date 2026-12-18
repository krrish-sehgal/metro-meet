'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedCount, shownCount } from '@/components/LedCount';
import { LineBadge } from '@/components/LineBadge';
import { RouteStrip } from '@/components/RouteStrip';
import { Screen } from '@/components/Screen';
import { Mascot } from '@/components/Mascot';
import { useAutoStation } from '@/lib/geo';
import { getStation, setStation as saveStation } from '@/lib/prefs';
import { RoomScreen } from '@/components/room/RoomScreen';
import { MeetUp } from './MeetUp';
import { useSameLine } from '@/lib/sameline/useSameLine';
import type { Direction } from '@/lib/sameline/meetup';
import type { Line } from '@/lib/lines';
import styles from './LineLive.module.css';

export function LineLive({ line, vid }: { line: Line; vid: string }) {
  const router = useRouter();
  const s = useSameLine(line.id, vid);
  const [dir, setDir] = useState<Direction | undefined>(undefined);
  const geo = useAutoStation(line.id);
  const [manual, setManual] = useState<number | undefined>(() => getStation() ?? undefined);
  const [changing, setChanging] = useState(false);
  const auto = geo.status === 'on' && geo.station !== null;
  const myStation: number | undefined = auto ? (geo.station as number) : manual;

  const { setStation: pushStation } = s;
  useEffect(() => { pushStation(myStation); }, [myStation, pushStation]);

  const pickStation = (i: number | undefined) => {
    setManual(i);
    saveStation(i ?? null);
  };

  if (s.match) {
    return (
      <RoomScreen
        code={s.match.code}
        seat={s.match.seat}
        mode="remote"
        lineId={line.id}
        onLeave={s.clearMatch}
        endExtra={<MeetUp code={s.match.code} lineId={line.id} initialStation={myStation} initialDir={dir} />}
      />
    );
  }

  const first = line.stations[0];
  const last = line.stations[line.stations.length - 1];
  const leave = () => { s.stopUp(); s.setStation(undefined); router.push('/'); };
  const alone = s.upCount <= 1;
  const skipActions = (
    <>
      <Button variant="secondary" href="/solo">Play on one phone instead</Button>
      <Button variant="secondary" href="/host">Play with someone next to me</Button>
    </>
  );

  return (
    <Screen title="Same line" right={<LineBadge line={line} size="sm" />}>
      <DisplayPanel label={`${line.name} live`} className={styles.hero}>
        <RouteStrip line={line} byStation={s.byStation} current={myStation} onPick={(i) => { if (!auto) pickStation(i); }} />
        <div className={styles.counts}>
          <LedCount value={shownCount(s.total)} caption={`people on ${line.name}`} />
          <LedCount value={s.upCount} caption="up for a game" />
        </div>
      </DisplayPanel>

      <Card className={styles.card}>
        <div className={styles.mascot}>
          <Mascot mood={s.upForGame ? (alone ? 'idle' : 'hop') : 'play'} size={72} />
        </div>
        {s.upForGame ? (
          alone ? (
            <>
              <h2 className={styles.h}>Nobody else on {line.name} yet. You are first.</h2>
              <p className={styles.p}>Keep this page open and we match you when someone joins. Or play another way.</p>
              <Button variant="secondary" onClick={() => undefined}>Keep waiting</Button>
              {skipActions}
            </>
          ) : (
            <>
              <h2 className={styles.h}>Someone else is up</h2>
              <p className={styles.p}>Matching you now.</p>
            </>
          )
        ) : (
          <>
            <h2 className={styles.h}>Find someone on this line</h2>
            <p className={styles.p}>We match you with another person who is up for a game.</p>
            {s.total <= 1 && (
              <div className={styles.skip}>
                <p className={styles.p}>Skip, play another way</p>
                <Button variant="quiet" href="/solo">Play on one phone</Button>
                <Button variant="quiet" href="/host">Play with someone next to me</Button>
              </div>
            )}
          </>
        )}
      </Card>

      {!s.upForGame && (
        <Card className={styles.card}>
          <h2 className={styles.h}>Where are you?</h2>
          {myStation !== undefined && !changing ? (
            <>
              <p className={styles.p}>You are at {line.stations[myStation]}</p>
              {!auto && <Button variant="quiet" onClick={() => setChanging(true)}>Change station</Button>}
              {auto && <Button variant="quiet" onClick={geo.disable}>Stop following me</Button>}
            </>
          ) : (
            <>
              <p className={styles.p}>Optional. Tap a station above or pick one. Others only see a dot.</p>
              <select
                className={styles.input}
                value={manual ?? ''}
                onChange={(e) => { pickStation(e.target.value === '' ? undefined : Number(e.target.value)); setChanging(false); }}
                aria-label="Your station"
              >
                <option value="">Don&apos;t share a station</option>
                {line.stations.map((n, i) => <option key={n + i} value={i}>{n}</option>)}
              </select>
            </>
          )}
          {geo.supported && !auto && (
            <>
              <Button variant="quiet" onClick={geo.enable} disabled={geo.status === 'asking'}>Follow my station</Button>
              <p className={styles.p}>
                {geo.status === 'denied'
                  ? 'Location is blocked in your browser settings.'
                  : 'Your location stays on this phone. Only the station is shared.'}
              </p>
            </>
          )}
          <h2 className={styles.h}>Which way are you going?</h2>
          <ChoiceGrid
            columns={1}
            selected={dir}
            onPick={(id) => setDir(id as Direction)}
            options={[
              { id: 'start', label: `Towards ${first}` },
              { id: 'end', label: `Towards ${last}` },
            ]}
          />
        </Card>
      )}

      <BottomBar>
        {s.upForGame ? (
          <Button variant="secondary" onClick={s.stopUp}>Stop</Button>
        ) : (
          <Button onClick={s.goUp}>I&apos;m up for a game</Button>
        )}
        <Button variant="quiet" onClick={leave}>Leave</Button>
      </BottomBar>
    </Screen>
  );
}
