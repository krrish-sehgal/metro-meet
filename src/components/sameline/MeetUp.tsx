'use client';

import { useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { getStation } from '@/lib/prefs';
import { getSupabase } from '@/lib/supabase';
import { getVisitorId } from '@/lib/visitor';
import { track } from '@/lib/analytics';
import { getLine as lookupLine, type LineId } from '@/lib/lines';
import { SAFETY_LINE, cleanPlatform, suggestStation, type Direction } from '@/lib/sameline/meetup';
import styles from './MeetUp.module.css';

interface Share {
  vid: string;
  answer?: 'yes' | 'no';
  station?: number;
  platform?: string;
  dir?: Direction;
  done?: boolean;
}

interface Props {
  code: string;
  lineId: LineId;
  initialStation?: number;
  initialDir?: Direction;
}

export function MeetUp({ code, lineId, initialStation, initialDir }: Props) {
  const line = lookupLine(lineId);
  const [vid, setVid] = useState('');
  const [me, setMe] = useState<Share>({ vid: '', dir: initialDir, station: initialStation });
  const [other, setOther] = useState<Share | null>(null);
  const [station, setStation] = useState<number | ''>(initialStation ?? getStation() ?? '');
  const [platform, setPlatform] = useState('');
  const chRef = useRef<RealtimeChannel | null>(null);
  const meRef = useRef(me);
  meRef.current = me;

  useEffect(() => { setVid(getVisitorId()); }, []);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !vid) return;
    const ch = sb.channel(`meet:${code}`, { config: { presence: { key: vid } } });
    chRef.current = ch;
    ch.on('presence', { event: 'sync' }, () => {
      const all = Object.values(ch.presenceState() as Record<string, unknown[]>).flat() as unknown as Share[];
      setOther(all.find((s) => s && s.vid && s.vid !== vid) ?? null);
    });
    ch.subscribe((st) => { if (st === 'SUBSCRIBED') ch.track({ ...meRef.current, vid }); });
    return () => { chRef.current = null; ch.untrack(); sb.removeChannel(ch); };
  }, [code, vid]);

  function update(patch: Partial<Share>) {
    const next = { ...meRef.current, ...patch, vid };
    meRef.current = next;
    setMe(next);
    chRef.current?.track(next);
  }

  function answer(a: 'yes' | 'no') {
    track('meetup_answer', { answer: a, room_id: code });
    update({ answer: a });
  }

  function confirm() {
    if (station === '') return;
    update({ station, platform: cleanPlatform(platform) || undefined, done: true });
  }

  const bothDone = me.done && other?.done;
  const confirmedTracked = useRef(false);
  useEffect(() => {
    if (bothDone && !confirmedTracked.current) {
      confirmedTracked.current = true;
      track('meetup_confirmed', { line: lineId, room_id: code });
    }
  }, [bothDone, lineId, code]);

  if (!line) return null;

  if (!me.answer) {
    return (
      <Card className={styles.card}>
        <h2 className={styles.title}>Want to meet up and ride together?</h2>
        <p className={styles.body}>Only if you both say yes. Nobody sees a no.</p>
        <div className={styles.row}>
          <Button onClick={() => answer('yes')}>Yes</Button>
          <Button variant="secondary" onClick={() => answer('no')}>No</Button>
        </div>
      </Card>
    );
  }

  if (me.answer === 'no' || other?.answer === 'no') {
    return (
      <Card className={styles.card}>
        <h2 className={styles.title}>Not this time</h2>
        <p className={styles.body}>No problem. Enjoy the ride.</p>
      </Card>
    );
  }

  if (!other?.answer) {
    return (
      <Card className={styles.card}>
        <h2 className={styles.title}>Waiting for the other person</h2>
        <p className={styles.body}>We will only go ahead if they say yes too.</p>
      </Card>
    );
  }

  if (!me.done) {
    return (
      <Card className={styles.card}>
        <h2 className={styles.title}>You both said yes</h2>
        <label className={styles.field}>
          <span>Which station are you at</span>
          <select
            className={styles.input}
            value={station}
            onChange={(e) => setStation(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">Pick a station</option>
            {line.stations.map((s, i) => <option key={s + i} value={i}>{s}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>Platform number (optional)</span>
          <input
            className={styles.input}
            inputMode="numeric"
            maxLength={4}
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          />
        </label>
        <Button onClick={confirm} disabled={station === ''}>Share with them</Button>
      </Card>
    );
  }

  if (!bothDone) {
    return (
      <Card className={styles.card}>
        <h2 className={styles.title}>Waiting for their station</h2>
      </Card>
    );
  }

  const dir: Direction = me.dir ?? other?.dir ?? 'end';
  const a = me.station as number;
  const b = other!.station as number;
  const target = suggestStation(a, b, dir);
  const theirPlatform = other!.platform;
  const myPlatform = me.platform;
  const platformAtTarget = target === b ? theirPlatform : myPlatform;
  const who = target === a && target === b ? 'You are both at' : 'Meet at';

  return (
    <Card className={styles.card}>
      <h2 className={styles.title}>{who} {line.stations[target]}</h2>
      <p className={styles.body}>
        {platformAtTarget
          ? `Go to platform ${platformAtTarget}.`
          : 'Go to the platform for your direction.'}
      </p>
      <p className={styles.body}>
        You: {line.stations[a]}{myPlatform ? `, platform ${myPlatform}` : ''}.
        {' '}Them: {line.stations[b]}{theirPlatform ? `, platform ${theirPlatform}` : ''}.
      </p>
      <p className={styles.body}>Use the chat to find each other.</p>
      <p className={styles.safety}>{SAFETY_LINE}</p>
    </Card>
  );
}
