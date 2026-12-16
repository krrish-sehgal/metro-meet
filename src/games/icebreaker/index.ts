import type { GameDef } from '@/games/types';
import { initIce, reduceIce, summaryIce, type IceAction, type IceState } from './reducer';
import { View } from './View';

const icebreaker: GameDef<IceState, IceAction> = {
  id: 'icebreaker',
  name: 'Icebreaker cards',
  blurb: 'Take turns asking each other easy questions.',
  lengths: [2, 5],
  init: initIce,
  reduce: reduceIce,
  View,
  summary: summaryIce,
};

export default icebreaker;
