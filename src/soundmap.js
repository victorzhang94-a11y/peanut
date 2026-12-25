import { TUNE } from './tune.js?v=49f6089';
import { aiSide } from './tugmatch.js?v=49f6089';
import { IDS } from './thingwords.js?v=49f6089';
import { deskFor } from './work.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { moodK } from './parkwalk.js?v=49f6089';
import { tapBowl } from './parkplaces.js?v=49f6089';
import { RECORDINGS } from './recordings.js?v=49f6089';
import { inRect } from './geom.js?v=49f6089';
import { nextBox } from './nextparcel.js?v=49f6089';
import { distToPath, PATH_W, LOOP_W } from './scenery.js?v=49f6089';
import { lineOf, wordsOf, voiceOf, planOf } from './mumble.js?v=49f6089';
import { gustHeard } from './gusts.js?v=49f6089';
import { inLane } from './dodgyhouse.js?v=49f6089';
import { robotMade } from './jobs.js?v=49f6089';

const S = TUNE.sound;
export const BEDS = ['snore', 'birds', 'kids', 'tv', 'washer', 'hose', 'shower', 'vacuum', 'pool', 'putter', 'sprinkler', 'clippers', 'breeze', 'chimes', 'mower', 'crickets',
  'wind', 'traffic', 'rain', 'fridgeHum', 'clock', 'radio', 'farKids', 'cicadas', 'farThud', 'farTune', 'farCar'];
const LANE_DOOR = [TUNE.farStreet.lane.door, TUNE.farStreet.lane.z[1]];
const WORLD = ['fridgeHum', 'clock', 'radio', 'farKids', 'cicadas'];
const PLAYS = 16;
const OUTSIDE = new Set(['street', 'car', 'park', 'kids', 'air']);
const MURMURS = new Set(['voice', 'kidVoice', 'mutter']);
const CRIES = new Set(['shout', 'oi', 'oof', 'whoa', 'whoop', 'squeal', 'groan', 'phew', 'grunt', 'peanutCall', 'heSighs', 'chuckle', 'shush', 'gape']);
const QUIET = 0.004;

