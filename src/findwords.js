import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/finds.js?v=0da81a3';

export const FOUND_EN = { today: 'New today: {n}. Found so far: {m} of {of}.', far: 'Found so far: {m} of {of}.', only: 'Found today: {n}.',
  all: 'All {of} found. Peanut would like a word.', card: '{m} of {of} found' };
export const FOUND = overlay(FOUND_EN, ZH.FOUND);
export const TEASE_EN = {
  thing: "You still haven't tried the {name}.",
  'first:find': 'Some days, somebody loses a toy in the park.',
  'first:friends': 'One of the park dogs would be friends, if they got to sniff first.',
  'first:lazy': 'One spot in the park is made for doing nothing.',
  'first:longWay': "There's a longer way home. She'd vote for it.",
  'first:bench': "You've never sat down in the park.",
  moment: 'Slow down with her a bit. Nice things happen.',
  trick: "She doesn't know {name} yet.",
  badge: 'As Peanut: {what}.',
  'badge:friend': 'As Peanut: the dog next door likes company when he barks.',
  'badge:feeder': 'As Peanut: some breakfasts are a puzzle.',
  'badge:rug': 'As Peanut: there are ruder places to go than the grass.',
  'badge:sand': 'As Peanut: there are ruder places to go than the grass.',
  hers: "As Peanut: some things only happen when they're in a good mood.",
  chain: 'As Peanut: keep them busy, and something else is left unguarded.',
  secret: 'Peanut has buried something. Her nose knows where.',
  lying: "There's something small lying about. Look down.",
  boss: "There's a man in a dressing gown, over the back, who's never lost.",
  visitor: "You haven't met everyone who turns up at three.",
};
export const TEASE = overlay(TEASE_EN, ZH.TEASE);
