import { overlay } from './lang.js?v=dc17f8a';
import * as ZH from './zh/dodgywords.js?v=dc17f8a';

export const DODGY_EN = {
  names: { bloke: 'the man in the dressing gown', handy: 'the 3 am handyman', darren: 'Darren', her: "Darren's girlfriend", cop: 'a police officer', mate: 'somebody seeing a mate' },
  deal: {
    mangoes: 'Crate of mangoes. Fell off a tree. Then a truck.',
    shoe: "One shoe. Good as new. The other one's on its way.",
    telly: "Good telly, that. Don't ask about the remote.",
    gnome: "Take the gnome. Please. He's been looking at me.",
    fish: "Singing fish. You can't stop him. That's the beauty of it.",
  },
  take: { mangoes: 'Take the mangoes', shoe: 'Take the shoe', telly: 'Take the telly', gnome: 'Take the gnome', fish: 'Take the fish' },
  yes: "Done. I'll drop it round. No returns.",
  no: "Suit yourself. It'll be gone by lunch.",
  stolen: 'Oi! She drives a hard bargain, that dog.',
  warn: ['Oi. You lost?', "I'm not gonna ask you again.", 'Out you go. Mind the gate, it sticks.'],
  oi: 'Oi.',
  lane: {
    yours: 'That gate was shut a minute ago.', hers: 'That lane smells like forty dogs and a secret.', nothing: "Nothing down there. I'd know. It's my nothing.", nope: 'Nope. Not down there.', caught: "You didn't see that.",
    rooms: { gnomes: 'Forty gnomes. All looking at me. One of them just arrived.', gowns: "He makes them himself. That one's dog-sized.", thongs: 'A whole wall of thongs. Every one a left.', party: 'Wrong party. Wrong, wrong party.' },
  },
  handy: "Since 3 am. Nearly there. It was working till I fixed it.",
  mate: 'Just seeing a mate. Great bloke. Known him two minutes.',
  noDog: 'No dog with you? Right. Just passing, then.',
  drama: {
    couple: { out: 'And take your SOCKS, Darren!', back: 'Those are the good ones!', worse: "The dog's got one! Whose side is she on?", up: "You missed one. ...What's for dinner?" },
    police: { hello: "Just passing. Is that the dog? It IS the dog.", bloke: 'Lovely fella. Never seen him before.', worse: "That's my hat. Fair enough. She outranks me." },
    car: { stuck: "I've only been here two minutes!", advice: "It's the battery. Or the wheels. Or it's sad.", bloke: 'Give it a kick. Not THERE.', worse: 'That was the right spanner!', goes: "Got it! No idea how. Nobody touch it." },
    party: { hush: 'Shh! He\'s coming! Everyone shh! SHH!', shout: 'SURPRISE!', bloke: "It's in March.", worse: 'There go the snags. Good on her.' },
  },
  after: {
    couple: "Out, and back in within the hour. That's quick, for them.",
    police: "They only come to pat that dog. I've got the times.",
    car: 'Five experts, one car. I made it six.',
    party: "They do him a party every month. One'll be right.",
  },
  home: { mangoes: "That's her third mango. I've been counting stones.", telly: "The telly's on again. I unplugged it.", gnome: 'He was over there a minute ago.' },
  signs: { out: 'KEEP OUT', you: '(that means you)' },
};
export const DODGY = overlay(DODGY_EN, ZH.DODGY);
