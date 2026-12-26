import { TUNE } from './tune.js?v=f075809';
import { los, inRect } from './geom.js?v=f075809';
import { FUNNY, FUNNY_EN } from './funnywords.js?v=f075809';
import { FAR_WORDS, FAR_WORDS_EN } from './farwords.js?v=f075809';
import { DODGY, DODGY_EN } from './dodgywords.js?v=f075809';
import { BOSS, BOSS_EN } from './bosswords.js?v=f075809';
import { GOWN, GOWN_EN } from './gownwords.js?v=f075809';
import * as PARK from './parkwords.js?v=f075809';
import { LINES as CHAT, LINES_EN as CHAT_EN } from './chatwords.js?v=f075809';
import { PAIRS, PAIRS_EN } from './ownlifewords.js?v=f075809';
import * as OW from './ownerwords.js?v=f075809';
import { YOU, YOU_EN } from './discoverwords.js?v=f075809';
import { FIND, FIND_EN, FRIENDS, FRIENDS_EN } from './rewardwords.js?v=f075809';
import { LOOK, LOOK_EN, WHINE, WHINE_EN, TOSS, TOSS_EN, CAVE, CAVE_EN } from './smallfunwords.js?v=f075809';
import { CAT, CAT_EN } from './catwords.js?v=f075809';
import { SAY, SAY_EN } from './thingwords.js?v=f075809';

