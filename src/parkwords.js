import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/parkwords.js?v=0da81a3';

export const PARK_EN = {
  PEEMAIL: [
    'Lamppost. Notes of kebab, regret, and a labrador. Four stars.',
    'Someone peed over my pee. This is war.',
    'Bin. Bold. Overcommitted. Three stars.',
    'Bush. Mostly cocker spaniel. Pretentious finish.',
    'Fence post. Fresh. Rude.',
    'Tree. Labrador, labrador, labrador. Get a hobby.',
    'Gate. Tastes like someone\'s Monday. Two stars.',
    'Grass. A poodle with something to prove.',
    'I was here first. Yesterday. It still counts.',
    'Same lamppost. New greyhound. I\'ll allow it.',
    'Bench leg. Someone\'s been eating chips. Without me.',
    'Nobody\'s been here. Suspicious. One star.',
  ],

  RETIREE: ['She\'s got manners, this one.', 'Now there\'s a polite girl. Biscuit?', 'Lovely nature on her. Here you go.'],
  MISSING: 'Where\'s the biscuit man?',
  GREET: ['Well, hello you!', 'Oh, she\'s a friendly one!', 'Hello, gorgeous!', 'Look who\'s made a friend!'],
  TANGLE: ['Ha! Round and round we go!', 'Oh dear, we\'re all knotted up! Ha ha!'],
  HEEL: ['What a good girl!', 'Look at her trot!', 'Now that\'s a well-walked dog.', 'Lovely heel on her!'],

  FAMILY: ['Aww, look at those eyes. No!', 'Oops, one for the dog.', 'Hey! That was my sandwich!', 'She\'s got the lot! Ha, cheeky girl!',
    'Our lunch!', 'PEANUT!'],
  COURT_KID: ['Sorry! That\'s ours!', 'Thanks, doggy!'],
  TAP: ['Ha, she\'s got first dibs.', 'Go on then, love, you have it.'],
  BALK: 'She\'s not done here yet.',

  GIVE_IN: ['Alright, alright. Show me then.', 'Fine, you lead. Go on.'],
  RETIREE_OUT: 'That\'s me all out of biscuits, love.',
  POCKETS: 'Hey! Those were for later! Ha, cheeky girl.',
  KEEP: { dodge: 'Whoa! Ha, too quick for me!', caught: ['Got it! Ready? Go on then!', 'Gotcha! Off you go, fetch!'] },

  SCREAM: ['Aaah!', 'Run!', 'Eek! She\'s loose!', 'Look out!'],

  ROBBED: { phone: 'Hey! My phone!', coffee: 'Oi! That\'s my coffee!', frisbee: 'Hey! Bring back my frisbee!', icecream: 'My ice cream!',
    ball: 'Hey! That\'s our ball!' },
  GRUMBLE: 'Honestly. Dogs.',

  LOST: 'Where\'d she go?',

  EW: 'Ew!',

  MUD: ['My clean shirt!', 'Not the white pants!'],

  WET: 'Ugh! Peanut!',

  DRAGGED: 'Whoa! Heel! HEEL!',

  EASY: 'Easy... easy...',
};
const PARK = overlay(PARK_EN, ZH.PARK);
export const { PEEMAIL, RETIREE, MISSING, GREET, TANGLE, HEEL, FAMILY, COURT_KID, TAP, BALK, GIVE_IN, RETIREE_OUT, POCKETS, KEEP, SCREAM, ROBBED, GRUMBLE, LOST, EW, MUD, WET, DRAGGED, EASY } = PARK;