export const EVENTS = {
  horn: ['horn', 'horn'], nearMiss: ['screech', 'horn'], closeCall: null, retry: null, lieDown: null,
  kicked: ['kick', 'ball'], thrown: ['toss', 'ball'], 'ask:kid': ['kidVoice', 'kid'], chat: ['voice', 'helper'],
  hug: ['hug', 'you'], 'hug:join': ['yip', 'her'], joined: null, 'swim:in': ['splash', 'you'], 'swim:out': ['drip', 'you'],
  'visitor:came': ['doorbell', 'front'], 'visitor:greeted': ['voice', 'visitor'], 'visitor:gone': null, dayEnd: null,
  tuckIn: ['click', 'you'],
  jumpIn: ['splash', 'helper'], climbOut: ['drip', 'helper'], 'splash:helper': ['splash', 'helper'],
  'pool:shake': ['shake', 'her'], 'chaos:pool': null, 'chaos:dodge': null,
  unsnagged: null, gotLead: ['clip', 'you'], leadOn: ['clip', 'her'], leadOff: ['clip', 'her'],
  'treat:coming': ['toss', 'you'], 'treat:lying': ['toss', 'you'], 'treat:hiding': ['toss', 'you'], 'treat:empty': null,
  'sit:yes': ['sitCall', 'you'], 'sit:no': ['sitCall', 'you'], 'sit:ask': ['sitCall', 'you'],
  pull: null, 'feed:feeding': ['kibble', 'her'], 'feed:cantReach': null, okay: null,
  'food:up': ['pop', 'you'], 'food:fill': ['kibble', 'you'], 'food:filled': ['pop', 'you'],
  'fed:dinner': null, 'dinner:late': null,
  fed: null, woke: ['yawn', 'her'], bolted: ['bark', 'her'], escaped: null, hi: ['yip', 'her'],
  'back:thud': ['thump', 'her', 0.7], 'back:yip': ['yip', 'her'],
  gotUp: ['cushion', 'you', 0.5], 'cancel:': ['click', 'you', 0.5], 'item:back': ['pop', 'you'], 'stash:get': ['pop', 'you'],
  'stash:put': ['pop', 'you'], 'sock:back': ['pop', 'you'], dropped: ['thump', 'her', 0.3], hiss: ['hiss', 'her', 0.6],
  'tow:stumble': ['oof', 'you', 0.6],
  'doing:': ['click', 'you', 0.3],
  frenzy: ['bark', 'her'], bite: ['snap', 'her'], 'bite:ow': ['oof', 'you'], calmed: ['huff', 'her'], needs: ['whine', 'her'], business: null, accident: null,
  leadGrab: null,
  'bite:tell': ['growl', 'her'], blocked: ['snap', 'her', 0.5], whiff: null,
  nailed: ['nailed', 'ui'],
  'foiled:try': ['scrabble', 'her', 0.6], 'foiled:sniff': ['snuffle', 'her', 0.8], 'foiled:look': null,
  'later:nap': null, 'later:feet': null, 'later:table': null, 'later:show': null,
  'frenzy:nip': ['snap', 'her'], 'frenzy:block': ['snap', 'her', 0.5],
  close: null,
  surge: ['yip', 'her'], 'surge:caught': null,
  'tug:start:toy': ['growl', 'her'], 'tug:start:lead': ['growl', 'her'], 'tug:lead': null, 'tug:warn': null,
  'tug:start:stick': ['growl', 'her'], 'stick:tug': null, 'stick:pick': ['snap', 'her', 0.6],
  'ball:bring': ['toss', 'her'], 'ball:peel': null, 'ball:switch': ['yip', 'her'],
  'picnic:in': null, 'picnic:out': null, 'picnic:crumb': null, 'picnic:beg': ['softWhine', 'her'], 'picnic:gulp': ['crunch', 'her', 0.6],
  'picnic:raid': ['clatter', 'picnic'], 'picnic:ate': ['munch', 'her'], 'picnic:dropped': ['flop', 'her', 0.5],
  'picnic:pulled': ['clatter', 'picnic'],
  'lead:grab': ['clip', 'her'], 'lead:given': ['voice', 'you'],
  'lead:notMe': ['voice', 'helper'],
  'lead:walk': ['voice', 'you'], 'lead:after': ['voice', 'you'], 'lead:justWent': ['voice', 'you'], 'lead:enough': ['voice', 'you'],
  'court:loose': ['kick', 'courtBall'], 'court:nosed': ['kick', 'courtBall', 0.6], 'court:back': ['kidVoice', 'courtKid'],
  'lap:done': ['tailThump', 'her', 0.8],
  'lap:up': ['tailThump', 'her', 0.8],
  'tap:drink': null, 'tap:splash': ['splash', 'her'], 'tap:dry': ['lick', 'her'], 'tap:hog': ['chuckle', 'tap'],
  'home:balk': ['grouch', 'her'], 'home:coaxed': null, 'home:gaveIn': ['sigh', 'her'], 'carry:up': ['oof', 'you'],
  'carry:down': ['huff', 'her', 0.6],
  'prize:drop': ['thump', 'her', 0.4], 'arrive:lap': ['romp', 'her'], 'arrive:drink': null, 'arrive:flop': ['drowse', 'her'],
  'tug:yank': ['scrabble', 'her'], 'tug:grunt': ['grunt', 'you'], 'tug:end': ['snap', 'her'], 'tug:leg': ['growl', 'her'],
  clatter: ['clatter', 'her'], burst: ['rip', 'her'], scrabble: ['scrabble', 'her'], rolled: ['grumble', 'her'], thump: ['thump', 'her'],
  pat: ['sigh', 'her'], belly: ['sigh', 'her'], munch: ['crunch', 'her'], snap: ['snap', 'her'], oi: ['oi', 'you'],
  'wreck:': null, snatched: null, snuffled: null, caught: null, 'hop:couch': ['thump', 'her', 0.4],
  hopped: null,
  gust: ['huff', 'her', 0.5], flop: ['sigh', 'her'],
  'bins:out': ['thump', 'her', 0.4], 'bins:in': ['thump', 'her', 0.4],
  'caught:stare': null, 'caught:sigh': ['heSighs', 'you'], 'caught:took': null, 'caught:unstash': null,
  'body:shake': ['shake', 'her'], 'body:sneeze': ['huff', 'her', 0.6], 'body:scratch': null, 'body:bow': null,
  'habit:yawn': ['yawn', 'her'], 'habit:sniffAir': ['snuffle', 'her', 0.5], 'habit:flop': ['sigh', 'her'], 'habit:shake': ['shake', 'her'],
  'habit:drip': ['drip', 'her', 0.3], 'habit:circle': null, 'habit:stretch': null, 'habit:scratch': null, 'habit:tilt': null, 'habit:zoomies': null,
  'caught:big': ['oi', 'you'], 'caught:dodge': ['oof', 'you'], 'caught:got': ['voice', 'you'], 'caught:gaveUp': ['heSighs', 'you'],
  'caught:accident': ['oi', 'you'], 'accident:found': ['voice', 'you'], 'accident:wipe': ['spray', 'you', 0.5],
  thought: null, 'accident:wee': null, 'accident:poo': null, 'accident:out': null, 'accident:clean': null,
  'wreck:wheelie': ['clatter', 'her'], 'wreck:tiles': ['clatter', 'her'], 'chase:leaves': null, stash: null,
  'pen:hop': ['scrabble', 'her', 0.5], 'pen:over': ['thump', 'her', 0.6], 'pen:back': ['thump', 'her', 0.4],
  'bench:jump': ['clatter', 'her', 0.5], 'bench:ate': ['munch', 'her'], 'plate:gone': ['voice', 'you'],
  'called:desk': null, 'called:': ['voice', 'you'], 'chain:': null, 'tub:raid': ['munch', 'her'],
  'chain:take': ['nailed', 'ui'],
  strut: ['tailThump', 'her', 0.8], 'react:take': ['nailed', 'ui'], 'react:hands': ['oi', 'you'], 'react:groan': ['heSighs', 'you'],
  'wriggle:on': ['yip', 'her'], 'wriggle:free': ['nailed', 'ui'], 'wriggle:lost': null,
  'box:left': null, 'box:drag': ['scrabble', 'her', 0.4], 'box:shred': ['rip', 'her'],
  'rat:on': ['squeak', 'her', 0.5], 'rat:down': ['scrabble', 'her', 0.5], 'rat:gone': null, 'chased:rat': ['squeak', 'her'],
  'surprise:lizard': null, 'surprise:magpies': ['warble', 'her', 0.6], 'surprise:moth': null, 'surprise:sprinkler': ['spray', 'her', 0.6],
  'surprise:flyer': ['swish', 'her', 0.5], 'surprise:ball': ['thump', 'her', 0.4],
  'secret:show': ['snuffle', 'her', 0.8], 'secret:found': ['tailThump', 'her', 0.64],
  'chased:lizard': null, 'chased:magpies': ['flap', 'her', 0.8], 'chased:moth': null, 'chased:sprinkler': null, 'chased:flyer': null,
  'fence:chase': null, 'fence:join': null, 'fence:together': null, 'fence:give': ['scrabble', 'her', 0.4], 'fence:swap': ['squeak', 'her'],
  'fence:ballOver': ['thump', 'her', 0.4], 'yard:sniff': ['snuffle', 'her', 0.8],
  'fence:lock': null, 'fence:bark': ['bark', 'her'], 'fence:tug': null, 'fence:out': ['huff', 'her'],
  whine: ['whine', 'her'], bigBark: ['bark', 'her'], yelp: ['voice', 'you'], ripped: ['clip', 'her'], wonPull: null, 'tow:end': null, getaway: null, 'getaway:dodge': ['oof', 'you'], 'getaway:caught': ['voice', 'you'],
  scraps: ['munch', 'her'], slipped: null,
  grazed: null,
  'her:graze': null, 'her:nap': null, 'her:dizzy': null, 'her:parcelGo': null,
  'heard:meeting': null, 'heard:call': null, 'her:couch': null,
  'her:dinner': null,
  'boss:': null,
  'xmas:tune': ['carol', 'xmas'],
  'lane:': null, 'lane:creak': ['gate', 'lane'], 'lane:rattle': ['jar', 'lane'], 'lane:knock': ['knock', 'lane'], 'lane:ring': ['ring', 'lane'], 'lane:dark': ['click', 'lane'], 'lane:door': ['door', 'lane'],
  'dodgy:': null, 'dodgy:fish': ['squeak', 'her', 0.6], 'dodgy:mango': ['munch', 'her'], 'dodgy:ate': ['munch', 'her'],
  'talk:': null,
  'kids:called': null, 'uproar:scream': null,
  'grab:': ['pop', 'her'], 'stole:': ['pop', 'her'],
  'owner:call': null, 'owner:sorry': null,
  'uproar:lost': null,
  'stir:up:': ['growl', 'her', 0.8], 'stir:up2:': ['bark', 'her', 1.2],
  'stir:lunge:': null,
  'pwreck:': ['pop', 'her'],
  'uproar:ew': null,
  'flock:hit': ['flap', 'struck'],
  'muddied:': null,
  drank: null, 'wetted:': null,
  shook: ['shake', 'her'],
  'frisbee:caught': null,
  'game:wrecked': null,
  chewed: ['munch', 'her'], dug: null, took: ['voice', 'you'],
  outing: null, walk: null, 'big:': null, 'want:': null, fetched: null, dropBall: ['toss', 'her'], lap: null,
  sprint: null, giggle: ['squeal', 'her'], laugh: ['voice', 'her'], grabbed: ['pop', 'her'],
 
  stole: null, buried: null, wrecked: ['kick', 'her'], shredded: null, scatter: ['bark', 'her'], splash: ['splash', 'her'],
  tp: null, taken: null, 'crash:': ['yip', 'her'], 'chase:': ['yip', 'her', 0.6],
 
  'opened:': null, 'closed:': null, 'blocked:': null, 'leftOpen:': null, 'bumped:peanut': ['screech', 'her'], 'bumped:': null, 'used:': null,
  'moment:': null, 'jumped:': ['yip', 'her'], 'lunged:': ['bark', 'her'], 'urge:': null, 'bark:': null,
  'stop:': ['click', 'you'], 'use:': null, 'treat:': null, 'feed:': null, 'sit:': null, 'tug:': null,
  wee: ['trickle', 'her'], poo: null, weed: null, pooed: null, kickback: ['kickback', 'her'], pickUp: ['rustle', 'you'],
  bagged: null, binned: ['clang', 'bin'], 'poo:oi': ['oi', 'crowd'], 'poo:mutter': ['mutter', 'crowd'], 'poo:': null,
  'need:': null, 'spot:': null,
  lick: ['lick', 'her'], drinking: ['slurp', 'her'], drink: null, pant: ['pant', 'her'], cooled: null, sigh: ['sigh', 'her'], yawn: ['yawn', 'her'],
  grumpy: ['grouch', 'her'],
  answered: null, ignored: null, 'treat:ignored': ['toss', 'you'],
  'work:moment': null, 'work:buzz': ['buzz', 'desk'], 'work:meeting': null, 'work:call': null,
  'work:ring': ['ring', 'you'], 'work:urgent': ['ring', 'you'], 'work:heard': ['shush', 'you'], 'work:nudge': ['huff', 'her'],
  'work:yawn': ['gape', 'you'], 'work:coffee': ['coffee', 'you'], 'work:leave': ['click', 'you'], 'work:late': null,
  'work:act:type': ['keys', 'you'], 'work:act:facepalm': ['palm', 'you'], 'work:act:headdesk': ['thump', 'you'],
  'work:act:stare': ['heSighs', 'you'], 'work:act:leanback': ['creak', 'you'], 'work:act:holdup': ['yip', 'her'],
  'work:': null,
  'job:start:water': ['spray', 'you'], 'job:done:water': ['drip', 'you'],
  'job:start:weeds': ['rip', 'you', 0.5], 'job:done:weeds': ['thump', 'you', 0.4],
  'job:start:leaves': ['swish', 'you'], 'job:done:leaves': ['clang', 'you', 0.6],
  'job:start:washing': ['pegs', 'you'], 'job:done:washing': ['cushion', 'you', 0.6],
  'job:start:bowl': ['pour', 'you'], 'job:done:bowl': ['slurp', 'her'],
  'job:start:skim': ['swish', 'you'], 'job:done:skim': ['drip', 'you'],
  'job:start:chewed': ['swish', 'you'], 'job:done:chewed': ['rustle', 'you'],
  'job:start:mud': ['mopSqueak', 'you'], 'job:done:mud': ['drip', 'you'],
  'job:start:parkTap': ['tapTurn', 'you'], 'job:done:parkTap': ['splash', 'you'],
  'job:start:tidy': ['pegs', 'you', 0.6], 'job:done:tidy': ['cushion', 'you', 0.5],
  'job:start:poo': null, 'job:done:poo': null,
  'job:start:binsOut': ['thump', 'you', 0.5], 'job:done:binsOut': ['clang', 'you', 0.6],
  'job:start:binsIn': ['thump', 'you', 0.5], 'job:done:binsIn': ['clang', 'you', 0.6],
  'job:start:spill': ['swish', 'you'], 'job:done:spill': ['rustle', 'you'],
  'job:start:repot': ['rip', 'you', 0.5], 'job:done:repot': ['thump', 'you', 0.4],
  'job:start:washIn': ['pegs', 'you'], 'job:done:washIn': ['cushion', 'you', 0.6],
  'clean:rinse': ['trickle', 'you'], 'clean:empty': ['rustle', 'you'],
  'bins:tipped': ['clatter', 'her'], 'bins:chase': ['bark', 'her'],
  'garden:wet': null, 'garden:dig': ['scrabble', 'her'], 'garden:dug': null, 'garden:buried': null, 'garden:found': null, 'garden:mud': null,
  'discover:spot': null, 'discover:nose': ['snuffle', 'her', 0.6], 'discover:sniff': ['snuffle', 'her', 0.8], 'discover:dig': ['scrabble', 'her', 0.6],
  'discover:carry': ['tailThump', 'her', 0.7],
  'touch:wobble': ['knock', 'touch', 0.5], 'touch:lamp': ['knock', 'touch', 0.35], 'touch:plant': ['rustle', 'touch', 0.6],
  'touch:squash': ['cushion', 'touch', 0.7], 'touch:hum': ['fridge', 'touch', 0.5], 'touch:rattle': ['jar', 'touch', 0.6],
  'touch:curtain': ['swish', 'touch', 0.4], 'touch:board': ['creak', 'touch', 0.5],
  'touch:washing': ['swish', 'touch', 0.6], 'touch:pegs': ['pegs', 'touch', 0.5], 'touch:leaves': ['rustle', 'touch', 0.7],
  'touch:splash': ['splash', 'touch', 0.6], 'touch:pile': ['rustle', 'touch', 1], 'touch:swing': ['creak', 'touch', 0.45],
  'touch:drip': ['drip', 'touch', 0.6],
  'toy:roll': ['kick', 'toy', 0.5], 'toy:bounce': ['thump', 'toy', 0.3], 'toy:slide': ['scrabble', 'toy', 0.4], 'toy:tip': ['thump', 'toy', 0.6],
  'toy:squash': ['cushion', 'toy', 0.6], 'toy:flip': ['flop', 'toy', 0.4], 'toy:crinkle': ['rustle', 'toy', 0.7], 'toy:shake': ['shake', 'toy', 0.5],
  'toy:tear': ['rip', 'toy', 0.8],
  'otouch:curtain': ['swish', 'touch', 0.8], 'otouch:fluff': ['cushion', 'touch', 1], 'otouch:lamp': ['click', 'touch', 0.6],
  'otouch:swing': ['creak', 'touch', 0.7], 'otouch:leaves': ['rustle', 'touch', 1],
  'rain:start': null, 'rain:stop': null,
  'chain:leaves': ['rustle', 'touch', 1], 'chain:socks': ['cushion', 'touch', 0.5], 'chain:papers': ['swish', 'touch', 0.7],
  'chain:biscuit': ['kibble', 'touch', 0.5], 'chain:roll': ['kick', 'touch', 0.35], 'chain:plop': ['splash', 'touch', 0.8],
  'chain:yip': ['yip', 'her', 0.8], 'chain:crunch': ['crunch', 'her', 0.8], 'chain:hiss': ['hiss', 'cat'],
  'grubby:on': null, 'grubby:clean': ['splash', 'her'], 'grubby:shake': ['shake', 'her'], 'grubby:couch': ['wriggle', 'her'],
  'text:in': ['buzz', 'you'],
  'vac:auto': null, 'vac:stuck': ['click', 'vac'], 'vac:beep': ['microwave', 'vac'], 'yap:bark': ['bark', 'her'], 'yap:alarm': ['bark', 'her'], 'vac:freed': ['click', 'vac'],
  'vac:sent': ['click', 'vac'], 'vac:cleaned': ['click', 'vac'], 'vac:sock': ['click', 'vac'], 'vac:ride': ['yip', 'her'],
  'fridge:open': ['fridge', 'fridge'], 'fridge:beep': ['microwave', 'fridge'], 'fridge:sausages': ['munch', 'her'], 'fridge:shut': ['fridge', 'fridge'],
  'lunch:out': ['fridge', 'you'], 'lunch:chop': ['knock', 'you'],
  'cook:start': ['click', 'you'], 'cook:drop': ['toss', 'you'], 'cook:stole': ['snap', 'her'], 'cook:grab': null, 'cook:share': null, 'cook:eat': null, 'cook:done': null, 'cook:off': null,
  'game:start': ['click', 'you'], 'game:nudge': ['huff', 'her'], 'game:settled': ['sigh', 'her'], 'game:givein': ['cushion', 'you'], 'game:end': null,
  'sink:on': null, 'sink:off': null, 'sink:overflow': null, 'sink:splash': ['splash', 'her'],
  'stove:on': null, 'stove:off': null, 'stove:smoke': null, 'stove:beep': ['microwave', 'alarm'], 'stove:quiet': null,
  'coffee:made': null, 'coffee:sip': null, 'coffee:done': null,
  'coffee:together': ['coffee', 'you'], 'partner:five': ['palm', 'helper'], 'partner:laugh': ['chuckle', 'helper'], 'partner:point': ['voice', 'helper'], 'partner:wave': null, 'partner:film': null,
  'greet:door': ['softWhine', 'her'], 'feet:on': ['sigh', 'her'], 'feet:off': null, 'my:thought': null, 'quiet:thought': null, 'my:twist': null, 'my:need': null, 'my:need:there': null, 'my:toilet': null, 'toilet:in': null, 'toilet:out': null, 'toilet:wait': null,
  'sock:grab': ['yip', 'her'], 'sock:caught': ['voice', 'you'],
  'hose:yip': ['yip', 'her', 0.7], 'hose:lunge': ['scrabble', 'her', 0.6],
  'recall:call': ['voice', 'you'], 'recall:come': ['yip', 'her', 0.6], 'recall:look': ['snuffle', 'her', 0.4], 'recall:whine': ['whine', 'her'], 'toss:throw': ['toss', 'you'], 'toss:catch': ['yip', 'her', 0.5], 'toss:bonk': ['thump', 'her', 0.35], 'toss:fumble': ['scrabble', 'her', 0.5], 'eyes:on': ['softWhine', 'her'], 'eyes:treat': ['voice', 'you'], 'eyes:pat': ['sigh', 'her'],
  'hose:cuddle': ['wriggle', 'her'], 'tiles:settled': ['sigh', 'her'], 'nap:start': ['drowse', 'her'], 'nap:cuddle': null, 'nap:up': null,
  'pot:dig': ['scrabble', 'her'], 'pot:dug': null, 'pot:saved': null, 'yard:in': null,
  'pot:moved': ['cushion', 'you'],
  'stash:found': ['cushion', 'you'], 'stash:none': null,
  'trick:try': null, 'trick:click': ['yip', 'her'], 'trick:show': ['yip', 'her', 0.6],
  'job:help': ['yip', 'her'], 'job:chew': ['munch', 'her'], 'job:sweet': ['tailThump', 'her', 0.8],
  'chair:sit': ['creak', 'you'], 'chair:up': ['creak', 'you'], 'chair:cuddle': ['drowse', 'her'],
  'bench:sit': ['creak', 'you'], 'bench:up': ['creak', 'you'],
  'sniff:done': ['huff', 'her'], 'sniff:thought': ['grumble', 'her'], 'sniff:cut': ['whine', 'her'],
  'agenda:whine': ['softWhine', 'her'], 'agenda:sulk': ['sigh', 'her'], 'agenda:reached:': ['yip', 'her'], 'agenda:friend': null,
  'find:ball': ['squeak', 'her'], 'find:stick': ['snap', 'her'], 'find:chip': ['crunch', 'her'],
  'heel:on': ['tailThump', 'her', 0.8], 'heel:praise': ['voice', 'her'],
  'retiree:biscuit': ['chuckle', 'retiree'], 'retiree:missing': ['softWhine', 'her'], greet: ['snuffle', 'her'], 'tangle:laugh': ['chuckle', 'you'],
  'agenda:won': ['heSighs', 'you'], 'scent:show': ['snuffle', 'her', 0.8], 'scent:found': ['tailThump', 'her', 0.64],
  'retiree:trick': null, 'retiree:pockets': ['yip', 'her'],
  'keep:grab': ['grunt', 'you', 0.7], 'keep:dodge': ['chuckle', 'you'], 'keep:caught': ['voice', 'you'],
  'keep:throw': ['toss', 'you'], 'keep:done': null, 'spot:peemail': null,
  'stretch:start': ['cushion', 'you', 0.6], 'stretch:pose': ['sigh', 'you'], 'stretch:join': ['lick', 'her'], 'stretch:up': ['cushion', 'you', 0.6],
  cuddle: null, 'bed:back': ['cushion', 'you', 0.6], 'bed:curl': ['drowse', 'her'],
  'job:': null, 'chair:': null, 'stretch:': null,
  'call:postie': null, 'call:parcel': ['doorbell', 'front'], 'call:cat': ['meow', 'cat'], 'call:magpies': ['warble', 'magpies'],
  'call:sprinklers': null, 'call:kids': ['whoop', 'kids'], 'call:gardener': null, 'call:': null,
  'postie:bark': ['bark', 'her'], 'postie:drop': ['rustle', 'postie'], 'postie:pick': ['rustle', 'you'], 'postie:cheers': ['voice', 'postie'],
  'postie:grab': ['rip', 'her'], 'postie:blown': null,
  'calls:post': ['letterbox', 'postie'], 'calls:ring': ['doorbell', 'front'], 'calls:signed': ['voice', 'parcel'], 'calls:back': null,
  'calls:meow': ['meow', 'cat'], 'calls:hiss': ['hiss', 'cat'], 'calls:bark': ['bark', 'her'], 'friend:bark': ['bark', 'her'], 'friend:run': ['yip', 'her'], 'fence:': null,
  'bike:bell': ['bikeBell', 'bike'], 'street:cat': ['meow', 'streetCat'], 'street:moveOn': ['huff', 'her'], 'street:catGone': null,
  'wrap:pole': ['clip', 'her'], 'wrap:twice': ['clip', 'her', 0.6], 'wrap:free': ['huff', 'her'],
  'treecat:meow': ['meow', 'her'], 'treecat:up': null, 'treecat:hiss': ['hiss', 'her'], 'treecat:swat': ['yip', 'her'],
  'parkfind:scent': ['snuffle', 'her', 0.8], 'parkfind:found': null, friends: null, 'friends:grumble': ['growl', 'her', 0.5],
  'bike:held': null, 'caught:': null,
  'ball:back': null,
  'lost:need': null, 'lost:found': null,
  'out:bolt': null, 'out:bark': ['bark', 'her'], 'out:jingle': ['jingle', 'her'], 'out:found': null,
  'power:off': ['click', 'you'], 'power:on': ['fridge', 'you'],
  'nextParcel:left': ['doorbell', 'front'], 'nextParcel:shred': ['rip', 'her'], 'nextParcel:collected': ['doorbell', 'front'],
  'calls:warble': ['warble', 'magpies'],
  'sniff:find': ['snuffle', 'her'], 'ear:perk': null,
  'sniff:got': ['tailThump', 'her', 0.8],
  'life:pram': ['voice', 'life'], 'life:wave': ['voice', 'life'], 'life:possum': ['hiss', 'life', 0.6],
  'life:pat': ['sigh', 'her', 0.7],
  'own:pat': ['sigh', 'her', 0.6], 'own:laugh': ['chuckle', 'helper', 0.8],
  'own:greet': null, 'own:chat': null, 'own:read': null, 'own:call': null, 'own:porch': null, 'own:fidget': null, 'own:checkPhone': null, 'own:armsUp': null, 'own:sip': null,
  'life:possumOff': ['scrabble', 'life', 0.5], 'life:bark': ['bark', 'her'], 'life:ducks': ['flap', 'life'], 'life:birds': ['flap', 'life', 0.6],
  'life:lizard': ['scrabble', 'life', 0.35],
  'calls:flap': ['flap', 'magpies'], 'calls:shake': ['shake', 'her'], 'calls:squeal': ['squeal', 'sprinklers'],
  'calls:yelp': ['voice', 'sprinklers'], 'calls:wave': ['voice', 'gardener'], 'calls:huff': ['huff', 'her'], 'calls:': null,
  'moment:toy': ['squeak', 'her'], 'moment:lapCall': ['drowse', 'her'], 'moment:wiggle': ['wriggle', 'her'],
  'moment:kneeHead': ['snuffle', 'her'], 'moment:couchCurl': ['tailThump', 'her'],
  'herwant:': ['softWhine', 'her'], herwhine: ['softWhine', 'her'], 'got:': ['tailThump', 'her', 0.8],
  'mood:peanut': ['peanutCall', 'you'], 'mood:sigh': ['heSighs', 'you'], 'mood:smile': ['chuckle', 'you'],
  'mood:yard': ['peanutCall', 'you'], 'mood:flap': ['click', 'you'], 'mood:flapOpen': null, 'flap:bump': ['knock', 'her'],
  'mood:share': ['crunch', 'her'], 'mood:': null, bedUp: null,
  'moment:treatJar': ['crunch', 'her'], 'moment:secondWalk': ['wriggle', 'her'], 'moment:onBed': ['tailThump', 'her'],
  'trigger:': null, lock: null, 'park:rumble': ['rumble', 'her'], 'park:keen': ['keen', 'her'], 'park:squeal': ['squeal', 'trigger'],
  'park:huff': ['shrug', 'her'], missed: ['bark', 'her'], 'park:gulp': ['crunch', 'her'], 'park:hiss': ['hiss', 'parkCat'], 'park:': null,
  'treat:lure': null,
  'loose:bite': ['snap', 'her'], 'loose:bump': ['oof', 'struck'], 'loose:complain': ['shout', 'struck'],
  drag: ['whoa', 'you'], rip: null, knocked: null, stagger: ['oof', 'struck'], flat: ['flop', 'struck'], sitDown: ['kidVoice', 'struck'],
  glare: ['shout', 'struck'], chase: ['romp', 'her'], 'romp:bark': ['romp', 'her'], 'romp:shout': ['shout', 'chaser'],
  'romp:grab': ['shout', 'chaser'], 'romp:bow': null, 'romp:pant': ['pant', 'her'], 'romp:end': null, 'romp:': null,
  leave: ['mutter', 'leaving'], bowled: ['oof', 'you'],
  'wrestle:box': ['scrabble', 'her', 0.5], 'wrestle:slam': ['thump', 'her', 0.6], 'wrestle:roll': ['romp', 'her'],
  'wrestle:bark': ['bark', 'her', 0.8], 'slats:rattle': ['knock', 'her', 0.6],
  'bag:burst': ['splat', 'you'], 'bag:splat': null, 'bag:buzz': ['flies', 'you'], 'bag:groan': ['groan', 'you'],
  'bag:waft': ['phew', 'you'], 'bag:nose': ['snuffle', 'her'],
  'poo:buzz': ['flies', 'you'], 'poo:home': null, 'poo:binned': null, 'poo:sniff': null,
  'lawn:throw': ['toss', 'lawnBall'], 'lawn:land': ['kick', 'lawnBall'], 'lawn:fetch': null, 'lawn:': null,
};
const USE = { couch: 'cushion', tv: 'click', lights: 'click', vacuum: 'click', coffee: 'coffee', fridge: 'fridge',
  treats: 'jar', water: 'pour', sink: 'tapTurn', stove: 'click', shower: null, teeth: 'brush', toilet: null, dress: 'cushion', makeup: 'click', computer: 'typing', washer: 'click', letterbox: 'letterbox', doorbell: 'doorbell', ball: null,
  tug: null, hose: 'click', pool: null };
