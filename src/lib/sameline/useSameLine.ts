'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import { track } from '@/lib/analytics';
import type { LineId } from '@/lib/lines';
import {
  ACK_MS, UP_MS, isAckMsg, isPairMsg, makeCode, normalizePeers, pairFor, shouldAccept,
  type Peer,
} from './pairing';

export interface Match { code: string; seat: 'a' | 'b' }

const COOLDOWN_MS = 15000;

/** Own channel `sameline:<lineId>`. Not the home-count channel. */
export function useSameLine(lineId: LineId, vid: string) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [ready, setReady] = useState(false);
  const [upUntil, setUpUntil] = useState<number | null>(null);
  const [station, setStationState] = useState<number | undefined>(undefined);
  const [match, setMatch] = useState<Match | null>(null);
  const [tick, setTick] = useState(0);

  const chRef = useRef<RealtimeChannel | null>(null);
  const sinceRef = useRef(Date.now());
  const peersRef = useRef<Peer[]>([]);
  const upRef = useRef(false);
  const matchRef = useRef<Match | null>(null);
  const stationRef = useRef<number | undefined>(undefined);
  const pending = useRef<{ partner: string; code: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const cooldown = useRef(new Map<string, number>());

  const upForGame = upUntil !== null;
  upRef.current = upForGame;
  matchRef.current = match;
  stationRef.current = station;

  const pushPresence = useCallback(() => {
    chRef.current?.track({
      vid,
      station: stationRef.current,
      upForGame: upRef.current,
      since: sinceRef.current,
    });
  }, [vid]);

  const startMatch = useCallback((code: string, seat: 'a' | 'b') => {
    if (pending.current) { clearTimeout(pending.current.timer); pending.current = null; }
    sinceRef.current = Date.now();
    setUpUntil(null);
    upRef.current = false;
    setMatch({ code, seat });
    matchRef.current = { code, seat };
    pushPresence();
    if (seat === 'a') track('same_line_paired', { line: lineId, room_id: code });
  }, [lineId, pushPresence]);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !vid) return;
    const ch = sb.channel(`sameline:${lineId}`, {
      config: { presence: { key: vid }, broadcast: { self: false } },
    });
    chRef.current = ch;

    const readPresence = () => {
      const state = ch.presenceState() as Record<string, unknown[]>;
      const raw = Object.values(state).flat();
      const next = normalizePeers(raw, Date.now());
      peersRef.current = next;
      setPeers(next);
      setReady(true);
    };

    ch.on('presence', { event: 'sync' }, readPresence);
    ch.on('broadcast', { event: 'msg' }, ({ payload }) => {
      if (isPairMsg(payload)) {
        if (!upRef.current || matchRef.current) return;
        if (!shouldAccept(payload, vid, peersRef.current)) return;
        ch.send({ type: 'broadcast', event: 'msg', payload: { type: 'pair_ack', a: payload.a, b: payload.b, code: payload.code } });
        startMatch(payload.code, 'b');
      } else if (isAckMsg(payload)) {
        const pend = pending.current;
        if (pend && payload.a === vid && payload.b === pend.partner && payload.code === pend.code) {
          startMatch(pend.code, 'a');
        }
      }
    });
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') pushPresence();
    });

    return () => {
      if (pending.current) { clearTimeout(pending.current.timer); pending.current = null; }
      chRef.current = null;
      ch.untrack();
      sb.removeChannel(ch);
    };
  }, [lineId, vid, pushPresence, startMatch]);

  // keep presence payload fresh
  useEffect(() => { pushPresence(); }, [upForGame, station, pushPresence]);

  // 20 minute expiry
  useEffect(() => {
    if (upUntil === null) return;
    const t = setTimeout(() => setUpUntil(null), Math.max(0, upUntil - Date.now()));
    return () => clearTimeout(t);
  }, [upUntil]);

  // host side of pairing
  useEffect(() => {
    if (!upForGame || match || pending.current) return;
    const now = Date.now();
    for (const [k, until] of cooldown.current) if (until <= now) cooldown.current.delete(k);
    const mine = pairFor(vid, peers, new Set(cooldown.current.keys()));
    if (!mine || !mine.host) return;
    const code = makeCode();
    const partner = mine.partner.vid;
    const timer = setTimeout(() => {
      if (pending.current?.code !== code) return;
      pending.current = null;
      cooldown.current.set(partner, Date.now() + COOLDOWN_MS);
      setTick((n) => n + 1);
    }, ACK_MS);
    pending.current = { partner, code, timer };
    chRef.current?.send({ type: 'broadcast', event: 'msg', payload: { type: 'pair', a: vid, b: partner, code } });
  }, [peers, upForGame, match, vid, tick]);

  const goUp = useCallback(() => {
    sinceRef.current = Date.now();
    setUpUntil(Date.now() + UP_MS);
    track('up_for_game_on', { line: lineId, shared_station: stationRef.current !== undefined });
  }, [lineId]);

  const stopUp = useCallback(() => {
    if (pending.current) { clearTimeout(pending.current.timer); pending.current = null; }
    setUpUntil(null);
  }, []);

  const setStation = useCallback((s: number | undefined) => setStationState(s), []);
  const clearMatch = useCallback(() => { setMatch(null); matchRef.current = null; }, []);

  const upCount = peers.filter((p) => p.upForGame).length;
  const byStation: Record<number, number> = {};
  for (const p of peers) if (p.station !== undefined) byStation[p.station] = (byStation[p.station] ?? 0) + 1;

  return {
    ready,
    total: Math.max(1, peers.length),
    upCount,
    byStation,
    upForGame,
    upUntil,
    station,
    match,
    goUp,
    stopUp,
    setStation,
    clearMatch,
  };
}
