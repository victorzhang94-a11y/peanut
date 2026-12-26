import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/sensewords.js?v=0da81a3';

export const HER_EN = {
  cat: 'Cat went this way. Over the fence. Coward.',
  postie: 'Motorbike human. Smells like letters.',
  jogger: 'Sweaty shoes went by. Fast ones.',
  pram: 'A baby went by. Milk and biscuits.',
  scooters: 'Small humans on wheels. Sticky hands.',
  cyclist: 'Wheels went by. Rubber and hurry.',
  stash: "My stash. I'll have this one.",
  buried: 'Something of mine is down here.',
  toy: 'My rope toy! Down here!',
};
export const HER = overlay(HER_EN, ZH.HER);