for (const id of IDS) EVENTS['use:' + id] = USE[id] ? [USE[id], 'use'] : null;
EVENTS['used:toilet'] = ['flush', 'use'];
const PREFIXES = Object.keys(EVENTS).filter(k => k.endsWith(':'));
const DOOR = { door: ['door', 'doorShut'], slider: ['slider', 'slider'], gate: ['gate', 'gateShut'], garage: ['garage', 'garage'],
  crate: ['crate', 'crate'] };
const ENTER = { wait: 'whine', hide: 'whine', plant: 'whine', sleep: 'huff', growl: 'growl', sniff: 'snuffle' };
export const AS_PEANUT = { 'tug:warn': ['grunt', 'you'], 'tug:grunt': ['growl', 'her'], 'tug:yank': ['scrabble', 'you'] };
const NOT_OURS = new Set(['bag:groan', 'bag:waft', 'tangle:laugh']);
const MAN = new Set(Object.keys(RECORDINGS).filter(n => RECORDINGS[n].voice === 'man'));
const FOOT = { floor: 'footFloor', concrete: 'footConcrete', grass: 'footGrass' };
const PAVED = ['driveway', 'alfresco', 'pool_pad', 'pool_path', 'pool_area'];
const BARE = new Set(['garage']);
const HARD = new WeakMap();
function hardOf(world) {
  let h = HARD.get(world);
  if (h) return h;
  const st = world.street, rects = [st.road, st.footpath, ...(st.open ? st.open.paved : [st.path])].filter(Boolean);
  for (const id of PAVED) if (world.rooms[id]) rects.push(world.rooms[id]);
  for (const k of world.things) if (k.id === 'front_path') rects.push([k.x - k.w / 2, k.z - k.d / 2, k.x + k.w / 2, k.z + k.d / 2]);
  HARD.set(world, h = rects);
  return h;
}

