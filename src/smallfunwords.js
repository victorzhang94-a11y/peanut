import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/smallfun.js?v=0da81a3';

export const LOOK_EN = ["She looked. That was it.", 'A glance back, then on with it.', "She heard you. She's busy."];
export const WHINE_EN = ["She'd come if somebody opened up.", 'A long, sad whine. She can hear you.', "She's stuck in there. She'd like that noted."];
export const TOSS_EN = { catch: 'Caught it!', fumble: 'Fumbled it. Snapped it up anyway.', bonk: 'Bonk. Right off her nose.' };
export const CAVE_EN = { treat: 'How do you say no to that face?', pat: 'Not today. A pat will have to do.' };
export const LOOK = overlay(LOOK_EN, ZH.LOOK), WHINE = overlay(WHINE_EN, ZH.WHINE), TOSS = overlay(TOSS_EN, ZH.TOSS), CAVE = overlay(CAVE_EN, ZH.CAVE);
