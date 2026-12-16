import { getVisitorId } from '@/lib/visitor';
import { Emitter, newClientId, type Status, type Transport } from './types';

type Wire =
  | { t: 'hello'; cid: string; vid: string; reply?: boolean }
  | { t: 'bye'; cid: string }
  | { t: 'msg'; cid: string; vid: string; msg: unknown };

/**
 * Demo transport: BroadcastChannel between tabs of the same browser.
 * Used when Supabase is not configured. Peers are discovered with hello/bye.
 */
export class TabTransport implements Transport {
  private bc: BroadcastChannel | null;
  private cid = newClientId();
  private vid = getVisitorId();
  private peers = new Map<string, string>(); // cid -> vid
  private msgs = new Emitter<[unknown, string]>();
  private peerSubs = new Emitter<[string[]]>();
  private status: Status = 'connecting';
  private statusSubs = new Emitter<[Status]>();
  private onHide = () => this.close();

  constructor(code: string) {
    this.bc = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(`mm-room-${code}`);
    if (!this.bc) {
      this.setStatus('lost');
      return;
    }
    this.bc.onmessage = (e: MessageEvent<Wire>) => this.handle(e.data);
    if (typeof window !== 'undefined') window.addEventListener('pagehide', this.onHide);
    this.post({ t: 'hello', cid: this.cid, vid: this.vid });
    this.setStatus('open');
  }

  private post(w: Wire) {
    try {
      this.bc?.postMessage(w);
    } catch {
      /* channel closed */
    }
  }
  private setStatus(s: Status) {
    this.status = s;
    this.statusSubs.emit(s);
  }
  private emitPeers() {
    this.peerSubs.emit([...this.peers.values()]);
  }
  private handle(w: Wire) {
    if (!w || w.cid === this.cid) return;
    if (w.t === 'hello') {
      const known = this.peers.has(w.cid);
      this.peers.set(w.cid, w.vid);
      if (!known) {
        this.emitPeers();
        if (!w.reply) this.post({ t: 'hello', cid: this.cid, vid: this.vid, reply: true });
      }
    } else if (w.t === 'bye') {
      if (this.peers.delete(w.cid)) this.emitPeers();
    } else if (w.t === 'msg') {
      if (!this.peers.has(w.cid)) {
        this.peers.set(w.cid, w.vid);
        this.emitPeers();
      }
      this.msgs.emit(w.msg, w.vid);
    }
  }

  send(msg: unknown) {
    if (this.status !== 'open') return;
    this.post({ t: 'msg', cid: this.cid, vid: this.vid, msg });
  }
  onMessage(cb: (msg: unknown, fromVid: string) => void) {
    return this.msgs.on(cb);
  }
  onPeers(cb: (vids: string[]) => void) {
    cb([...this.peers.values()]);
    return this.peerSubs.on(cb);
  }
  onStatus(cb: (s: Status) => void) {
    cb(this.status);
    return this.statusSubs.on(cb);
  }
  close() {
    if (this.status === 'closed') return;
    this.post({ t: 'bye', cid: this.cid });
    if (typeof window !== 'undefined') window.removeEventListener('pagehide', this.onHide);
    this.bc?.close();
    this.bc = null;
    this.setStatus('closed');
    this.msgs.clear();
    this.peerSubs.clear();
    this.statusSubs.clear();
  }
}
