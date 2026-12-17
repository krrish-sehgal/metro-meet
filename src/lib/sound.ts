/**
 * Tiny WebAudio chip synth. On by default, remembered in localStorage, never throws.
 * The AudioContext is created and resumed on the first user gesture.
 */
export type BlipKind =
  | 'tap' | 'select' | 'reveal' | 'win' | 'lose' | 'join' | 'message' | 'start' | 'tick';

const KEY = 'mm_sound';
const MASTER = 0.15;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let on: boolean | null = null;
const listeners = new Set<(on: boolean) => void>();

export function isSoundOn(): boolean {
  if (on !== null) return on;
  try {
    on = localStorage.getItem(KEY) !== '0';
  } catch {
    on = true;
  }
  return on;
}

export function setSoundOn(next: boolean): void {
  on = next;
  try {
    localStorage.setItem(KEY, next ? '1' : '0');
  } catch {
    /* ignore */
  }
  listeners.forEach((cb) => {
    try {
      cb(next);
    } catch {
      /* ignore */
    }
  });
}

export function onSoundChange(cb: (on: boolean) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// unlock audio on the first tap or key press
if (typeof window !== 'undefined') {
  const unlock = () => {
    audio();
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

type Note = { f: number; at: number; d: number; w?: OscillatorType; v?: number };

const SOUNDS: Record<BlipKind, Note[]> = {
  tap: [{ f: 660, at: 0, d: 0.05, w: 'square', v: 0.5 }],
  select: [
    { f: 523, at: 0, d: 0.05, w: 'triangle' },
    { f: 784, at: 0.05, d: 0.08, w: 'triangle' },
  ],
  reveal: [
    { f: 392, at: 0, d: 0.08, w: 'square', v: 0.6 },
    { f: 587, at: 0.08, d: 0.12, w: 'square', v: 0.6 },
  ],
  win: [
    { f: 523, at: 0, d: 0.07, w: 'square', v: 0.6 },
    { f: 659, at: 0.07, d: 0.07, w: 'square', v: 0.6 },
    { f: 784, at: 0.14, d: 0.07, w: 'square', v: 0.6 },
    { f: 1047, at: 0.21, d: 0.18, w: 'square', v: 0.6 },
  ],
  lose: [
    { f: 392, at: 0, d: 0.1, w: 'triangle' },
    { f: 262, at: 0.1, d: 0.15, w: 'triangle' },
  ],
  join: [
    { f: 784, at: 0, d: 0.08, w: 'triangle' },
    { f: 1175, at: 0.09, d: 0.16, w: 'triangle' },
  ],
  message: [
    { f: 988, at: 0, d: 0.04, w: 'triangle', v: 0.6 },
    { f: 988, at: 0.07, d: 0.05, w: 'triangle', v: 0.6 },
  ],
  start: [
    { f: 440, at: 0, d: 0.07, w: 'square', v: 0.6 },
    { f: 440, at: 0.09, d: 0.07, w: 'square', v: 0.6 },
    { f: 880, at: 0.18, d: 0.12, w: 'square', v: 0.6 },
  ],
  tick: [{ f: 1200, at: 0, d: 0.03, w: 'square', v: 0.35 }],
};

export function blip(kind: BlipKind): void {
  if (typeof window === 'undefined' || !isSoundOn()) return;
  try {
    const c = audio();
    const notes = SOUNDS[kind];
    if (!c || !master || !notes) return;
    const now = c.currentTime;
    for (const n of notes) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = n.w ?? 'square';
      osc.frequency.value = n.f;
      const t0 = now + n.at;
      const peak = n.v ?? 1;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.d);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + n.d + 0.02);
    }
  } catch {
    /* audio is optional */
  }
}