function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SEED = 0x9a4d;

export function falloff(d, reach) {
  if (!(reach < Infinity)) return 1;
  if (d <= S.near) return 1;
  if (d >= reach) return 0;
  const k = 1 - (d - S.near) / (reach - S.near);
  return k * k;
}

export function createSoundMap(game) {
  const plays = [];
  for (let i = 0; i < PLAYS; i++) plays.push({ name: '', gain: 0, pan: 0, use: null });
  const beds = {};
  for (const b of BEDS) beds[b] = { level: 0, pan: 0 };
  const cool = {};
  for (const name in S.mix) cool[name] = -Infinity;
  const front = game.doors.find(d => d.manual && d.exitTo === 'frontyard');
  const by = id => game.world.things.find(t => t.id === id);
  const tv = by('tv'), washer = by('washer');
  const m = {
    out: { n: 0, plays, beds, music: 1, muffle: 0, voice: { line: lineOf(game), fresh: false, on: false, who: null, plan: null, gain: 0, pan: 0, cut: 0, duck: 1 } }, left: 0, over: 0, cool, t: 0,
    doors: new Uint8Array(game.doors.length), state: game.dog.state, jingle: 0.8, stroke: 0.8, step: 0.8, claw: 0.8, at: { ox: game.owner.x, oz: game.owner.z, dx: game.dog.x, dz: game.dog.z }, growlT: 0, warned: false, creakT: 0, knot: 0,
    passed: new Float64Array(game.traffic ? game.traffic.cars.length : 0), skid: new Uint8Array(game.traffic ? game.traffic.cars.length : 0),
    front: front ? [front.cx, front.cz] : [game.owner.x, game.owner.z], tv: tv ? [tv.x, tv.z] : null, washer: washer ? [washer.x, washer.z] : null,
    park: game.world.street.park, playground: game.world.street.playground, pool: game.pool,
    ear: { x: 0, z: 0 }, inside: false,
    alfresco: game.world.rooms ? game.world.rooms.alfresco : null, mower: TUNE.sound.cozy.mower.at,
    rand: rng(SEED), magpieT: 0, farDogT: 0, by: new WeakSet(), air: null,
    fridge: by('fridge') ? [by('fridge').x, by('fridge').z] : null,
    outer: game.doors.map((d, i) => (d.exterior && d.kind !== 'gate' ? i : -1)).filter(i => i >= 0),
  };
  const st = game.world.street, pk = st.park;
  m.air = [Math.min(pk[0], st.road[0]), st.path[1], Math.max(pk[2], st.road[2]), st.footpath[3]];
  m.magpieT = gap(m, S.park.magpieGap); m.farDogT = gap(m, S.park.farDogGap);
  hardOf(game.world);
  m.passed.fill(-1);
  for (let i = 0; i < game.doors.length; i++) m.doors[i] = game.doors[i].open ? 1 : 0;
  if (game.traffic) {
    for (let i = 0; i < game.traffic.cars.length; i++) { const c = game.traffic.cars[i]; if (c.on) m.passed[i] = c.id; m.skid[i] = c.skid ? 1 : 0; }
  }
  return m;
}

