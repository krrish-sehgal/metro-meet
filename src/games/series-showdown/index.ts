import type { GameDef } from '../types';
import { init, reduce, isOver, summary, type SeriesAction, type SeriesState } from './reducer';
import View from './View';

const game: GameDef<SeriesState, SeriesAction> = {
  id: 'series-showdown',
  name: 'Series showdown',
  blurb: 'TV trivia. Both answer, the faster right answer scores more.',
  lengths: [2, 5],
  init,
  reduce,
  View,
  isOver,
  summary,
};

export default game;