export const TAGS = {
  FUNNY: { dogVoice: 'here', strangers: 'here', alone: 'alone', bench: 'alone', jokes: 'fine', fence: 'fine', dogs: 'here' },
  TALK: 'here',
  NEXT_DOOR: 'fine',
  LIFE_WORDS: 'here',
  FAR_WORDS: { watch: 'no', alone: 'alone', two: 'no', tradie: 'no', walk: 'no', lot: 'no', her: 'no' },
  BOSS: { name: 'no', goal: 'no', dodge: 'no', hit: 'no', pull: 'no', throw: 'no', bark: 'no', prize: 'no', skip: 'no', you: 'no', her: 'reply', knock: 'no', lost: 'no', won: 'no', sign: 'no', shut: 'no', status: 'no', who: 'no',
    say: { what: 'no', notYou: 'no', breathe: 'no', now: 'no', thong1: 'no', round2: 'no', backup: 'no', whisk: 'no', phone1: 'no', lads: 'no', snacks: 'no', throwAt: 'no', barkAt: 'no', bin: 'no', mum: 'no', boss: 'no', round3: 'no', gown: 'no', rope: 'no', thought: 'no', minute: 'no', sorry: 'reply' },
    after: 'no', card: 'no' },
  DODGY: { names: 'no', deal: 'no', take: 'no', yes: 'no', no: 'no', stolen: 'reply', warn: 'no', oi: 'no', lane: 'no', signs: 'no', handy: 'no', mate: 'no', noDog: 'alone',
    drama: { couple: { out: 'no', back: 'no', worse: 'reply', up: 'no' }, police: { hello: 'here', bloke: 'no', worse: 'reply' },
      car: 'no', party: { hush: 'no', shout: 'no', bloke: 'no', worse: 'reply' } },
    after: 'fine', home: { mangoes: 'same', telly: 'no', gnome: 'no' } },
  PARK: { PEEMAIL: 'no', RETIREE: 'here', MISSING: 'no', GREET: 'here', TANGLE: 'reply', HEEL: 'here', FAMILY: ['here', 'here', 'reply', 'reply', 'reply', 'reply'],
    COURT_KID: ['no', 'here'], TAP: 'here', BALK: 'here', GIVE_IN: 'no', RETIREE_OUT: 'no', POCKETS: 'no', KEEP: 'no', SCREAM: 'reply', ROBBED: 'reply',
    GRUMBLE: 'reply', LOST: 'reply', EW: 'reply', MUD: 'reply', WET: 'reply', DRAGGED: 'reply', EASY: 'reply' },
  LOOSE: 'reply',
  CHAT: 'fine',
  PAIRS: { chain: 'fine', escape: 'fine', find: 'here', mess: 'fine', rain: 'fine' },
  TEXTS: { delivery: 'no', app: 'fine', partner: 'home' },
  FROM: { emily: 'fine', victor: ['fine', 'fine', 'home', 'fine', 'fine', 'fine', 'fine', 'fine'] },
  MISSED: 'no',
  MINE: { shoeCall: 'no', binTipped: 'same', sock: 'same', potDug: 'same', sausages: 'same', lunchStole: 'same', vacuum: 'no', yard: 'same', trickClick: 'here',
    nudge: 'here', wee: 'same', poo: 'same', grass: 'same', roll: 'same', dogFriend: 'here', cat: 'here', kid: 'here', passer: 'here', visitor: 'same', pool: 'same',
    couch: 'here', power: 'same', parcel: 'same', asleep: 'same', dizzy: 'same', sulk: 'here' },
  NEEDS: { coffee: ['fine', 'fine', 'fine', 'here'], meeting: 'fine', meetingOut: 'no', meetingPushed: 'no', walk: 'fine', lunch: 'fine', play: 'fine', call: 'fine', dinner: ['fine', 'same'] },
  LET_FINISH: 'here',
  QUIET: 'apart',
  QUIET_ALONE: 'alone',
  TWIST_THOUGHT: 'no',
  PUSHED: 'no', CHEW: 'fine', PARTNER: 'no', LOST: 'no', OUT: 'no', POWER: 'no',
  NEXT: { from: 'no', left: 'no', kept: 'fine', shredded: 'no', shred: 'same' },
  FOILED: 'same',
  LATER: 'same',
  TOILET: ['no', 'no', 'no', 'same'],
  ROASTS: 'no',
  THEIRS: { frenzy: 'reply', drag: 'reply', bolt: 'fine', bag: 'fine', late: 'no', lunch: 'fine', couch: 'reply', mud: 'fine', shoe: 'fine', bins: 'fine', pot: 'fine',
    sausages: 'fine', back: 'here', knock: 'reply' },
  NAG_MORE: { getUp: 'fine', backOut: 'home', backIn: 'home' },
  NAG: { getUp: 'fine', letOut: 'home', backOut: 'home', backIn: 'home', treats: 'home', choice: 'home', park: 'fine', coffee: 'home', walk: 'home', lunch: 'home', play: 'home', dinner: 'home' },
  WANTS: 'same',
  HINTS: 'fine',
  TEACH: { friend: 'here', parkOff: 'here' },
  NUDGE: 'fine',
  HANDS: 'fine',
  MESSAGES: { 'treat:empty': 'no', 'sit:no': 'reply', 'sit:sulk': 'reply', 'treat:ignored': 'reply', 'sit:asleep': 'reply', 'sit:grumpy': 'reply', escaped: 'fine',
    gotLead: 'no', 'stash:none': 'no', 'blocked:you': 'no', 'blocked:her': 'reply', 'blocked:someone': 'no', 'ask:kid': 'here', 'frenzy:lead': 'no', 'frenzy:free': 'no',
    lieDown: 'no', sitDown: 'no', 'feed:cantReach': 'fine', 'treat:hiding': 'reply', poolEdge: 'reply', rip: 'reply', noTug: 'reply', 'home:balk': 'here', 'fence:lock': 'here' },
  YOU: 'no',
  FIND: { found: 'no', scent: 'here', ball: 'no', frisbee: 'no', squeaky: 'no' },
  FRIENDS: { word: 'no', grumble: 'here' },
  LOOK: 'reply', WHINE: 'reply', TOSS: 'reply', CAVE: 'reply',
  CROWD: 'fine',
  MAIL_WORDS: 'no',
  CAT: 'no',
  GOWN: { partner: { you: 'no', her: 'here' }, neighbour: 'no', bloke: 'no', park: { you: 'no', her: 'here' }, thought: 'no' },
  SAY: { washer: 'no', doorbell: 'no', fetchOnLead: 'reply', noTug: 'reply', jog: 'no' },
};