const P = [0, 0];
const NONE = {};


export function mapSounds(m, game, dt, frame) {
  const out = m.out, o = game.owner, d = game.dog, ev = game.events;
  out.n = 0;
  hear(m, game);
  m.t += dt > 0 ? dt : 0;
  let hidden = game.fade > 0.5;
  for (let i = 0; i < ev.length; i++) if (ev[i] === 'retry' || ev[i] === 'lieDown') hidden = true;
  for (let i = 0; i < ev.length; i++) if (!robotMade(ev, i)) event(m, game, ev[i], frame);
  doors(m, game, frame, hidden);
  if (d.state !== m.state) {
    const s = ENTER[d.state];
    if (s && !hidden) emit(m, game, s, d.x, d.z, 1, frame);
    m.state = d.state;
  }
  const sp = Math.hypot(d.vx || 0, d.vz || 0);
  if (sp > S.jingle.min && d.state !== 'sleep' && !hidden) {
    m.jingle += sp * dt / S.jingle.stride;
    if (m.jingle >= 1) { m.jingle -= Math.floor(m.jingle); emit(m, game, 'jingle', d.x, d.z, Math.min(1, 0.5 + sp / TUNE.dogMax), frame); }
  } else m.jingle = 0.8;
  const mine = Math.hypot(o.vx || 0, o.vz || 0);
  if (o.swimming && mine > S.stroke.min) {
    m.stroke += mine * dt / S.stroke.stride;
    if (m.stroke >= 1) { m.stroke -= Math.floor(m.stroke); emit(m, game, 'stroke', o.x, o.z, 1, frame); }
  } else m.stroke = 0.8;
  steps(m, game, dt, frame, sp, mine, hidden);
  park(m, game, dt, frame, hidden);
  cars(m, game, frame);
  tugging(m, game, dt, frame, hidden);
  beds(m, game, frame);
  voice(m, game, dt, frame, hidden);
  out.muffle = muffle(m, game);
  out.music = musicLevel(game);
  return out;
}

