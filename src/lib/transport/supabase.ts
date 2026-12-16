import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { getVisitorId } from '@/lib/visitor';
import { Emitter, newClientId, type Status, type Transport } from './types';

interface Presence {
  vid?: string;
}

/** Supabase Realtime: broadcast for messages, presence for peers. Channel `room:<code>`. */
export class SupabaseTransport implements Transport {
  private channel: RealtimeChannel;
  private cid = newClientId();
  private vid = getVisitorId();
  private msgs = new Emitter<[unknown, string]>();
  private peerSubs = new Emitter<[string[]]>();
  private statusSubs = new Emitter<[Status]>();
  private status: Status = 'connecting';
  private peers: string[] = [];
  private closed = false;

  constructor(code: string, sb: SupabaseClient) {
    this.channel = sb.channel(`room:${code}`, {
      config: { broadcast: { self: false, ack: false }, presence: { key: this.cid } },
    });
    this.channel
      .on('broadcast', { event: 'm' }, ({ payload }) => {
        const p = payload as { from?: string; vid?: string; msg?: unknown } | undefined;
        if (!p || p.from === this.cid) return;
        this.msgs.emit(p.msg, p.vid ?? '');
      })
      .on('presence', { event: 'sync' }, () => {
        const state = this.channel.presenceState<Presence>();
        this.peers = Object.entries(state)
          .filter(([key]) => key !== this.cid)
          .map(([, metas]) => metas[0]?.vid ?? '')
          .filter(Boolean);
        this.peerSubs.emit(this.peers);
      })
      .subscribe((s) => {
        if (this.closed) return;
        if (s === 'SUBSCRIBED') {
          this.channel.track({ vid: this.vid });
          this.setStatus('open');
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') {
          this.setStatus('lost');
        } else if (s === 'CLOSED') {
          this.setStatus('lost');
        }
      });
  }

  private setStatus(s: Status) {
    this.status = s;
    this.statusSubs.emit(s);
  }

  send(msg: unknown) {
    if (this.closed || this.status !== 'open') return;
    void this.channel.send({ type: 'broadcast', event: 'm', payload: { from: this.cid, vid: this.vid, msg } });
  }
  onMessage(cb: (msg: unknown, fromVid: string) => void) {
    return this.msgs.on(cb);
  }
  onPeers(cb: (vids: string[]) => void) {
    cb(this.peers);
    return this.peerSubs.on(cb);
  }
  onStatus(cb: (s: Status) => void) {
    cb(this.status);
    return this.statusSubs.on(cb);
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.setStatus('closed');
    void this.channel.untrack();
    void this.channel.unsubscribe();
    this.msgs.clear();
    this.peerSubs.clear();
    this.statusSubs.clear();
  }
}
