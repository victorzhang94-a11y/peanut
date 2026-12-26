import { overlay } from './lang.js?v=f075809';
import * as ZH from './zh/catwords.js?v=f075809';

export const CAT_EN = {
  wrapped: 'Round the lamppost! Follow the arrow back round.',
  twice: "Wrong way! It's wound on tighter.",
  free: "Free. The cat didn't even blink.",
};
export const CAT = overlay(CAT_EN, ZH.CAT);
