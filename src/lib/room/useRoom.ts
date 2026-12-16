'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Seat } from '@/games/types';
import { createTransport, type Status, type Transport } from '@/lib/transport';
import { initialRoom, roomReduce } from './reducer';
import type { RoomAction, RoomMsg, RoomState } from './types';

export interface UseRoom {
  room: RoomState;
  status: Status;
  /** Number of other devices in the room. */
  peers: number;
  /** Visitor ids of the other devices (used by Report). */
  peerVids: string[];
  /** `as` only matters in local (one-phone) mode. */
  dispatch(action: RoomAction, as?: Seat): void;
  timeLeftMs: number;
  goLocal(): void;
  /** True in one-phone mode, including after goLocal(). */
  local: boolean;
}

const newSeed = () => (Math.random() * 0xffffffff) >>> 0;

/** Host stamps seed and clock so the reducer stays pure. */
function stamp(action: RoomAction): RoomAction {
  if (action.type === 'start' || action.type === 'play_again') return { ...action, seed: newSeed(), now: Date.now() };
  if (action.type === 'tick') return { ...action, now: Date.now() };
  return action;
}

export function useRoom(opts: { code: string; seat: Seat; mode: 'remote' | 'local' }): UseRoom {
  const { code, seat, mode } = opts;
  const [forcedLocal, setForcedLocal] = useState(false);
  const local = mode === 'local' || forcedLocal;

  const [room, setRoom] = useState<RoomState>(() => initialRoom(mode === 'local'));
  const roomRef = useRef(room);
  const [status, setStatus] = useState<Status>(mode === 'local' ? 'open' : 'connecting');
  const [peerVids, setPeerVids] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const transportRef = useRef<Transport | null>(null);
  const epochRef = useRef(Math.random().toString(36).slice(2));
  const versionRef = useRef(0);
  const seenEpochRef = useRef<string | null>(null);
  const offsetRef = useRef(0); // host clock minus local clock

  const commit = useCallback((next: RoomState) => {
    roomRef.current = next;
    setRoom(next);
  }, []);

  const broadcast = useCallback(() => {
    transportRef.current?.send({
      k: 'snap',
      epoch: epochRef.current,
      v: versionRef.current,
      room: roomRef.current,
      hostNow: Date.now(),
    } satisfies RoomMsg);
  }, []);

  /** Host (or local) applies an action through the one reducer. */
  const applyAuthoritative = useCallback(
    (action: RoomAction, from: Seat) => {
      const next = roomReduce(roomRef.current, stamp(action), from);
      if (next === roomRef.current) return;
      commit(next);
      versionRef.current += 1;
      if (!local) broadcast();
    },
    [commit, broadcast, local],
  );

  useEffect(() => {
    if (local) {
      setStatus('open');
      setPeerVids([]);
      return;
    }
    const t = createTransport(code, 'remote');
    transportRef.current = t;
    let known = new Set<string>();

    const offStatus = t.onStatus((s) => {
      setStatus(s);
      if (s === 'open' && seat === 'b') t.send({ k: 'sync' } satisfies RoomMsg);
    });

    const offPeers = t.onPeers((vids) => {
      setPeerVids(vids);
      const fresh = vids.some((v) => !known.has(v));
      known = new Set(vids);
      if (seat === 'a') {
        if (vids.length > 0 && roomRef.current.phase === 'lobby') {
          applyAuthoritative({ type: 'ready' }, 'a');
        }
        if (fresh) broadcast();
      } else if (fresh) {
        t.send({ k: 'sync' } satisfies RoomMsg);
      }
    });

    const offMsg = t.onMessage((raw) => {
      const msg = raw as RoomMsg;
      if (!msg || typeof msg !== 'object') return;
      if (seat === 'a') {
        if (msg.k === 'act' && (msg.seat === 'a' || msg.seat === 'b')) {
          // The sender is always the guest; never let it act as the host.
          applyAuthoritative(msg.action, 'b');
        } else if (msg.k === 'sync') {
          broadcast();
        }
      } else if (msg.k === 'snap') {
        const fresh = seenEpochRef.current !== msg.epoch || msg.v > versionRef.current;
        if (!fresh) return;
        seenEpochRef.current = msg.epoch;
        versionRef.current = msg.v;
        offsetRef.current = msg.hostNow - Date.now();
        commit(msg.room);
      }
    });

    return () => {
      offStatus();
      offPeers();
      offMsg();
      t.close();
      transportRef.current = null;
    };
  }, [code, seat, local, applyAuthoritative, broadcast, commit]);

  const dispatch = useCallback(
    (action: RoomAction, as?: Seat) => {
      if (local) {
        applyAuthoritative(action, as ?? 'a');
      } else if (seat === 'a') {
        applyAuthoritative(action, 'a');
      } else {
        transportRef.current?.send({ k: 'act', action, seat: 'b' } satisfies RoomMsg);
      }
    },
    [local, seat, applyAuthoritative],
  );

  // Clock tick: drives the countdown and lets the host end the game on time.
  const playing = room.phase === 'playing';
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    setNow(Date.now());
    return () => clearInterval(id);
  }, [playing]);

  const hostClockOffset = local || seat === 'a' ? 0 : offsetRef.current;
  const timeLeftMs =
    playing && room.endsAt != null ? Math.max(0, room.endsAt - (now + hostClockOffset)) : 0;

  useEffect(() => {
    if (playing && room.endsAt != null && timeLeftMs <= 0 && (local || seat === 'a')) {
      applyAuthoritative({ type: 'tick' }, 'a');
    }
  }, [playing, room.endsAt, timeLeftMs, local, seat, applyAuthoritative]);

  const goLocal = useCallback(() => {
    if (local) return;
    const cur = roomRef.current;
    // Re-express the end time in this device's clock; skip the lobby.
    const endsAt = cur.endsAt != null ? cur.endsAt - (seat === 'a' ? 0 : offsetRef.current) : null;
    commit({ ...cur, endsAt, phase: cur.phase === 'lobby' ? 'picking' : cur.phase });
    setForcedLocal(true);
  }, [local, seat, commit]);

  return { room, status, peers: peerVids.length, peerVids, dispatch, timeLeftMs, goLocal, local };
}
