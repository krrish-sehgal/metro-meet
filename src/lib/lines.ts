import data from '@/content/stations.json';

export type LineId =
  | 'red' | 'yellow' | 'blue' | 'green' | 'violet'
  | 'pink' | 'magenta' | 'grey' | 'aqua' | 'airport';

export interface Branch { name: string; from: string; stations: string[] }

export interface Line {
  id: LineId;
  name: string;
  color: string;
  /** readable text colour on top of `color` */
  ink: string;
  /** main-line stations in order. presence `station` indexes this array. */
  stations: string[];
  branches: Branch[];
}

const DARK = '#14181F';
const WHITE = '#FFFFFF';

const META: { id: LineId; name: string; color: string; ink: string }[] = [
  { id: 'red', name: 'Red Line', color: '#E5252A', ink: WHITE },
  { id: 'yellow', name: 'Yellow Line', color: '#FFCB05', ink: DARK },
  { id: 'blue', name: 'Blue Line', color: '#0072CE', ink: WHITE },
  { id: 'green', name: 'Green Line', color: '#2DB34A', ink: DARK },
  { id: 'violet', name: 'Violet Line', color: '#7B3FA0', ink: WHITE },
  { id: 'pink', name: 'Pink Line', color: '#F277A5', ink: DARK },
  { id: 'magenta', name: 'Magenta Line', color: '#C2187B', ink: WHITE },
  { id: 'grey', name: 'Grey Line', color: '#8A8D8F', ink: DARK },
  { id: 'aqua', name: 'Aqua Line (Noida)', color: '#00B5C9', ink: DARK },
  { id: 'airport', name: 'Airport Express', color: '#F58220', ink: DARK },
];

const stationData = data as {
  stations: Record<string, string[]>;
  branches: Record<string, Branch[]>;
};

export const LINES: Line[] = META.map((m) => ({
  ...m,
  stations: stationData.stations[m.id],
  branches: stationData.branches[m.id] ?? [],
}));

export function getLine(id: string | null | undefined): Line | undefined {
  return LINES.find((l) => l.id === id);
}

/** Sets --line / --line-ink on <html>. Pass undefined to reset to the ink default. */
export function applyLineTheme(line?: Line) {
  const root = document.documentElement;
  if (!line) {
    root.style.removeProperty('--line');
    root.style.removeProperty('--line-ink');
    return;
  }
  root.style.setProperty('--line', line.color);
  root.style.setProperty('--line-ink', line.ink);
}
