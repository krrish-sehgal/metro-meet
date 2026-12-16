import type { GameDef } from '../types';
import { init, reduce, isOver, summary, type TwoTruthsAction, type TwoTruthsState } from './reducer';
import View from './View';

const game: GameDef<TwoTruthsState, TwoTruthsAction> = {
  id: 'two-truths',
  name: 'Two truths, one lie',
  blurb: 'Write three facts about yourself. One is a lie. Can they spot it?',
  lengths: [5],
  init,
  reduce,
  View,
  isOver,
  summary,
};

export default game;
