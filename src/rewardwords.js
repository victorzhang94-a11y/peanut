import { overlay } from './lang.js?v=dc17f8a';
import * as ZH from './zh/rewardwords.js?v=dc17f8a';

export const FIRSTS_EN = { go: 'First go: {name}',
  names: { bench: 'bench', lazy: 'lazy spot', longWay: 'long way', find: 'lost toy', friends: 'dog friend' } };
export const FIRSTS = overlay(FIRSTS_EN, ZH.FIRSTS);
export const FIND_EN = { found: 'Found it', scent: "She's onto something.", ball: "Someone's ball. Ours now.",
  frisbee: 'A frisbee. In a tree. Naturally.', squeaky: 'A squeaky toy. This will be loud.' };
export const FIND = overlay(FIND_EN, ZH.FIND);
export const FRIENDS_EN = { word: 'Friends', grumble: 'Too fast. Noted.' };
export const FRIENDS = overlay(FRIENDS_EN, ZH.FRIENDS);
export const CARD_EN = { foiled: 'Foiled her {n} times', foiledOnce: 'Foiled her once', friend: 'Made a dog friend',
  found: { ball: 'Found a lost ball', frisbee: 'Found a frisbee', squeaky: 'Found a squeaky toy' },
  left: 'Tried {n} of {of} things', dot: ' · ', never: 'Still to try: {list}', the: 'the {name}', comma: ', ',
  friendHow: 'the dog friend (let them sniff, Sit, then lead off)' };
export const CARD = overlay(CARD_EN, ZH.CARD);
