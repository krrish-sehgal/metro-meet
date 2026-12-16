export interface Peer {
  vid: string;
  upForGame: boolean;
  since: number;
  station?: number;
}

export type PairMsg = { type: 'pair'; a: string; b: string; code: string };
export type PairAckMsg = { type: 'pair_ack'; a: string; b: string; code: string };

/** How long someone stays up for a game. */
export const UP_MS = 20 * 60 * 1000;
/** Host waits this long for an ack before going back to the pool. */
export const ACK_MS = 6000;

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeCode(rand: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)];
  return s;
}

/** Drop malformed entries, dedupe by vid (earliest `since` wins), and expire stale up-for-game flags. */
export function normalizePeers(raw: unknown[], now: number): Peer[] {
  const byVid = new Map<string, Peer>();
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const p = r as Record<string, unknown>;
    if (typeof p.vid !== 'string' || !p.vid) continue;
    const since = typeof p.since === 'number' && isFinite(p.since) ? p.since : now;
    const fresh = now - since < UP_MS;
    const peer: Peer = {
      vid: p.vid,
      upForGame: p.upForGame === true && fresh,
      since,
      station: typeof p.station === 'number' ? p.station : undefined,
    };
    const prev = byVid.get(peer.vid);
    if (!prev || peer.since < prev.since) byVid.set(peer.vid, peer);
  }
  return [...byVid.values()];
}

export function comparePeers(x: Peer, y: Peer): number {
  if (x.since !== y.since) return x.since - y.since;
  return x.vid < y.vid ? -1 : x.vid > y.vid ? 1 : 0;
}

/** Up-for-game peers that are not excluded, in the order everyone agrees on. */
export function orderPool(peers: Peer[], excluded: ReadonlySet<string> = new Set()): Peer[] {
  return peers.filter((p) => p.upForGame && !excluded.has(p.vid)).sort(comparePeers);
}

/** 1st with 2nd, 3rd with 4th. The earlier of each pair is the host. */
export function pairOff(pool: Peer[]): [Peer, Peer][] {
  const out: [Peer, Peer][] = [];
  for (let i = 0; i + 1 < pool.length; i += 2) out.push([pool[i], pool[i + 1]]);
  return out;
}

export interface MyPair {
  partner: Peer;
  host: boolean;
}

export function pairFor(
  myVid: string,
  peers: Peer[],
  excluded: ReadonlySet<string> = new Set(),
): MyPair | null {
  for (const [first, second] of pairOff(orderPool(peers, excluded))) {
    if (first.vid === myVid) return { partner: second, host: true };
    if (second.vid === myVid) return { partner: first, host: false };
  }
  return null;
}

export function isPairMsg(m: unknown): m is PairMsg {
  const x = m as PairMsg;
  return !!x && x.type === 'pair' && typeof x.a === 'string' && typeof x.b === 'string' && typeof x.code === 'string';
}

export function isAckMsg(m: unknown): m is PairAckMsg {
  const x = m as PairAckMsg;
  return !!x && x.type === 'pair_ack' && typeof x.a === 'string' && typeof x.b === 'string' && typeof x.code === 'string';
}

/** Guest side: accept only a pair message that names me with the partner I expect. */
export function shouldAccept(msg: PairMsg, myVid: string, peers: Peer[]): boolean {
  if (msg.b !== myVid || msg.a === myVid) return false;
  const mine = pairFor(myVid, peers);
  return !!mine && !mine.host && mine.partner.vid === msg.a;
}
