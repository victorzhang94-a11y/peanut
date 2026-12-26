import { overlay } from './lang.js?v=f075809';
import * as ZH from './zh/chatwords.js?v=f075809';

export const LINES_EN = [
  ['Morning! Sleep okay?', 'Like a log. You?'],
  ["Coffee's on if you want one.", 'Ooh, yes please.'],
  ["Peanut's in a good mood today.", 'She always is after brekkie.'],
  ['Lovely day out, isn\'t it?', 'Perfect for a swim later.'],
  ["How's the garden looking?", 'The tomatoes are coming along.'],
  ['Did you see her zoomies?', 'Three laps of the yard!'],
  ['Lunch soon?', 'Sounds good. Toasties?'],
  ['Might rain this arvo.', "I'll bring the washing in."],
  ['Peanut pinched a sock again.', 'Of course she did.'],
  ["What a nice breeze.", "Let's leave the doors open."],
];
export const LINES = overlay(LINES_EN, ZH.LINES);