function steps(m, game, dt, frame, sp, mine, hidden) {
  const o = game.owner, d = game.dog, W = S.steps, at = m.at;
  const went = Math.min(Math.hypot(o.x - at.ox, o.z - at.oz), mine * dt), ran = Math.min(Math.hypot(d.x - at.dx, d.z - at.dz), sp * dt);
  at.ox = o.x; at.oz = o.z; at.dx = d.x; at.dz = d.z;
  mine = dt > 0 ? went / dt : 0; sp = dt > 0 ? ran / dt : 0;
  if (!game.asPeanut && mine > W.min && !o.swimming && !o.inBed && !o.couch && !hidden) {
    m.step += mine * dt / W.stride;
    if (m.step >= 1) { m.step -= Math.floor(m.step); emit(m, game, FOOT[surfaceAt(game, o.x, o.z)], o.x, o.z, 1, frame); }
  } else m.step = 0.8;
  if (sp > W.min && d.state !== 'sleep' && !d.carried && !hidden && indoorAt(game, d.x, d.z)) {
    m.claw += sp * dt / W.clawStride;
    if (m.claw >= 1) { m.claw -= Math.floor(m.claw); emit(m, game, 'claws', d.x, d.z, 1, frame); }
  } else m.claw = 0.8;
}
export function surfaceAt(game, x, z) {
  const room = indoorAt(game, x, z);
  if (room) return BARE.has(room) ? 'concrete' : 'floor';
  const h = hardOf(game.world), lay = game.lay;
  for (let i = 0; i < h.length; i++) if (inRect(x, z, h[i])) return 'concrete';
  if (lay && inRect(x, z, game.world.street.park)) {
    if (lay.path && distToPath(lay.path, x, z) <= PATH_W / 2) return 'concrete';
    for (let i = 0; lay.loops && i < lay.loops.length; i++) if (distToPath(lay.loops[i], x, z) <= LOOP_W / 2) return 'concrete';
    if (lay.court && inRect(x, z, lay.pad)) return 'concrete';
  }
  return 'grass';
}
function park(m, game, dt, frame, hidden) {
  const e = m.ear, K = S.park, B = S.passBy, cast = game.cast;
  if (dt > 0 && inRect(e.x, e.z, m.park)) {
    m.magpieT -= dt; m.farDogT -= dt;
    if (m.magpieT <= 0) { m.magpieT += gap(m, K.magpieGap); if (!hidden) far(m, game, 'magpie', frame); }
    if (m.farDogT <= 0) { m.farDogT += gap(m, K.farDogGap); if (!hidden) far(m, game, 'farDog', frame); }
  }
  let jog = null, jd = Infinity;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (p.kind !== 'walker') continue;
    const dist = Math.hypot(p.x - e.x, p.z - e.z), moving = Math.hypot(p.vx || 0, p.vz || 0) > B.min && !(p.downT > 0);
    if (dist > B.near * 2) m.by.delete(p);
    else if (dist <= B.near && moving && !m.by.has(p)) {
      m.by.add(p);
      if (!hidden && onWay(game, p.x, p.z) && m.rand() < K.bellOdds) ring(m, p, frame);
    }
    if (p.look === 'jogger' && moving && dist < jd) { jog = p; jd = dist; }
  }
  if (jog && !hidden) emit(m, game, 'jogger', jog.x, jog.z, 1, frame);
}
function gap(m, g) { return g[0] + m.rand() * (g[1] - g[0]); }
function far(m, game, name, frame) {
  const a = m.rand() * 2 * Math.PI;
  emit(m, game, name, m.ear.x + Math.cos(a) * S.near, m.ear.z + Math.sin(a) * S.near, 1, frame);
}
function onWay(game, x, z) { return !indoorAt(game, x, z) && surfaceAt(game, x, z) === 'concrete'; }
function ring(m, p, frame) {
  const e = m.ear, dx = p.x - e.x, dz = p.z - e.z, dist = Math.hypot(dx, dz), mix = S.mix.bikeBell;
  push(m, 'bikeBell', mix[1] * falloff(dist, S.reach[mix[0]]) * (m.inside ? S.carIndoor : 1), pan(dx, dz, dist, frame));
}
function indoorAt(game, x, z) {
  const ps = game.places;
  for (let i = 0; i < ps.length; i++) if (inRect(x, z, ps[i][1])) return game.inside.has(ps[i][0]) ? ps[i][0] : null;
  return null;
}

function voice(m, game, dt, frame, hidden) {
  const V = m.out.voice, V0 = S.mumble, L = lineOf(game, frame.said), d = game.dog, n = m.out.n, plays = m.out.plays;
  const wild = !!d.frenzy || d.state === 'growl' || !game.day || game.day.ended;
  V.fresh = false;
  m.left -= dt; m.over -= dt;
  if (L !== V.line) {
    V.line = L; V.on = false;
    if (L && V0.level > 0 && !hidden && !wild) {
      const dx = L.p.x - m.ear.x, dz = L.p.z - m.ear.z, dist = Math.hypot(dx, dz), k = falloff(dist, S.reach.voice);
      if (V0.level * k >= QUIET) {
        V.on = true; V.fresh = true;
        V.who = voiceOf(game, L.p); V.plan = planOf(wordsOf(L), V.who);
        V.gain = V0.level * k; V.pan = pan(dx, dz, dist, frame); V.cut = V0.dull[1] + (V0.dull[0] - V0.dull[1]) * k;
        m.left = V.plan.dur;
      }
    }
  }
  if (hidden || wild) V.on = false;
  for (let i = 0; i < n; i++) {
    if (CRIES.has(plays[i].name)) m.over = V0.overFor;
    else if (V.on && m.left > 0 && MURMURS.has(plays[i].name)) plays[i].gain *= V0.second;
  }
  V.duck = (m.over > 0 ? V0.second : 1) * (m.out.beds.vacuum.level > 0.02 ? V0.vacuum : 1);
}

export function musicLevel(game) {
  const day = game.day, M = S.cozy.music;
  if (!day || day.ended || (game.asPeanut && game.asPeanut.ended)) return 0;
  const h = clockHours(day);
  let k = 1;
  if (h > M.full) k = 1 - (1 - M.soft) * Math.min(1, (h - M.full) / (M.softBy - M.full));
  if (day.stats && day.stats.bedtime === 'crate') k *= 1 - game.fade;
  return Math.max(0, k);
}

function hear(m, game) {
  const by = game.asPeanut ? game.dog : game.owner;
  m.ear.x = by.x; m.ear.z = by.z;
  if (!game.asPeanut) { m.inside = !!game.indoors; return; }
  let room = null;
  const ps = game.places;
  for (let i = 0; i < ps.length && !room; i++) { const r = ps[i][1]; if (by.x >= r[0] && by.x <= r[2] && by.z >= r[1] && by.z <= r[3]) room = ps[i][0]; }
  m.inside = !!room && game.inside.has(room);
}

function tugging(m, game, dt, frame, hidden) {
  const mt = game.match, T = TUNE.tug, d = game.dog;
  if (!mt || !mt.from || hidden) { m.growlT = 0; m.warned = false; m.creakT = 0; m.knot = mt ? mt.knot : 0; return; }
  const side = aiSide(mt), warn = side.warn > 0;
  if (mt.player === 'you') {
    m.growlT += dt;
    if ((warn && !m.warned && m.growlT >= T.growlGap) || m.growlT >= T.growlEvery) {
      m.growlT = 0;
      const k = (0.6 + 0.4 * Math.min(1, side.pull / T.pull)) * (warn || side.surge.yank > 0 ? T.growlWarn : 1);
      m.cool.growl = -Infinity;
      emit(m, game, 'growl', d.x, d.z, k, frame);
    }
    m.warned = warn;
  }
  if (Math.abs(mt.knot - m.knot) > 1e-6) {
    m.creakT += dt;
    if (m.creakT >= T.creakEvery) { m.creakT -= T.creakEvery; emit(m, game, 'ropeCreak', (game.owner.x + d.x) / 2, (game.owner.z + d.z) / 2, 1, frame); }
  }
  m.knot = mt.knot;
}

function event(m, game, e, frame) {
  if (e.startsWith('bark:') && EVENTS[e] === undefined) { barked(m, game, e, frame); return; }
  if (e.startsWith('lunged:') && EVENTS[e] === undefined && game.park && game.park.on && game.park.on.phase === 'go') return;
  const spec = specOf(game, e);
  if (!spec) return;
  const name = spec[0];
  if (e === 'bite:tell') m.cool.growl = -Infinity;
  if (e === 'out:bark') m.cool.bark = -Infinity;
  if (e === 'yap:alarm') m.cool.bark = -Infinity;
  if (S.mix[name][0] === 'ui') { ui(m, name); return; }
  place(m, game, spec[1]);
  const far = e === 'out:bark' || e === 'out:jingle', O = TUNE.ownerDay.out;
  emit(m, game, name, P[0], P[1], far && e === 'out:jingle' ? O.jingleK : spec[2] || 1, frame, MAN.has(name) && speakerOf(game, e) === 'emily' ? 'code' : null,
    far ? O.fade[1] : S.reach[S.mix[name][0]]);
}
export function soundOf(game, e) {
  if (e.startsWith('bark:') && EVENTS[e] === undefined) return 'bark';
  const spec = specOf(game, e);
  return spec ? spec[0] : null;
}
function specOf(game, e) {
  const spec = game.asPeanut && AS_PEANUT[e] !== undefined ? AS_PEANUT[e] : EVENTS[e];
  if (spec !== undefined) return spec;
  return e.indexOf(':') < 0 ? null : prefixed(e);
}
export function speakerOf(game, e) {
  const spec = specOf(game, e);
  if (!spec || NOT_OURS.has(e)) return null;
  const you = game.who === 'emily' ? 'emily' : 'victor';
  if (e === 'calls:yelp') {
    const c = game.calls ? game.calls.list.sprinklers : null, p = c ? c.who : null, h = game.helper ? game.helper.p : null;
    return !p ? null : p === game.owner ? you : p === h ? h.look : null;
  }
  switch (spec[1]) {
    case 'you': return you;
    case 'helper': return game.helper && game.helper.p ? game.helper.p.look : null;
    case 'struck': {
      const l = game.ladder;
      return l && l.who && game.time - l.whoT < 0.25 ? null : you;
    }
    default: return null;
  }
}
function prefixed(e) {
  let best = null;
  for (let i = 0; i < PREFIXES.length; i++) { const k = PREFIXES[i]; if (e.startsWith(k) && (!best || k.length > best.length)) best = k; }
  return best ? EVENTS[best] : null;
}

