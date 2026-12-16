export type Status = 'connecting' | 'open' | 'lost' | 'closed';

export interface Transport {
  send(msg: unknown): void;
  /** `fromVid` is the sender's visitor id. */
  onMessage(cb: (msg: unknown, fromVid: string) => void): () => void;
  /** Visitor ids of the OTHER devices in the room. Called with the current value on subscribe. */
  onPeers(cb: (vids: string[]) => void): () => void;
  /** Called with the current status on subscribe. */
  onStatus(cb: (s: Status) => void): () => void;
  close(): void;
}

/** Small helper shared by the transports. */
export class Emitter<T extends unknown[]> {
  private subs = new Set<(...a: T) => void>();
  on(cb: (...a: T) => void): () => void {
    this.subs.add(cb);
    return () => this.subs.delete(cb);
  }
  emit(...a: T) {
    this.subs.forEach((cb) => cb(...a));
  }
  clear() {
    this.subs.clear();
  }
}

export const newClientId = (): string =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
