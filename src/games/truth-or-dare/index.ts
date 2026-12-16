import type { GameDef } from '../types';
import { init, reduce, isOver, summary, type TodState, type TodAction } from './reducer';
import { View } from './View';

const game: GameDef<TodState, TodAction> = {
  id: 'truth-or-dare',
  name: 'Truth or dare',
  blurb: 'Pick truth or dare, then do it or skip. Quiet dares only.',
  lengths: [5, 10],
  init,
  reduce,
  View,
  isOver,
  summary,
};

export default game;
