import { describe, expect, it } from 'vitest';
import { cleanPlatform, suggestStation } from './meetup';

describe('meetup', () => {
  it('picks the station further along the direction', () => {
    expect(suggestStation(3, 8, 'end')).toBe(8);
    expect(suggestStation(3, 8, 'start')).toBe(3);
    expect(suggestStation(5, 5, 'end')).toBe(5);
  });
  it('cleans platform text', () => {
    expect(cleanPlatform(' 2<b> ')).toBe('2b');
  });
});
