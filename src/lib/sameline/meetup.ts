export type Direction = 'start' | 'end';

export interface MeetInput {
  station?: number;
  platform?: string;
}

/**
 * The meeting station is the one further along the direction of travel,
 * so the person behind rides to meet the person ahead.
 */
export function suggestStation(a: number, b: number, dir: Direction): number {
  return dir === 'end' ? Math.max(a, b) : Math.min(a, b);
}

export function cleanPlatform(s: string): string {
  return s.replace(/[^\w ]/g, '').trim().slice(0, 4);
}

export const SAFETY_LINE = 'Meet on the platform, in the open. Not inside the women-only coach.';
