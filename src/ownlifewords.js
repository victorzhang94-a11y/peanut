import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/ownlife.js?v=0da81a3';

export const PAIRS_EN = {
  chain: [['Did you hear that?', 'Peanut, probably.'], ['Something just fell over.', 'Something always just fell over.'], ['Was that her?', "It's always her."]],
  escape: [["Where's Peanut?", 'Oh no. Not again.'], ['Is she out?', "I'll get the treats."], ['She got out again!', 'Of course she did.']],
  find: [["What's she got there?", 'Treasure, apparently.'], ['She found something.', 'Do we want to know?'], ['Look how proud she is.', 'Of what, though?']],
  mess: [['Who did this?', 'Take a guess.'], ['Look at this mess.', "I'll get the broom."], ['It was tidy a minute ago.', 'Was it, though?']],
  rain: [['Is that rain?', 'The washing!'], ['Here comes the rain.', "She'll want to roll in it."], ["It's raining.", 'Muddy paws, here we come.']],
};
export const PAIRS = overlay(PAIRS_EN, ZH.PAIRS);
