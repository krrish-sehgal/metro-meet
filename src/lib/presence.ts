'use client';

import { useEffect, useMemo, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabase } from './supabase';
import { getVisitorId } from './visitor';
import type { LineId } from './lines';

export interface PresencePeer {
  vid: string;
  station?: number;
  upForGame: boolean;
}

export interface LinePresence {
  configured: boolean;
  total: number;
  upForGame: number;
  byStation: Record<number, number>;
  peers: PresencePeer[];
}

const EMPTY: LinePresence = { configured: false, total: 0, upForGame: 0, byStation: {}, peers: [] };

export function useLinePresence(
  lineId: LineId | string | null | undefined,
  me?: { station?: number; upForGame?: boolean },
): LinePresence {
  const [state, setState] = useState<LinePresence>(EMPTY);
  const station = me?.station;
  const upForGame = me?.upForGame ?? false;
  const configured = useMemo(() => getSupabase() !== null, []);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !lineId) {
      setState(EMPTY);
      return;
    }
    const vid = getVisitorId();
    let channel: RealtimeChannel | null = null;
    try {
      channel = sb.channel(`line:${lineId}`, { config: { presence: { key: vid } } });
      const ch = channel;
      const sync = () => {
        const raw = ch.presenceState() as Record<string, { station?: number; upForGame?: boolean }[]>;
        const peers: PresencePeer[] = Object.entries(raw).map(([key, metas]) => {
          const m = metas[metas.length - 1] ?? {};
          return { vid: key, station: m.station, upForGame: !!m.upForGame };
        });
        const byStation: Record<number, number> = {};
        for (const p of peers) {
          if (typeof p.station === 'number') byStation[p.station] = (byStation[p.station] ?? 0) + 1;
        }
        setState({
          configured: true,
          total: peers.length,
          upForGame: peers.filter((p) => p.upForGame).length,
          byStation,
          peers,
        });
      };
      ch.on('presence', { event: 'sync' }, sync).subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void ch.track({ vid, station, upForGame }).catch(() => {});
        }
      });
    } catch {
      setState(EMPTY);
    }
    return () => {
      try {
        if (channel) void sb.removeChannel(channel);
      } catch {
        /* ignore */
      }
    };
  }, [lineId, station, upForGame]);

  if (!configured) return EMPTY;
  return { ...state, configured: true };
}
