import { mulberry32, shuffle } from '@/lib/prng';
import { other, type Seat } from '@/games/types';
import cards from '@/content/icebreakers.json';

export type DeckId = 'light' | 'metro' | 'college' | 'deeper' | 'christmas';

export const DECKS: { id: DeckId; label: string; hint: string }[] = [
  { id: 'light', label: 'Light', hint: 'Easy starters' },
  { id: 'metro', label: 'Metro life', hint: 'About the commute' },
  { id: 'college', label: 'College', hint: 'Campus and classes' },
  { id: 'deeper', label: 'Deeper', hint: 'A bit more personal' },
  { id: 'christmas', label: 'Christmas', hint: 'Winter break and year end' },
];

const deckCards = cards as Record<DeckId, string[]>;

export interface IceState {
  seed: number;
  deck: DeckId | null;
  /** Shuffled indexes into the chosen deck. */
  order: number[];
  /** Position in `order`; wraps around. */
  pos: number;
  asker: Seat;
  revealed: boolean;
  /** Cards turned over and not skipped. */
  asked: number;
  skipped: number;
}

export type IceAction =
  | { type: 'deck'; deck: DeckId }
  | { type: 'change_deck' }
  | { type: 'reveal' }
  | { type: 'next' }
  | { type: 'skip' };

export function initIce({ seed }: { seed: number }): IceState {
  return { seed, deck: null, order: [], pos: 0, asker: 'a', revealed: false, asked: 0, skipped: 0 };
}

export function currentCard(s: IceState): string | null {
  if (!s.deck || s.order.length === 0) return null;
  return deckCards[s.deck][s.order[s.pos % s.order.length]] ?? null;
}

export function reduceIce(s: IceState, a: IceAction, _seat: Seat): IceState {
  switch (a.type) {
    case 'deck': {
      const list = deckCards[a.deck];
      if (!list) return s;
      const salt = DECKS.findIndex((d) => d.id === a.deck) + 1;
      const order = shuffle(
        list.map((_, i) => i),
        mulberry32(s.seed + salt * 977),
      );
      return { ...s, deck: a.deck, order, pos: 0, asker: 'a', revealed: false };
    }
    case 'change_deck':
      return s.deck && !s.revealed ? { ...s, deck: null, order: [], pos: 0, revealed: false } : s;
    case 'reveal':
      if (!s.deck || s.revealed) return s;
      return { ...s, revealed: true, asked: s.asked + 1 };
    case 'next':
      if (!s.deck || !s.revealed) return s;
      return { ...s, pos: s.pos + 1, asker: other(s.asker), revealed: false };
    case 'skip':
      // Skip the card on screen; the same person gets a fresh one.
      if (!s.deck || !s.revealed) return s;
      return { ...s, pos: s.pos + 1, revealed: false, asked: s.asked - 1, skipped: s.skipped + 1 };
    default:
      return s;
  }
}

export function summaryIce(s: IceState): string {
  if (s.asked === 0) return 'No cards drawn this time';
  return s.asked === 1 ? 'You asked 1 question' : `You asked ${s.asked} questions`;
}
