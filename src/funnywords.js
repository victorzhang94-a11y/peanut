import { overlay } from './lang.js?v=49f6089';
import * as ZH from './zh/funny.js?v=49f6089';

export const FUNNY_EN = {
  dogVoice: [
    "Oh, you want breakfast, do you? You're STARVING, are you?",
    "Who's a good girl? Not you. You didn't cuddle me last night.",
    "You've had a very hard day of lying down, haven't you?",
    'Who did this? Was it you? It was you.',
    "Who's my little cuddle bug? You are. Yes you are.",
    'You absolute menace.',
    "Are you being a menace? You're being a menace.",
    'Peewee, what are you doing?',
    'Oh, Peewee needs a cuddle, does she?',
    'Level 1 dog behaviour, this.',
    "Level 1 dog. Can't even find the ball.",
  ],
  strangers: ["She's got so much energy!", 'Where does she get the energy?', 'Is she always this bouncy?', 'Look at those eyes!', 'She must be a handful.'],
  alone: [
    ['No dog today?', 'Not today. My arm gets a rest.'],
    ['Walking for fun? On purpose?'],
    ['I popped out for milk. That was an hour ago.'],
  ],
  bench: ['No little friend today? More biscuits for me, then.'],
  jokes: [
    ['Your turn for the poo bags.', "It's always my turn."],
    ['She likes me more.', 'She likes whoever has cheese.'],
    ['She gets that from you.', 'She gets that from YOU.'],
    ["She's being so good today.", "Don't say it out loud."],
  ],
  fence: [
    ['Their dog runs that house, you know.', 'Ours too, to be fair.'],
    ['I heard the zoomies from here.'],
    ["She's got more energy than both of us put together."],
    ['Is she ever tired?', 'Never.'],
  ],
  dogs: [
    ['Sniff first, questions later.', 'Rude. Fair.'],
    ['Is that a ball?', "It's MY ball."],
    ['Race you.', "I'm old.", 'Race you anyway.'],
    ['Your human looks tired.', 'I did that.'],
    ['You smell like cheese.', 'I know.'],
    ['Your human talks to you in a baby voice.', 'Every single day.'],
    ['Seen any cats?', "Don't get me started."],
    ['Did you roll in something?', 'Yes. Want some?'],
  ],
};
export const DOG_WHO = [['her', 'dog'], ['dog', 'her'], ['her', 'dog', 'her'], ['dog', 'her'], ['dog', 'her'], ['dog', 'her'], ['her', 'dog'], ['dog', 'her']];
export const FUNNY = overlay(FUNNY_EN, ZH.FUNNY);
