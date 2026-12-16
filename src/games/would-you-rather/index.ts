import type { GameDef } from '../types';
import { init, reduce, isOver, summary, type WyrState, type WyrAction } from './reducer';
import { View } from './View';

const game: GameDef<WyrState, WyrAction> = {
  id: 'would-you-rather',
  name: 'Would you rather',
  blurb: 'Answer in secret, then see how often you match.',
  lengths: [2],
  init,
  reduce,
  View,
  isOver,
  summary,
};

export default game;
