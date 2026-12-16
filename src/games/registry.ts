import type { GameDef } from './types';
import icebreaker from './icebreaker';
import truthOrDare from './truth-or-dare';
import rpsls from './rpsls';
import seriesShowdown from './series-showdown';
import wouldYouRather from './would-you-rather';
import twoTruths from './two-truths';

export const games: GameDef[] = [icebreaker, wouldYouRather, rpsls, truthOrDare, seriesShowdown, twoTruths];
export const gameById = (id: string): GameDef | undefined => games.find((g) => g.id === id);
