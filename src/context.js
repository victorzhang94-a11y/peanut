
import { DEFS } from './thingwords.js?v=49f6089';
import { LOST, LOST_EN } from './ownerwords.js?v=49f6089';
import { overlayLabels } from './lang.js?v=49f6089';
import * as ZH from './zh/context.js?v=49f6089';

export const CONTEXT_EN = {
  getUp: ['🛏️', 'Get up'],
  cuddle: ['🥰', 'Cuddle'], backToBed: ['🛏️', 'Back to bed'],
  openDoor: ['🚪', 'Open door'], closeDoor: ['🚪', 'Close door'],
  openGate: ['🚪', 'Open gate'], closeGate: ['🚪', 'Close gate'],
  openGarage: ['🚗', 'Open garage'], closeGarage: ['🚗', 'Close garage'],
  openCrate: ['📦', 'Open crate'], closeCrate: ['📦', 'Close crate'],
  letHerOut: ['🚪', 'Let her out'], letHerIn: ['🚪', 'Let her in'],
  leadOn: ['🦮', 'Lead on'], leadOff: ['🦮', 'Lead off'],
  feed: ['🥣', 'Feed her'], okay: ['👌', 'OK'],
  callHer: ['📣', 'Peanut!'], tossHer: ['🍪', 'Toss to her'],
  foodUp: ['🥣', 'Food bowl'], foodFill: ['🦴', 'Fill with biscuits'], foodDown: ['🥣', 'Put it down'],
  sayHi: ['👋', 'Say hi'], hug: ['🤗', 'Hug'],
  nap: ['😴', 'Doze off'], napUp: ['😴', 'Wake up'],
  practise: ['🐾', 'Practise'], showMe: ['🐾', 'Show me'],
  freeVac: ['🤖', 'Free the vacuum'], shutFridge: ['🧊', 'Shut the fridge'],
  vacMess: ['🤖', 'Robot: clean her mess'],
  cook: ['🍳', 'Cook'], grabBit: ['🍖', 'Grab it'],
  lunchOut: ['🥪', 'Get lunch out'], lunchChop: ['🥕', 'Chop'], lunchEat: ['🍽️', 'Eat'],
  couchGame: ['🎮', 'Play a game'], stopGame: ['🎮', 'Stop playing'], giveIn: ['🐾', 'Let her up'],
  lookCouch: ['🛋️', 'Look behind the couch'],
  movePot: ['🪴', 'Move the pot'],
  stretch: ['🧘', 'Stretch'], stretchUp: ['🧘', 'Get up'],
  chair: ['🪑', 'Sit'], chairUp: ['🪑', 'Get up'],
  bench: ['🪑', 'Take a seat'], benchUp: ['🪑', 'Get up'],
  lazy: ['🌳', 'Lie in the shade'],
  lostGet: LOST_EN.keys.get,
  takeParcel: ['📦', 'Pick up the parcel'],
  shelfParcel: ['📦', 'Put it up high'],
  bossKnock: ['✊', 'Knock'],
  openLane: ['🚪', 'Open it'],
  dealYes: ['🤝', 'Say yes'], dealNo: ['👋', 'Walk on'],
  dropParcel: ['📦', 'Put it down'],
  untangle: ['🌀', 'Untangle'],
  stickTug: ['🪵', 'Play tug'],
  carry: ['🤲', 'Carry her'], putDown: ['🤲', 'Put her down'],
  drink: ['☕', 'Drink'],
  towel: ['🧣', 'Wave the towel'],
  pRoll: ['🌀', 'Roll'], pLunge: ['🐶', 'Lunge'], pBowl: ['🥣', 'Eat'], pChew: ['👟', 'Chew'], pDig: ['🕳️', 'Dig'],
  pGrab: ['👄', 'Grab'], pDrop: ['⬇️', 'Drop'], pTip: ['🗑️', 'Tip it'], pPull: ['👕', 'Pull'], pDigPot: ['🪴', 'Dig it up'],
  pHop: ['🛋️', 'Hop up'], pUnroll: ['🧻', 'Unroll'],
  pRaid: ['🦴', 'Raid it'],
  pFlop: ['😮‍💨', 'Flop'],
  pHopBed: ['🐾', 'Hop up'], pHopCrate: ['🐾', 'Hop up'], pHopOver: ['🐾', 'Hop over'],
  pHopOut: ['🐾', 'Hop out'],
  pHopDown: ['🐾', 'Hop down'],
  pGiveLead: ['🦮', 'Give lead'],
  pBed: ['🐾', 'Hop up'], pLap: ['🐾', 'Hop up'],
  pGive: ['🐾', 'Push under'],
  pJumpUp: ['🍞', 'Jump up'],
  pMudJump: ['🐾', 'Jump up'],
  pDrink: ['💧', 'Drink'],
  pShake: ['💦', 'Shake'],
  pKnock: ['🧱', 'Knock over'], pSplash: ['💦', 'Splash'], pDigSand: ['🕳️', 'Dig'], pScatter: ['🌰', 'Scatter'], pDoona: ['🛏️', 'Pull it off'],
  pTipBasket: ['🧺', 'Tip it'], pShred: ['📰', 'Shred'],
  pSniff: ['👃', 'Sniff'],
  pObey: ['🐾', 'Sit'],
  pFetch: ['👄', 'Grab'],
  pSit: ['🐾', 'Sit'], pTrickRoll: ['🌀', 'Roll'], pPockets: ['🧥', 'Pockets'],
  otCurtainShut: ['🪟', 'Close the curtains'], otCurtainOpen: ['🪟', 'Open the curtains'],
  otFluff: ['🛋️', 'Fluff the cushion'], otBed: ['🐾', 'Fluff her bed'],
  otLampOn: ['💡', 'Lamp on'], otLampOff: ['💡', 'Lamp off'],
  gownOn: ['🧥', 'Put it on'], gownOff: ['🧥', 'Take it off'], gownHers: ['🐾', 'Put hers on'], gownHersOff: ['🐾', 'Take hers off'],
  pGown: ['🧥', 'Put it on'], pGownOff: ['🧥', 'Take it off'],
  otSwing: ['👐', 'Push the swing'], otLeaves: ['🍂', 'Kick the leaves'],
  pSleep: ['💤', 'Sleep'],
};
export const CONTEXT = overlayLabels(CONTEXT_EN, { ...ZH.CONTEXT, lostGet: LOST.keys.get[1] });
for (const [id, t] of Object.entries(DEFS)) {
  if (t.label) CONTEXT['use:' + id] = [t.icon, t.label];
  if (t.off) CONTEXT['stop:' + id] = [t.icon, t.off];
}

export function doorContext(door) {
  if (!door) return null;
  if (door.kind === 'crate') return door.open ? 'closeCrate' : 'openCrate';
  const what = door.kind === 'gate' ? 'Gate' : door.kind === 'garage' ? 'Garage' : 'Door';
  return (door.open ? 'close' : 'open') + what;
}
