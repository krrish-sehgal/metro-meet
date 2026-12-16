import { getVisitorId } from '@/lib/visitor';
import { Emitter, type Status, type Transport } from './types';

/** One phone: messages loop straight back to this device. Never touches the network. */
export class LocalTransport implements Transport {
  private msgs = new Emitter<[unknown, string]>();
  private closed = false;
  private vid = getVisitorId();

  send(msg: unknown) {
    if (this.closed) return;
    queueMicrotask(() => {
      if (!this.closed) this.msgs.emit(msg, this.vid);
    });
  }
  onMessage(cb: (msg: unknown, fromVid: string) => void) {
    return this.msgs.on(cb);
  }
  onPeers(cb: (vids: string[]) => void) {
    cb([]);
    return () => {};
  }
  onStatus(cb: (s: Status) => void) {
    cb(this.closed ? 'closed' : 'open');
    return () => {};
  }
  close() {
    this.closed = true;
    this.msgs.clear();
  }
}
