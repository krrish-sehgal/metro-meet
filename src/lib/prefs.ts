import { getLine as findLine, type LineId } from './lines';

const LINE = 'mm_line';
const ADULT = 'mm_adult';

function read(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function write(k: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
}

export function getLine(): LineId | null {
  if (typeof window === 'undefined') return null;
  return findLine(read(LINE))?.id ?? null;
}
export function setLine(id: LineId | null): void {
  write(LINE, id);
  if (id) write(SKIP, null);
  applyLineTheme(id);
}
const SKIP = 'mm_line_skipped';
const MODE = 'mm_mode';
const STATION = 'mm_station';

export type PlayModeId = 'host' | 'line' | 'solo';

/** True when the user chose "Skip for now" on the line picker. */
export function isLineSkipped(): boolean {
  return typeof window !== 'undefined' && read(SKIP) === '1';
}
export function setLineSkipped(yes: boolean): void {
  write(SKIP, yes ? '1' : null);
  if (yes) setLine(null);
}
export function getMode(): PlayModeId {
  const v = typeof window === 'undefined' ? null : read(MODE);
  return v === 'line' || v === 'solo' || v === 'host' ? v : 'host';
}
export function setMode(m: PlayModeId): void {
  write(MODE, m);
}
/** Manually chosen station index on the saved line, or null. */
export function getStation(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = read(STATION);
  if (!raw) return null;
  const [id, idx] = raw.split(':');
  const n = Number(idx);
  if (id !== getLine() || !Number.isInteger(n) || n < 0) return null;
  return n;
}
export function setStation(index: number | null): void {
  const line = getLine();
  write(STATION, index === null || !line ? null : `${line}:${index}`);
}
/** The 18+ gate was removed from the UI, so this is always true. */
export function isAdult(): boolean {
  return true;
}
const SEEN = 'mm_seen';
export function isFirstVisit(): boolean {
  return typeof window === 'undefined' ? false : read(SEEN) !== '1';
}
export function markSeen(): void {
  write(SEEN, '1');
}
export function setAdult(yes: boolean): void {
  write(ADULT, yes ? '1' : null);
}

/** Sets --line / --line-ink on <html>. null resets to the ink default. */
export function applyLineTheme(id: LineId | null): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const line = findLine(id);
  if (!line) {
    root.style.removeProperty('--line');
    root.style.removeProperty('--line-ink');
    return;
  }
  root.style.setProperty('--line', line.color);
  root.style.setProperty('--line-ink', line.ink);
}