function place(m, game, where) {
  const o = game.owner;
  P[0] = o.x; P[1] = o.z;
  let p = null;
  switch (where) {
    case 'her': p = game.dog; break;
    case 'helper': p = game.helper && game.helper.p; break;
    case 'visitor': p = game.visit && game.visit.p; break;
    case 'ball': p = game.ball; break;
    case 'kid': for (let i = 0; i < game.cast.length; i++) if (game.cast[i].id === 'kid') p = game.cast[i]; break;
    case 'front': P[0] = m.front[0]; P[1] = m.front[1]; return;
    case 'bin': if (game.poo && game.poo.lastBin) { P[0] = game.poo.lastBin.x; P[1] = game.poo.lastBin.z; } return;
    case 'crowd': p = game.poo && game.poo.crowd.n > 0 ? game.poo.crowd.members[0] : null; break;
    case 'use': if (game.use && game.use.spot) { P[0] = game.use.spot.look[0]; P[1] = game.use.spot.look[1]; } return;
    case 'desk': p = deskFor(game.world, game.who); break;
    case 'vac': p = game.vac; break;
    case 'fridge': for (let i = 0; i < game.world.things.length; i++) if (game.world.things[i].id === 'fridge') p = game.world.things[i]; break;
    case 'alarm': p = game.world.smokeAlarm || null; break;
    case 'trigger': p = game.park && game.park.on; break;
    case 'parkCat': p = game.park && game.park.cat; break;
    case 'bike': p = game.ownerDay && game.ownerDay.walk && game.ownerDay.walk.bike.state === 'on' ? game.ownerDay.walk.bike.rider : null; break;
    case 'streetCat': {
      const c = game.ownerDay && game.ownerDay.walk ? game.ownerDay.walk.cat : null;
      if (c && c.at) { P[0] = c.at[0]; P[1] = c.at[2]; }
      return;
    }
    case 'xmas': if (game.xmas) { P[0] = game.xmas.at[0]; P[1] = game.xmas.at[1]; } return;
    case 'lane': if (game.dodgy) { P[0] = game.dodgy.lane.at[0]; P[1] = game.dodgy.lane.at[1]; } return;
    case 'touch': if (game.touch) { P[0] = game.touch.at[0]; P[1] = game.touch.at[1]; } return;
    case 'toy': if (game.toys) { P[0] = game.toys.at[0]; P[1] = game.toys.at[1]; } return;
    case 'nextBox': { const b = nextBox(game); if (b) { P[0] = b.x; P[1] = b.z; } return; }
    case 'life': if (game.life) { P[0] = game.life.at[0]; P[1] = game.life.at[1]; } return;
    case 'retiree': p = game.retiree; break;
    case 'picnic': {
      const t = game.lay && game.lay.shelter ? game.lay.shelter.table : null;
      if (t) { P[0] = (t[0] + t[2]) / 2; P[1] = (t[1] + t[3]) / 2; }
      return;
    }
    case 'courtBall': p = game.courtBall; break;
    case 'courtKid': p = game.courtBall && game.courtBall.kid; break;
    case 'tap': { const b = tapBowl(game.lay); if (b) { P[0] = b[0]; P[1] = b[1]; } return; }
    case 'struck': {
      const l = game.ladder;
      p = l && l.who && game.time - l.whoT < 0.25 ? l.who : null;
      break;
    }
    case 'lawnBall': for (let i = 0; game.parkDogs && i < game.parkDogs.length && !p; i++) p = game.parkDogs[i].ball; break;
    case 'chaser': p = game.ladder && game.ladder.chase ? game.ladder.chase.owner : null; break;
    case 'leaving': for (let i = 0; i < game.cast.length && !p; i++) if (game.cast[i].leaving) p = game.cast[i]; break;
    case 'postie': case 'parcel': case 'cat': case 'magpies': case 'sprinklers': case 'kids': case 'gardener':
      p = game.calls ? game.calls.list[where] : null;
      break;
    case 'horn': {
      const cars = game.traffic ? game.traffic.cars : null;
      let best = Infinity;
      if (cars) for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        if (!c.on) continue;
        const dd = Math.hypot(c.x - o.x, c.z - o.z) - (c.warned ? 1000 : 0);
        if (dd < best) { best = dd; P[0] = c.x; P[1] = c.z; }
      }
      return;
    }
    default: return;
  }
  if (p) { P[0] = p.x; P[1] = p.z; }
}

function barked(m, game, e, frame) {
  const f = game.fenceDog;
  if (f && e.length === 5 + f.id.length && e.endsWith(f.id)) { emit(m, game, 'fenceBark', f.x, f.z, 1, frame); return; }
  const dogs = game.parkDogs;
  for (let i = 0; dogs && i < dogs.length; i++) {
    const q = dogs[i];
    if (e.length === 5 + q.id.length && e.endsWith(q.id)) { emit(m, game, 'dogBark', q.x, q.z, 1, frame); return; }
  }
}

function doors(m, game, frame, hidden) {
  const ds = game.doors;
  for (let i = 0; i < ds.length; i++) {
    const door = ds[i], open = door.open ? 1 : 0;
    if (open === m.doors[i]) continue;
    m.doors[i] = open;
    const s = DOOR[door.kind];
    if (s && !door.stays && !hidden) emit(m, game, s[open ? 0 : 1], door.cx, door.cz, open && door.forHer ? TUNE.backDoor.loud : 1, frame);
  }
}

function cars(m, game, frame) {
  const tr = game.traffic;
  if (!tr) return;
  const o = m.ear, C = S.pass;
  for (let i = 0; i < tr.cars.length; i++) {
    const c = tr.cars[i];
    if (!c.on) { m.skid[i] = 0; continue; }
    const skid = c.skid ? 1 : 0;
    if (skid && !m.skid[i]) emit(m, game, 'screech', c.x, c.z, 1, frame);
    m.skid[i] = skid;
    if (m.passed[i] === c.id) continue;
    const v = Math.abs(c.v), ahead = (o.x - c.x) * c.dir;
    if (ahead < 0) { m.passed[i] = c.id; continue; }
    if (v < C.min || ahead > v * C.lead) continue;
    m.passed[i] = c.id;
    const g = S.mix.car[1] * Math.min(1, 0.4 + v / 14) * falloff(Math.abs(c.z - o.z), S.reach.car) * (m.inside ? S.carIndoor : 1);
    push(m, 'car', g, Math.max(-1, Math.min(1, c.dir * (frame.rx || 0))) * S.pan);
  }
}

