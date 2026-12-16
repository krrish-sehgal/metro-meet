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
  applyLineTheme(id);
}
export function isAdult(): boolean {
  return typeof window !== 'undefined' && read(ADULT) === '1';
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
