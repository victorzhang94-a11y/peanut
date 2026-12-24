import { overlay } from './lang.js?v=e8f617c';
import * as ZH from './zh/gownwords.js?v=e8f617c';

export const GOWN_EN = {
  partner: { you: "You won it. You're washing it.", her: "She's got a gown. I haven't got a gown." },
  neighbour: "Is that new? It doesn't look new.",
  bloke: 'Is that MY...',
  park: { you: 'Long night?', her: "That dog's better dressed than me." },
  thought: 'No pockets. I checked.',
};
export const GOWN = overlay(GOWN_EN, ZH.GOWN);