function beds(m, game, frame) {
  const B = m.out.beds, o = game.owner, d = game.dog, on = game.on || NONE, u = game.use;
  bed(m, game, B.snore, 'snore', (d.state === 'sleep' && d.stateT > S.snore.after) || d.moment === 'lapCall', d.x, d.z, frame);
  near(m, game, B.birds, 'birds', m.park, frame);
  near(m, game, B.kids, 'kids', m.playground, frame);
  const hour = clockHours(game.day), moods = S.cozy.moods;
  B.birds.level = Math.min(1, B.birds.level * (1 + (moods.birds - 1) * moodK(hour, 'morning')));
  bed(m, game, B.tv, 'tv', !!on.tv && !!m.tv, m.tv ? m.tv[0] : 0, m.tv ? m.tv[1] : 0, frame);
  bed(m, game, B.washer, 'washer', !!u && u.id === 'washer' && !!m.washer, m.washer ? m.washer[0] : 0, m.washer ? m.washer[1] : 0, frame);
  bed(m, game, B.hose, 'hose', !!on.hose && !!game.spray, game.spray ? game.spray.x1 : 0, game.spray ? game.spray.z1 : 0, frame);
  const shower = !!u && u.id === 'shower', tap = !shower && !!game.flood && game.flood.on, ks = game.world.kitchenSink;
  bed(m, game, B.shower, 'shower', shower || (tap && !!ks), shower || !ks ? o.x : ks.x, shower || !ks ? o.z : ks.z, frame);
  const vac = game.vac;
  bed(m, game, B.vacuum, 'vacuum', !!vac && (!!on.vacuum || !!vac.back), vac ? vac.x : 0, vac ? vac.z : 0, frame);
  near(m, game, B.pool, 'pool', m.pool, frame);
  if (o.swimming) B.pool.level = Math.max(B.pool.level, S.mix.pool[1] * 1.5);
  const L = game.calls ? game.calls.list : null, post = L && L.postie.on ? L.postie.p : null, spr = L && L.sprinklers.on ? L.sprinklers : null;
  const gard = L && L.gardener.on ? L.gardener.p : null;
  bed(m, game, B.putter, 'putter', !!post, post ? post.x : 0, post ? post.z : 0, frame);
  bed(m, game, B.sprinkler, 'sprinkler', !!spr, spr ? spr.x : 0, spr ? spr.z : 0, frame);
  bed(m, game, B.clippers, 'clippers', !!gard && !!gard.cue && gard.cue.kind === 'clip', gard ? gard.x : 0, gard ? gard.z : 0, frame);
  if (L && L.kids.on) B.kids.level = Math.min(1, B.kids.level * TUNE.calls.kidsLouder);
  B.kids.level = Math.min(1, B.kids.level * (1 + (moods.kids - 1) * moodK(hour, 'afternoon')));
  const C = S.cozy, h = clockHours(game.day), by = h >= C.breeze.from && h < C.breeze.to;
  const w = game.gusts ? Math.min(1, gustHeard(game.gusts, m.ear.x, m.ear.z)) : 0.5 + 0.5 * Math.sin(m.t * 6.2832 / C.breeze.period), gust = 1 - C.breeze.gust + C.breeze.gust * w;
  ambient(m, B.breeze, 'breeze', by, gust);
  near(m, game, B.chimes, 'chimes', by ? m.alfresco : null, frame);
  B.chimes.level *= (C.chimes.calm + (1 - C.chimes.calm) * w) * (m.inside ? S.indoor : 1);
  bed(m, game, B.mower, 'mower', h >= C.mower.from && h < C.mower.to, m.mower[0], m.mower[1], frame);
  ambient(m, B.crickets, 'crickets', h >= C.crickets.from, 1);
  near(m, game, B.wind, 'wind', by ? m.park : null, frame);
  B.wind.level *= gust;
  near(m, game, B.traffic, 'traffic', m.air, frame);
  const rain = game.shower ? game.shower.rain : 0;
  ambient(m, B.rain, 'rain', rain > 0, rain);
  if (rain > 0) B.birds.level *= 1 - rain;
  world(m, game, B, h, frame);
  backStreet(m, game, B, h, frame);
}
function backStreet(m, game, B, h, frame) {
  const A = game.dodgy && game.dodgy.lane, U = TUNE.farStreet.music, e = m.ear, lane = !!A && inLane(e), on = !!game.far && (within(h, U.hours) || lane) && !(lane && !A.hush), at = lane ? LANE_DOOR : U.at, d = Math.hypot(at[0] - e.x, at[1] - e.z), k = on ? falloff(d, U.tune) : 0;
  if (lane && !m.inside) bed(m, game, B.fridgeHum, 'fridgeHum', true, -5.9, -69.3, frame);
  bed(m, game, B.farTune, 'farTune', k > 0, at[0], at[1], frame);
  bed(m, game, B.farThud, 'farThud', on && d < U.thud, at[0], at[1], frame);
  const c = game.far && game.far.car;
  bed(m, game, B.farCar, 'farCar', !!c && c.on, c ? c.x : 0, c ? c.z : 0, frame);
  if (B.farCar.level) B.farCar.level = S.mix.farCar[1] * falloff(Math.hypot(c.x - e.x, c.z - e.z), TUNE.farStreet.car.hum) * (0.6 + 0.4 * Math.min(1, c.v / TUNE.farStreet.car.speed));
  const inside = m.inside ? S.indoor : 1;
  if (B.farTune.level) B.farTune.level = S.mix.farTune[1] * k * inside;
  if (on) B.farThud.level = S.mix.farThud[1] * falloff(d, U.thud) * (1 - k) * inside;
}
function world(m, game, B, h, frame) {
  const W = S.world, e = m.ear, cyc = W.fridgeHum.cycle, hot = TUNE.daily.hot.hours;
  bed(m, game, B.fridgeHum, 'fridgeHum', m.inside && !!m.fridge && m.t % (cyc[0] + cyc[1]) < cyc[0], m.fridge ? m.fridge[0] : 0, m.fridge ? m.fridge[1] : 0, frame);
  bed(m, game, B.clock, 'clock', m.inside, W.clock.at[0], W.clock.at[1], frame);
  bed(m, game, B.radio, 'radio', within(h, W.radio.hours[0]) || within(h, W.radio.hours[1]), W.radio.at[0], W.radio.at[1], frame);
  distant(m, B.farKids, 'farKids', within(h, W.farKids.hours) && !inRect(e.x, e.z, m.park), W.farKids.at[0], W.farKids.at[1], frame);
  ambient(m, B.cicadas, 'cicadas', !!game.daily && game.daily.twist === 'hot' && within(h, hot), 1);
  for (;;) {
    let n = 0, low = null;
    for (let i = 0; i < WORLD.length; i++) { const b = B[WORLD[i]]; if (b.level > 0) { n++; if (!low || b.level < low.level) low = b; } }
    if (n <= W.most) return;
    low.level = 0;
  }
}
function within(h, r) { return h >= r[0] && h < r[1]; }
function distant(m, b, name, on, x, z, frame) {
  if (!on) { b.level = 0; return; }
  const o = m.ear, dx = x - o.x, dz = z - o.z, mix = S.mix[name];
  b.level = mix[1] * (m.inside && OUTSIDE.has(mix[0]) ? S.indoor : 1);
  b.pan = pan(dx, dz, Math.hypot(dx, dz), frame);
}
function muffle(m, game) {
  if (!m.inside) return 0;
  const M = S.muffle, e = m.ear, ds = game.doors;
  let k = 1;
  for (let i = 0; i < m.outer.length; i++) {
    const d = ds[m.outer[i]];
    if (!d.open) continue;
    const by = M.ajar + (1 - M.ajar) * (1 - falloff(Math.hypot(d.cx - e.x, d.cz - e.z), M.doorReach));
    if (by < k) k = by;
  }
  return k;
}
function ambient(m, b, name, on, k) {
  if (!on) { b.level = 0; return; }
  const mix = S.mix[name];
  b.level = mix[1] * k * (m.inside && OUTSIDE.has(mix[0]) ? S.indoor : 1);
  b.pan = 0;
}
function bed(m, game, b, name, on, x, z, frame) {
  if (!on) { b.level = 0; return; }
  const o = m.ear, dx = x - o.x, dz = z - o.z, dist = Math.hypot(dx, dz), mix = S.mix[name];
  b.level = mix[1] * falloff(dist, S.reach[mix[0]]) * (m.inside && OUTSIDE.has(mix[0]) ? S.indoor : 1);
  b.pan = pan(dx, dz, dist, frame);
}
function near(m, game, b, name, r, frame) {
  if (!r) { b.level = 0; return; }
  const o = m.ear;
  const x = Math.min(Math.max(o.x, r[0]), r[2]), z = Math.min(Math.max(o.z, r[1]), r[3]);
  bed(m, game, b, name, true, x, z, frame);
  if (name === 'pool' && m.inside) b.level = 0;
}

function pan(dx, dz, dist, frame) {
  if (dist < 1e-6) return 0;
  const k = (dx * (frame.rx || 0) + dz * (frame.rz || 0)) / Math.max(dist, 1);
  return Math.max(-1, Math.min(1, k)) * S.pan;
}

function emit(m, game, name, x, z, k, frame, use = null, reach = undefined) {
  const mix = S.mix[name];
  if (!mix || m.t < m.cool[name]) return;
  const o = m.ear, dx = x - o.x, dz = z - o.z, dist = Math.hypot(dx, dz);
  const g = mix[1] * k * falloff(dist, reach === undefined ? S.reach[mix[0]] : reach) * (m.inside && OUTSIDE.has(mix[0]) ? S.indoor : 1);
  if (g < QUIET) return;
  m.cool[name] = m.t + ((game.asPeanut && name === 'whine' ? TUNE.asPeanut.whineCool : S.cool[name]) || 0);
  push(m, name, g, pan(dx, dz, dist, frame), use);
}
function ui(m, name, k = 1) {
  if (m.t < m.cool[name]) return;
  m.cool[name] = m.t + (S.cool[name] || 0);
  push(m, name, S.mix[name][1] * k, 0);
}
function push(m, name, gain, p, use = null) {
  const out = m.out;
  if (out.n >= out.plays.length || !(gain >= QUIET)) return;
  const s = out.plays[out.n++];
  s.name = name; s.gain = gain; s.pan = p; s.use = use;
}
