import { TUNE } from './tune.js?v=dc17f8a';
import { overlay } from './lang.js?v=dc17f8a';
import * as ZH from './zh/jobwords.js?v=dc17f8a';

const WORDS = {
  water: ['Water', 'hold', '💧'],
  weeds: ['Weed', 'swipe', '🌱'],
  leaves: ['Sweep', 'hold', '🍂'],
  washing: ['Hang out', 'hold', '👕'],
  bowl: ['Fill bowl', 'tap', '🚰'],
  skim: ['Skim', 'hold', '🏊'],
  chewed: ['Sweep up', 'hold', '🧹'],
  mud: ['Mop', 'swipe', '🧽'],
  parkTap: ['Fill bowl', 'tap', '🚰'],
  binsOut: ['Bins out', 'hold', '🗑️'],
  binsIn: ['Bins in', 'hold', '🗑️'],
  spill: ['Sweep up', 'hold', '🧹'],
  repot: ['Re-pot', 'hold', '🪴'],
  poo: [null, null, '💩'],
  washIn: ['Bring it in', 'hold', '👕'],
  tidy: ['Tidy up', 'tap', '🧺'],
};

export const BOWL_WORDS_EN = ['Pick up bowl', 'Fill at sink', 'Put bowl down'];
export const BOWL_WORDS = overlay(BOWL_WORDS_EN, ZH.BOWL_WORDS);
export const BOWL_FIRST_EN = 'Put her bowl down first';
export const BOWL_FIRST = overlay(BOWL_FIRST_EN, ZH.BOWL_FIRST);

export const STEPS_EN = {
  bowl: { words: BOWL_WORDS_EN, how: ['tap', 'tap', 'tap'], hands: [null, null, null], main: 1, keep: false, away: false },
  washing: { words: ['Get the basket', 'Hang out'], how: ['tap', 'hold'], hands: ['basket', null], main: 1, keep: false, away: false },
  washIn: { words: ['Bring it in', 'Put it down'], how: ['hold', 'tap'], hands: ['basket', null], main: 0, keep: true, away: false },
  mud: { words: ['Get the mop', 'Mop', 'Rinse it', 'Put it back'], how: ['tap', 'swipe', 'tap', 'tap'], hands: ['mop', 'mop', 'mop', null],
    main: 1, keep: true, away: false },
  chewed: { words: ['Get the dustpan', 'Sweep up', 'Empty it', 'Put it back'], how: ['tap', 'hold', 'tap', 'tap'], hands: ['pan', 'pan', 'pan', null],
    main: 1, keep: true, away: false },
  binsOut: { words: ['Wheel one out', 'Leave it here', 'Wheel the other out', 'Leave it here'], how: ['tap', 'tap', 'tap', 'tap'],
    hands: ['bins', null, 'bins', null], main: 0, keep: false, away: true },
  binsIn: { words: ['Wheel one in', 'Put it back', 'Wheel the other in', 'Put it back'], how: ['tap', 'tap', 'tap', 'tap'],
    hands: ['bins', null, 'bins', null], main: 0, keep: false, away: true },
};
export const STEPS = overlay(STEPS_EN, ZH.STEPS);
if (STEPS !== STEPS_EN) STEPS.bowl.words = BOWL_WORDS;
export const HANDS_FIRST_EN = { basket: 'Put the basket down first', mop: 'Put the mop away first', pan: 'Put the dustpan away first',
  bins: 'Leave the bin first', lunch: 'Finish your lunch first',
  coffee: 'Drink your coffee first' };
export const HANDS_FIRST = overlay(HANDS_FIRST_EN, ZH.HANDS_FIRST);

export const VERBS_EN = Object.fromEntries(Object.entries(WORDS).map(([kind, [verb]]) => [kind, verb]));
const VERBS = overlay(VERBS_EN, ZH.VERBS);
export const KINDS = {};
for (const [kind, [, how, icon]] of Object.entries(WORDS)) {
  const verb = VERBS[kind];
  const n = i => TUNE.cozy.jobs.kinds[kind][i];
  KINDS[kind] = { verb, how, icon, get secs() { return n(0); }, get swipes() { return n(1); }, get minutes() { return n(2); } };
}