const TOLD = [];
export function words(name, en, now) { TOLD.push([name, en, now]); }
export const TABLES = () => [
  ['FUNNY', FUNNY_EN, FUNNY], ['FAR_WORDS', FAR_WORDS_EN, FAR_WORDS],
  ['DODGY', DODGY_EN, DODGY], ['BOSS', BOSS_EN, BOSS], ['GOWN', GOWN_EN, GOWN], ['PARK', PARK.PARK_EN, PARK], ['CHAT', CHAT_EN, CHAT], ['PAIRS', PAIRS_EN, PAIRS],
  ...['TEXTS', 'FROM', 'MISSED', 'MINE', 'NEEDS', 'LET_FINISH', 'QUIET', 'QUIET_ALONE', 'TWIST_THOUGHT', 'PUSHED', 'CHEW', 'PARTNER', 'LOST', 'OUT', 'POWER', 'NEXT', 'FOILED', 'LATER', 'TOILET', 'ROASTS', 'THEIRS',
    'NAG', 'NAG_MORE'].map(n => [n, OW[n + '_EN'], OW[n]]),
  ['YOU', YOU_EN, YOU], ['FIND', FIND_EN, FIND], ['FRIENDS', FRIENDS_EN, FRIENDS], ['LOOK', LOOK_EN, LOOK], ['WHINE', WHINE_EN, WHINE], ['TOSS', TOSS_EN, TOSS], ['CAVE', CAVE_EN, CAVE],
  ['CAT', CAT_EN, CAT], ['SAY', SAY_EN, SAY], ...TOLD,
].map(([name, en, now]) => ({ name, en, now, tags: TAGS[name] }));

let MAP = null;
function map() {
  const out = new Map(), names = ['Victor', 'Emily'];
  const put = (text, tag) => { if (text.includes('{Name}')) for (const n of names) out.set(text.replaceAll('{Name}', n), tag); out.set(text, tag); };
  const walk = (en, now, tag) => {
    if (typeof now === 'string') { if (tag) put(now, tag); return; }
    if (en && typeof en === 'object' && now) for (const k of Object.keys(en)) walk(en[k], now[k], typeof tag === 'string' ? tag : tag && tag[k]);
  };
  for (const t of TABLES()) walk(t.en, t.now, t.tags);
  return out;
}
export const tagOf = text => (MAP || (MAP = map())).get(text) || null;

export function atHome(ctx, x, z) {
  const w = ctx.world, b = w && w.bounds, drive = w && w.rooms && w.rooms.driveway;
  return !!b && z > b.houseZFrom && x > b.houseX[0] && x < b.houseX[1] && !(drive && inRect(x, z, drive));
}

const NONE = [];
const T = () => TUNE.withHer;
const on = game => !!game.parkChaosOn && !game.asPeanut && !!game.dog;
const sees = (game, a, b) => los(a.x, a.z, b.x, b.z, game.sightRects || NONE);
const home = (game, b) => atHome(game, b.x, b.z);
const inside = (game, b) => { const w = game.world; for (let i = 0; i < w.indoor.length; i++) if (inRect(b.x, b.z, w.rooms[w.indoor[i]])) return true; return false; };
const shutIn = game => { const d = game.dog, c = game.crate; return !!c && !c.door.open && !d.letIn && !d.onLead && inRect(d.x, d.z, game.world.rooms.laundry); };

export function hereWith(game, p = game.owner, near = T().near) {
  if (!on(game)) return true;
  const d = game.dog;
  if (p === d || (p === game.owner && d.onLead)) return true;
  return !shutIn(game) && Math.hypot(p.x - d.x, p.z - d.z) <= near && sees(game, p, d);
}
export function hears(game, p) {
  if (!on(game) || p === game.owner) return true;
  const o = game.owner;
  return (inside(game, o) && inside(game, p)) || (Math.hypot(p.x - o.x, p.z - o.z) <= T().hear && sees(game, o, p));
}
export const alone = game => on(game) && Number.isFinite(game.fence) && game.owner.z < game.fence && !hereWith(game);

const RULES = {
  here: (g, p, near) => hereWith(g, p, near) && hears(g, p),
  same: g => (home(g, g.owner) && home(g, g.dog)) || hereWith(g),
  home: g => home(g, g.dog) && !g.dog.loose,
  apart: g => home(g, g.owner) && home(g, g.dog) && !hereWith(g),
  alone: g => !hereWith(g),
};
export const fresh = (game, text) => !game.parkChaosOn || !game.heard || !game.heard.has(text);
export function once(game, text) {
  if (!fresh(game, text)) return false;
  if (game.parkChaosOn) (game.heard || (game.heard = new Set())).add(text);
  return true;
}
export function sayable(game, text, p = game.owner, near = undefined) {
  if (!on(game)) return true;
  const rule = RULES[tagOf(text)];
  return !rule || rule(game, p || game.owner, near);
}
