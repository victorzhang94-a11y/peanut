import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/discoverwords.js?v=0da81a3';

export const YOU_EN = {
  coin: "Huh, a coin. I'm rich.",
  dino: "A tiny dinosaur. Where's he been?",
  hairtie: 'A hair tie. They breed, I swear.',
  snail: 'Huh, a snail.',
  worm: 'A worm. Living his best life.',
  feather: "A feather. Someone's having a bad hair day.",
  nest: 'A little nest. Empty, phew.',
  pinecone: 'A pine cone. Cute.',
  mushroom: 'A toadstool. Not touching that.',
  beetle: 'Huh, a beetle. Busy little guy.',
};
export const YOU = overlay(YOU_EN, ZH.YOU);

export const HER_EN = {
  coin: 'Shiny. Not food. Rude.',
  dino: 'Tiny monster. Mine now.',
  hairtie: 'Stretchy thing. Mine.',
  snail: 'Slow one. Slimy one.',
  worm: 'Wiggly! Dig, dig.',
  feather: 'Bird hat. Mine.',
  nest: 'Smells like birds. No birds.',
  pinecone: 'Spiky ball. Best ball.',
  mushroom: 'Weird smell. Nope.',
  beetle: 'Tiny car. It walks!',
};
export const HER = overlay(HER_EN, ZH.HER);
