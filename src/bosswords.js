import { overlay } from './lang.js?v=f075809';
import * as ZH from './zh/bosswords.js?v=f075809';

export const BOSS_EN = {
  name: 'THE BOSS.', goal: "Take everything he's got.", dodge: 'Dodge', hit: 'Hit', pull: 'PULL!', throw: 'Throw', bark: 'Bark', skip: 'Skip', you: 'You', her: 'Peanut', knock: 'Knock',
  lost: ['THE BOSS WINS', "His gate's shut till tomorrow."], won: ['YOU BEAT THE BOSS', "His yard's yours today. So's the door down the lane."], prize: "His dressing gown's yours. For good.",
  sign: 'NOT YOU', shut: "Padlocked. His gate's shut till tomorrow.", status: { lost: 'thrown out by The Boss', won: 'beat The Boss' },
  who: { bloke: 'The Boss', handy: 'The handyman', goon: 'Goon' },
  say: {
    what: 'RIGHT. What are you looking at?', notYou: 'Not YOU again.',
    breathe: 'He breathes in before he goes! Move!', now: 'Now! Get his thong!',
    thong1: "Oi! That's my good thong!",
    round2: "THAT'S IT. Who's got the hose?", backup: 'Get out here and help me!', whisk: 'I brought a whisk!',
    phone1: "Give it! That's my mum calling!",
    lads: 'FINE. LADS!', snacks: "We were told there'd be snacks.", throwAt: 'Throw his thong at him! It comes back!', barkAt: 'Bark at him! Loud as you like!',
    bin: "I'm a bin.", mum: "I'm telling Mum.", boss: 'Boss?',
    round3: 'I WAS HAVING A NICE DAY!',
    gown: 'Not the gown. NOT THE GOWN.', rope: "Best rope I've ever had.",
    thought: 'Yeah. Thought so.', minute: 'I need... a minute... too.', sorry: "Sorry! She's friendly!",
  },
  after: {
    inside: "...I'm going inside.", whisk: 'Do you still want the whisk?',
    stay: 'And STAY over there!', did: 'What did you DO?',
    mango: 'No hard feelings. Mango?', watch: 'I got the whole thing. Twice.', neighbour: 'Heard about you and the gate.', nobody: "Nobody's home!",
  },
  card: { lost: ['Thrown over a gate by a man in a dressing gown.', 'Shown the gate.'], won: ['Beat The Boss. He went inside.', 'Beat The Boss. Kept a thong.'] },
};
export const BOSS = overlay(BOSS_EN, ZH.BOSS);
