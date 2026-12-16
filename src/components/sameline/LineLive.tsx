'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedCount } from '@/components/LedCount';
import { LineBadge } from '@/components/LineBadge';
import { RouteStrip } from '@/components/RouteStrip';
import { Screen } from '@/components/Screen';
import { Timer } from '@/components/Timer';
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
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!s.upForGame) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [s.upForGame]);

  if (s.match) {
    return (
      <RoomScreen
        code={s.match.code}
        seat={s.match.seat}
        mode="remote"
        lineId={line.id}
        onLeave={s.clearMatch}
        endExtra={<MeetUp code={s.match.code} lineId={line.id} initialStation={s.station} initialDir={dir} />}
      />
    );
  }

  const first = line.stations[0];
  const last = line.stations[line.stations.length - 1];
  const leave = () => { s.stopUp(); s.setStation(undefined); router.push('/'); };

  return (
    <Screen title="Same line" right={<LineBadge line={line} size="sm" />}>
      <DisplayPanel label={`${line.name} live`} className={styles.hero}>
        <RouteStrip line={line} byStation={s.byStation} current={s.station} onPick={(i) => s.setStation(i)} />
        <div className={styles.counts}>
          <LedCount value={s.total} caption={`on ${line.name}`} />
          <LedCount value={s.upCount} caption="up for a game" />
        </div>
      </DisplayPanel>

      {s.upForGame && s.upUntil ? (
        <Card className={styles.card}>
          <h2 className={styles.h}>Looking for someone</h2>
          <p className={styles.p}>
            {s.upCount > 1
              ? 'Someone else is up. Matching now.'
              : "You're the only one up right now. Keep this page open."}
          </p>
          <DisplayPanel label="Time left"><Timer ms={Math.max(0, s.upUntil - now)} /></DisplayPanel>
        </Card>
      ) : (
        <Card className={styles.card}>
          <h2 className={styles.h}>Where are you?</h2>
          <p className={styles.p}>Optional. Tap a station above or pick one. Others only see a dot.</p>
          <select
            className={styles.input}
            value={s.station ?? ''}
            onChange={(e) => s.setStation(e.target.value === '' ? undefined : Number(e.target.value))}
            aria-label="Your station"
          >
            <option value="">Don&apos;t share a station</option>
            {line.stations.map((n, i) => <option key={n + i} value={i}>{n}</option>)}
          </select>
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
