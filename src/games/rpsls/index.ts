import type { GameDef } from '../types';
import { init, reduce, isOver, summary, type RpslsState, type RpslsAction } from './reducer';
import { View } from './View';

const game: GameDef<RpslsState, RpslsAction> = {
  id: 'rpsls',
  name: 'Rock paper scissors lizard Spock',
  blurb: 'Pick in secret, reveal together. First to 3 wins.',
  lengths: [2],
  init,
  reduce,
  View,
  isOver,
  summary,
};

export default game;
