import { describe, expect, it } from 'vitest';
import coords from '@/content/station-coords.json';
import { LINES, getLine } from '@/lib/lines';
import { nearestAcrossLines, nearestStation } from '@/lib/geo';

const at = (line: string, name: string) => {
  const i = getLine(line)!.stations.indexOf(name);
  expect(i).toBeGreaterThanOrEqual(0);
  const c = (coords as unknown as Record<string, ([number, number] | null)[]>)[line][i]!;
  return { i, c };
};

describe('station-coords data', () => {
  it('has one entry per station on every line', () => {
    for (const l of LINES) {
      expect((coords as Record<string, unknown[]>)[l.id]).toHaveLength(l.stations.length);
    }
  });
  it('keeps coordinates inside the NCR box', () => {
    for (const arr of Object.values(coords as unknown as Record<string, ([number, number] | null)[]>))
      for (const c of arr) if (c) {
        expect(c[0]).toBeGreaterThan(28.2); expect(c[0]).toBeLessThan(29.0);
        expect(c[1]).toBeGreaterThan(76.7); expect(c[1]).toBeLessThan(77.7);
      }
  });
});

describe('nearestStation', () => {
  it.each([
    ['yellow', 'Rajiv Chowk'], ['blue', 'Rajiv Chowk'],
    ['yellow', 'Hauz Khas'], ['magenta', 'Hauz Khas'],
  ])('finds %s / %s', (line, name) => {
    const { i, c } = at(line, name);
    expect(nearestStation(line as never, c[0] + 0.0005, c[1] - 0.0005)).toBe(i);
  });
  it('returns null far away', () => {
    expect(nearestStation('yellow', 19.07, 72.87)).toBeNull();
    expect(nearestStation('yellow', 28.7, 77.5, 0.5)).toBeNull();
  });
});

describe('nearestAcrossLines', () => {
  it('returns both lines at Rajiv Chowk', () => {
    const { c } = at('yellow', 'Rajiv Chowk');
    const ids = nearestAcrossLines(c[0], c[1]).map((h) => h.lineId).sort();
    expect(ids).toEqual(['blue', 'yellow']);
  });
  it('returns yellow and magenta at Hauz Khas', () => {
    const { c } = at('yellow', 'Hauz Khas');
    const ids = nearestAcrossLines(c[0], c[1]).map((h) => h.lineId).sort();
    expect(ids).toEqual(['magenta', 'yellow']);
  });
  it('returns nothing far away', () => {
    expect(nearestAcrossLines(19.07, 72.87)).toEqual([]);
  });
});
