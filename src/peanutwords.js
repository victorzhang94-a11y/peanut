import { TUNE } from './tune.js?v=0da81a3';
import { lang, overlay, ZH_PRONOUN } from './lang.js?v=0da81a3';
import * as G from './zh/grammar.js?v=0da81a3';
import * as ZH from './zh/peanutwords.js?v=0da81a3';

const PRONOUN = { victor: { him: 'him', he: 'he', his: 'his' }, emily: { him: 'her', he: 'she', his: 'her' } };
export function fillWho(line, who) {
  if (lang() === 'zh') { const Z = ZH_PRONOUN[who] || ZH_PRONOUN.victor; return line.replace(/\{(him|he|his)\}/gi, (m, k) => Z[k.toLowerCase()]); }
  const P = PRONOUN[who] || PRONOUN.victor;
  return line.replace(/\{(him|he|his)\}/gi, (m, k) => { const w = P[k.toLowerCase()]; return k[0] === k[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w; });
}

export const TITLES_EN = {
  bin: 'Bin Day Chaos', sock: 'The Day of the Sock', pot: 'The Pot Plant Incident',
  trick: { five: 'The Day of the High Five', shake: 'The Day of the Shake', spin: 'The Day of the Spin', dead: 'The Day She Played Dead' },
  sausages: 'The Sausage Heist', vacuum: 'The Robot Standoff',
  yard: 'A Visit Next Door', stash: 'The Couch Collection',
  gotOut: 'The Open Gate', parcelShred: 'The Parcel Next Door', power: 'Lights Out',
  soft: { bin: 'Bins Out, All Calm', wind: 'A Breezy One', hot: 'A Slow Hot One', grey: 'A Quiet Grey One' },
};
export const TITLES = overlay(TITLES_EN, ZH.TITLES);
export const STORY_EN = {
  binTipped: 'Checked the big bin at the kerb. Thoroughly.',
  sockBack: 'Stole a sock off the line. {He} wanted it back.',
  sockCaught: 'Stole a sock off the line. {He} caught me. Eventually.',
  sockStashed: "Stole a sock off the line. It's in my collection now.",
  sockBasketBack: 'Took a sock out of the clean washing. {He} wanted it back.',
  sockBasketCaught: 'Took a sock out of the clean washing. {He} caught me. Eventually.',
  sockBasketStashed: "Took a sock out of the clean washing. It's in my collection now.",
  potDug: 'Dug the pot plant on the deck. Improved it.',
  trick: 'Taught {him} {trick}. {He} was so proud.',
  nearly: "Nearly taught {him} {trick}. {He}'ll get there.",
  yard: "Visited next door's yard. Lovely lawn.",
  stashFound: "{He} found my collection behind the couch. I'll start another.",
  stashKept: 'My collection behind the couch: {list}. {He} has no idea.',
  sausages: 'Found the sausages. The fridge was open, so they were basically offered.',
  vacuum: "Held the robot under the couch till {he} came. You're welcome.",
  lunchStole: '{He} dropped a bit of lunch. I was faster.',
  lunchShare: 'Sat nicely while {he} cooked. Got paid in lunch.',
  lunchLeft: '{He} left lunch on the bench. So it was mine.',
  couchGame: '{He} played a game on the couch. I helped.',
  coffee: 'Coffee on the deck this morning. Nobody offered me any.',
  doorHi: 'Met {him} at the door. Every time.',
  hose: '{He} hosed me down. Best day.',
  nap: 'Napped on {him} on the couch. Good pillow.',
  tiles: 'Lay on the cool tiles. Excellent tiles.',
  gotOut: 'Found the gate open. Saw the street. Came back. Eventually.',
  parcelShred: "Opened next door's parcel for them. Saved them a job.",
  parcelKept: "Next door's parcel came. {He} wouldn't let me help.",
  power: "The lights went out. Stayed right by {him} so {he} wasn't scared.",
  longWay: 'Took {him} the long way. Said hi to my friend.',
  lost: 'Moved {his} {thing}. {He} found them in the end.',
  lazy: 'Lay under the big tree with {him}. Excellent shade.',
  streetCat: 'Stared down a cat on a fence. It blinked first.',
  bike: 'Nearly caught a bike.',
  wake: 'Woke up. Already hungry.',
  fed: 'Breakfast. Gone in seconds.',
  walk: 'Walked {him} to the park. {He} did well.',
  end: 'Bed. Good day.', endUp: 'Still up. Even better day.',
};
export const STORY = overlay(STORY_EN, ZH.STORY);
export const LOST_NAMES_EN = { keys: 'keys', sunglasses: 'sunglasses' };
export const LOST_NAMES = overlay(LOST_NAMES_EN, ZH.LOST_NAMES);

const A = TUNE.asPeanut;
export const STEPS = ['morning', 'walk', 'park', 'home', 'visitor'];
export const MISCHIEF_EN = {
  morning: ['Whine {him} out of bed', 'Jump on the bed to say hi', `Dodge the lead for ${A.dodge} s`],
  walk: ['Lunge at the fence dog', `Drag {him} ${A.dragM} m`, 'Rip the lead free and beat {him} to the park'],
  park: ['Roll on the lawn', 'Bowl the kid over', 'Reach the scraps by the bench'],
  home: ['Go for the bowl before "OK"', "Chew a shoe while {he}'s busy", 'Dig the courtyard, track sand inside'],
  visitor: ['Race to the doorbell', 'Bowl the visitor over', 'Slip out as they come in'],
};
export const MISCHIEF = overlay(MISCHIEF_EN, ZH.MISCHIEF);
export const PUZZLE_EN = 'Nose in before the feeder is down';
export const PUZZLE = overlay(PUZZLE_EN, ZH.PUZZLE);
export const BADGES_EN = {
  morning: ['Whined {him} out of bed', 'Said hi on the bed', `Dodged the lead for ${A.dodge} s`],
  walk: ['Lunged at the fence dog', `Dragged {him} ${A.dragM} m`, 'Ripped the lead free and beat {him} to the park'],
  park: ['Rolled on the lawn', 'Bowled the kid over', 'Got the scraps by the bench'],
  home: ['Too soon for breakfast', "Chewed a shoe while {he} was busy", 'Tracked sand through the house'],
  visitor: ['First to the doorbell', 'Bowled the visitor over', 'Slipped out as they came in'],
};
export const BADGES = overlay(BADGES_EN, ZH.BADGES);
const PUZZLE_BADGE = 'Nosed in before the feeder was down';
export const POO_BADGES_EN = { rug: 'Left a surprise on the rug', sand: 'Pooed in the playground sand' };
export const POO_BADGES = overlay(POO_BADGES_EN, ZH.POO_BADGES);
const WHERE = { rug: 'on the rug', indoors: 'inside', sand: 'in the playground sand', footpath: 'on the footpath',
  road: "at the road's edge", verge: "on a neighbour's verge", play: 'by the playground' };
const CHEEK = ['rug', 'sand', 'indoors', 'verge', 'footpath', 'road', 'play'];
function spotOf(spots) {
  if (!spots) return null;
  for (const kind of ['poo', 'wee']) for (const k of CHEEK) if (spots[kind] && spots[kind].includes(k)) return { kind, k };
  return null;
}
function spotLine(spots) {
  const q = spotOf(spots);
  return q ? `${q.kind === 'poo' ? 'Pooed' : 'Weed'} ${WHERE[q.k]}.` : '';
}
export const badgeName = (id, i, breakfast, who) => fillWho(id === 'home' && i === 0 && breakfast === 'puzzle' ? (lang() === 'zh' ? G.PUZZLE_BADGE : PUZZLE_BADGE) : BADGES[id][i], who);
export const wantsLine = (n, of) => (!(n > 0) ? '' : lang() === 'zh' ? G.wants(n, of) : `Got what she wanted ${times(n)}`);
const MOOD_EN = { happy: 'happy 😊', cross: 'cross 😤', fine: 'fine 🙂' };
export function moodLine(owner, v) {
  const M = TUNE.mood, how = v >= M.good - 1e-9 ? 'happy' : v <= M.cross + 1e-9 ? 'cross' : 'fine';
  if (lang() === 'zh') return G.mood(owner || G.THEY, how);
  return `${owner || 'They'} ended the day ${MOOD_EN[how]}`;
}
export const MOMENT_NAMES_EN = { treatJar: 'the treat jar', secondWalk: 'a second walk', onBed: 'up on the bed' };
export const MOMENT_NAMES = overlay(MOMENT_NAMES_EN, ZH.MOMENT_NAMES);
export function momentsLine(seen) {
  const ids = Object.keys(MOMENT_NAMES), got = ids.filter(id => seen && seen[id]);
  if (!got.length) return '';
  if (lang() === 'zh') return G.moments(got.length, ids.length, got.map(id => MOMENT_NAMES[id]));
  return `Special moments: ${got.length} of ${ids.length} (${got.map(id => MOMENT_NAMES[id]).join(', ')})`;
}
export const CARD_EN = { title: "Peanut's side of the day", chaos: 'Chaos', badges: 'Surprises', none: 'No surprises today', again: 'Again' };
export const CARD = overlay(CARD_EN, ZH.CARD);
export const LINES_EN = { won: 'Won the pull!', free: 'Oi! Peanut!', whine: 'Whiiine…', freePop: 'Free!', bark: 'WOOF!', towed: 'Okay, okay.' };
export const LINES = overlay(LINES_EN, ZH.LINES);
export const ITEM_NAMES_EN = { sock: 'sock', remote: 'remote', shoe: 'shoe', cushion: 'cushion', ball: 'ball', parcel: 'parcel',
  tp: 'toilet paper', sandwich: 'sandwich', food: 'food', tug: 'tug', box: 'box', plant: 'pot plant', squeaky: 'squeaky toy',
  dogball: 'ball', ring: 'ring', tennis: 'tennis', bone: 'bone', glove: 'glove', oldball: 'oldball' };
export const ITEM_NAMES = overlay(ITEM_NAMES_EN, G.ITEM_NAMES);
export const thingName = it => {
  if (lang() === 'zh') return (it && Object.hasOwn(ITEM_NAMES, it.what) && ITEM_NAMES[it.what]) || G.THING;
  return (it && ((Object.hasOwn(ITEM_NAMES, it.what) && ITEM_NAMES[it.what]) || String(it.what).toLowerCase())) || 'things';
};
export const HINTS_EN = { breakfast: 'Get your breakfast', walk: 'Peanut wants a walk: get {him} out the gate',
  cat: 'Chase the cat', lap: 'Find a lap to climb into', bed: 'Get up on the bed',
  bin: 'Tip over the bin', couch: 'Get up on the couch', toy: 'Get your toy',
  offComputer: 'Get {him} off the computer', hide: 'Find a spot to hide' };
export const HINTS = overlay(HINTS_EN, ZH.HINTS);
export const MISCHIEF_HINTS_EN = { sock: "That sock on the line. It's looking at me.", bins: 'Bin day. Treasure day.',
  pot: "The pot out the back. Something's buried in there. Probably.", shoe: '{His} shoe. Unguarded.',
  stash: 'Behind the couch. Nobody ever looks behind the couch.', box: 'A big box on the front step. Must be for me.',
  free: "This lead again. Bite it, win the tug, and I'm free.", stayfree: "{He}'s coming. Into the bushes till {he} gives up.",
  goalWake: "Walk time. {He}'s still asleep.", goalLead: "The lead's out on the deck. Take it to {Name}.",
  goalGive: 'Bring {Name} the lead.',
  goalAgain: 'Bored? Bring {Name} the lead.' };
export const MISCHIEF_HINTS = overlay(MISCHIEF_HINTS_EN, ZH.MISCHIEF_HINTS);
export const CHAIN_HINTS_EN = {
  chainBin: "{He}'s busy with the bin. {His} food's unguarded.", chainWindow: "{He}'s glued to the window. The couch is all mine.",
  chainFood: "{He}'s glued to the window. {His} food's unguarded.", chainTp: "{He}'s busy with the paper. The parcel on the step is mine.",
  chainShoe: "{He}'s off hunting for that shoe. The biscuit tub's open!" };
export const CHAIN_HINTS = overlay(CHAIN_HINTS_EN, ZH.CHAIN_HINTS);
export const OUT_HINTS_EN = { dogDoor: "The dog door's open. Back in we go." };
export const OUT_HINTS = overlay(OUT_HINTS_EN, ZH.OUT_HINTS);
export const LOOP_ASKS_EN = {
  ahead: { goalWake: 'Whine {him} awake', goalLead: 'Get the lead', goalGive: 'Bring {Name} the lead', goalAgain: 'Bored? Get the lead', free: 'Bite the lead', stayfree: 'Hide!',
    dogDoor: 'Back in the dog door', chainBin: 'Steal {his} food', chainFood: 'Steal {his} food', chainWindow: 'Hop on the couch',
    chainTp: 'Grab the parcel', chainShoe: 'Raid the biscuits' },
  her: { breakfast: 'Get your breakfast', walk: 'Get your walk', cat: 'Chase the cat', lap: 'Climb in {his} lap', bed: 'Get on the bed',
    bin: 'Tip the bin', couch: 'Get on the couch', toy: 'Get your toy', offComputer: 'Get {him} off the computer', hide: 'Hide!' },
  mischief: { sock: 'Steal {his} sock', bins: 'Tip the bins', pot: 'Dig up the pot', shoe: 'Steal {his} shoe', stash: 'Stash it', box: 'Grab the box' },
  loop: { bin: 'Tip the bin', cushion: 'Shred a cushion', tp: 'Unroll the toilet paper', doona: 'Pull the doona off', basket: 'Tip the washing basket',
    pot: 'Dig up the pot', airer: 'Steal {his} sock', shoe: 'Steal {his} shoe', remote: 'Steal the remote', parkbin: 'Tip the bin',
    cloth: 'Pull the picnic cloth', ball: 'Steal the ball' },
  coach: { pHide: 'Hide!' },
  urge: { wee: 'Wee outside', poo: 'Poo outside' } };
export const LOOP_ASKS = overlay(LOOP_ASKS_EN, ZH.LOOP_ASKS);
export const GLOATS_EN = ['Nailed it.', 'Too easy.', 'Still got it.', 'Another masterpiece.', 'And I would do it again.', 'Flawless.'];
export const GLOATS = overlay(GLOATS_EN, ZH.GLOATS);
export const GIVEAWAY_EN = { sock: 'Can you bring the washing in before she sees that sock?', bins: "It's bin day, so keep her away from the bins.",
  pot: "Don't let her near the pot in the back yard. I think she's been eyeing it.", shoe: "Can you put your shoes away? She's in one of her moods." };
export const GIVEAWAY = overlay(GIVEAWAY_EN, ZH.GIVEAWAY);
export const OWNER_LINES_EN = {
  breakfast: "Did you feed her already? She's acting like she hasn't eaten.", grass: "Oh, she's eating the grass again.",
  roll: 'Peanut, what did you roll in? You smell terrible.',
  couch: "Oh no, she's got mud all over the couch.", dinner: 'Look at her sitting so nicely. She definitely wants something.',
  bed: 'Who let her on the bed? Okay, five minutes.', pool: 'Come on in, Peanut! No? Okay then.', stash: "Oh, so that's where my shoe went." };
export const OWNER_LINES = overlay(OWNER_LINES_EN, ZH.OWNER_LINES);
export const SAY_EN = { wait: 'Wait…', ok: 'OK!', feeder: 'Wait… nearly…', took: 'Hey! Give me that', off: 'Off you get',
  give: 'Peanut! Bring that back!', swap: 'Swap you for a treat',
  sigh: 'Peanut…', big: 'PEANUT!', bigChew: 'PEANUT! My {thing}!', fine: 'Fine. Keep it.', got: 'Got you.',
  no: 'Peanut! No!', ugh: 'Ugh. Peanut!',
  notInside: 'Ew! Not inside, Peanut!',
  ow: 'Ow!',
  where: { toast: "Where's my toast?", sandwich: "Where's my sandwich?" },
  come: 'Peanut! Come here!', friendly: "Sorry! She's friendly!", sorry: 'Sorry!',
  leadOk: 'Okay, okay! Walk!',
  chain: { bin: 'Rubbish everywhere. Lovely.', window: "What is it? Who's out there?", tp: 'Not the toilet paper again.', shoe: "Where's my other shoe?" },
  take: { bin: "...Hang on. Where's my food?", window: '...Nothing out there. Hang on, what did I miss?', tp: '...Hang on. Where did that parcel go?',
    shoe: "...And who's been in the biscuits?" },
  notMe: 'Not me! Take it to {Name}.',
  sayHi: 'Go on, say hi.',
  walkOk: 'Fine, fine, walk!', walkAfter: { meeting: 'After my meeting!', call: 'After my call!' }, justWent: 'We just went!',
  enough: "That's enough walks today!",
  react: { take: '...Wait. What was that?', hands: 'PEANUT!', groan: 'Ugh. Peanut.' },
  air: 'Whoa! Slippery!',
  goodSit: 'Good girl!',
  notLap: 'Not now, Peanut.' };
export const SAY = overlay(SAY_EN, ZH.SAY);
const ERRANDS = { computer: 'at the computer', tv: 'on the couch, TV on', front: 'out the front, hose on', coffee: 'making a coffee',
  shower: 'in the shower', washer: 'putting a wash on', treats: 'filling the treat pouch',
  meeting: 'in a meeting', call: 'on a call', lunch: 'having lunch',
  phone: 'on the phone', loo: 'in the bathroom',
  binUp: 'cleaning up the bin', window: 'looking out the window', tpUp: 'rolling up the toilet paper', hunt: 'looking for a shoe',
  garden: 'watering the garden' };
const TO = { mulch: 'off to the mulch', grass: 'off to the grass', dog: 'looking for a dog to pass', kid: 'off to the playground' };
const pm = h => `${((Math.floor(h) + 11) % 12) + 1} pm`;
const PARK = { mulch: 'at the mulch', grass: 'on the grass', dog: 'by the dog', kid: 'by the kid' };
const hm = h => { const m = Math.round(h * 12) * 5, hh = Math.floor(m / 60), mm = m % 60, h12 = ((hh + 11) % 12) + 1;
  return `${h12}:${String(mm).padStart(2, '0')}`; };
export function ownerLine(name, d) {
  if (lang() === 'zh') {
    const s = d.secs >= 0 ? Math.ceil(d.secs) : -1, D = TUNE.day;
    const m = d.what === 'bed' ? Math.round(d.at * 12) * 5 : 0;
    return G.ownerLine(name || G.THEY, d, s, d.what === 'bed' ? G.clock(Math.floor(m / 60) % 24, m % 60) : '', G.hourText(Math.floor(D.visitor), 0), G.hourText(Math.floor(D.end), 0));
  }
  const n = name || 'They', s = d.secs >= 0 ? Math.ceil(d.secs) : -1, in_ = s >= 0 ? `, ${s} s` : '';
  switch (d.what) {
    case 'bed': return `${n}: in bed, up at ${hm(d.at)}`;
    case 'letIn': return `${n}: up, coming to let you in`;
    case 'coffee': return `${n}: coffee, then the lead`;
    case 'grab': return `${n}: getting the lead`;
    case 'clip': return s > 0 ? `${n}: lead on in ${s} s` : `${n}: coming with the lead`;
    case 'out': return s > 0 ? `${n}: out the door in ${s} s` : `${n}: out the door`;
    case 'walk': return `${n}: off to the park`;
    case 'gap': return `${n}: waiting for a gap in the cars`;
    case 'chase': return `${n}: chasing you!`;
    case 'mulch': case 'grass': case 'dog': case 'kid': return s >= 0 ? `${n}: ${PARK[d.what]}, moving on in ${s} s` : `${n}: ${TO[d.what]}`;
    case 'homeSoon': return `Home in ${Math.max(0, s)} s`;
    case 'homeward': return `${n}: heading home`;
    case 'oof': return `${n}: oof!`;
    case 'lying': return `${n}: lying down${in_}`;
    case 'calm': return `${n}: calming you down`;
    case 'visitor': return `${n}: at the door for ${d.who || 'the visitor'}`;
    case 'withGuest': return `${n}: with ${d.who || 'the visitor'}`;
    case 'unclip': return `${n}: lead off inside`;
    case 'fetch': return `${n}: wants that back`;
    case 'stop': return `${n}: coming to stop you`;
    case 'stare': return `${n}: watching you`;
    case 'putOut': return `${n}: putting you out`;
    case 'cleanUp': return `${n}: cleaning up`;
    case 'breakfast': return `${n}: breakfast time`;
    case 'hose': return `${n}: hosing you down`;
    case 'hoseGet': return `${n}: getting the hose`;
    case 'doorbell': return `Doorbell at ${pm(TUNE.day.visitor)}`;
    case 'evening': return `${n}: winding down, day ends ${pm(TUNE.day.end)}`;
    case '': return '';
  }
  return ERRANDS[d.what] ? `${n}: ${ERRANDS[d.what]}${in_}` : '';
}

const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export function chaosLine(c) {
  const k = c || { stolen: 0, wrecked: 0, chased: 0 };
  if (lang() === 'zh') return G.chaos(k);
  const parts = [['stolen', k.stolen], ['wrecked', k.wrecked], ['chased', k.chased]].filter(([, n]) => n > 0).map(([w, n]) => `${n} ${w}`);
  if (k.mess > 0) parts.push(k.mess === 1 ? '1 mess left' : `${k.mess} messes left`);
  return parts.join(', ');
}
export function funnyLine(score, owner) {
  if (lang() === 'zh') return G.funnyLine(score, owner || G.THEY, spotOf(score.spots));
  const m = score.dragged, t = score.treats, r = score.rips, sh = score.shoes || 0, h = score.holes || 0, c = score.chaos;
  const parts = [m >= 1 ? `Dragged ${owner} ${m} m.` : `Barely dragged ${owner} at all.`];
  if (t > 0) parts.push(t === 1 ? `Got 1 treat from ${owner}.` : `Got ${t} treats from ${owner}.`);
  if (sh > 0) parts.push(sh === 1 ? 'Ate 1 shoe.' : `Ate ${sh} shoes.`);
  if (c && c.shredded > 0) parts.push(c.shredded === 1 ? 'Shredded a cushion.' : `Shredded ${c.shredded} cushions.`);
  if (c && c.boxed > 0) parts.push(c.boxed === 1 ? 'Shredded the parcel box.' : `Shredded the parcel box ${times(c.boxed)}.`);
  if (c && c.buried > 0) parts.push(c.buried === 1 ? 'Buried the evidence.' : `Buried ${c.buried} things.`);
  if (c && c.dodged > 0) parts.push(c.dodged === 1 ? 'Dodged bedtime once.' : `Dodged bedtime ${c.dodged} times.`);
  if (h > 0 && !(c && c.buried >= h)) parts.push(h === 1 ? 'Dug 1 hole.' : `Dug ${h} holes.`);
  if (r > 0) parts.push(`Stole the lead ${times(r)}.`);
  const where = spotLine(score.spots);
  if (where) parts.push(where);
  if (c && c.doona) parts.push('Pulled the doona off the bed.');
  if (c && c.splashed) parts.push('Splashed the water bowl dry.');
  if (c && c.chased > 0) parts.push(`Chased ${c.chased === 1 ? '1 thing' : c.chased + ' things'}, caught none.`);
  parts.push('Regrets: none.');
  return parts.join(' ');
}

const PLACE = { shelter: 'shelter', court: 'court', tap: 'tap', bench: 'bench', gums: 'far gums', loops: 'loops' };
export function walkLine(walk, owner) {
  if (!walk) return null;
  if (lang() === 'zh') {
    const places = walk.places || [];
    const q = places.find(p => p.how === 'led' && G.hasPlace(p.place)) || places.find(p => p.how === 'own' && G.hasPlace(p.place));
    const best = walk.dodges >= 2 ? 'dodges' : walk.tricks >= 2 ? 'tricks' : walk.tricks === 1 ? 'trick' : walk.read >= 2 ? 'read' : '';
    return G.walkLine(q, best, walk, owner || G.THEY);
  }
  const n = owner || 'them', places = walk.places || [];
  const q = places.find(p => p.how === 'led' && PLACE[p.place]) || places.find(p => p.how === 'own' && PLACE[p.place]);
  const parts = [];
  if (q) parts.push(q.how === 'led' ? `took ${n} to the ${PLACE[q.place]}` : `went to the ${PLACE[q.place]} on her own`);
  const best = walk.dodges >= 2 ? `dodged ${n} ${walk.dodges} times`
    : walk.tricks >= 2 ? 'sat and rolled for biscuits' : walk.tricks === 1 ? 'sat for a biscuit'
      : walk.read >= 2 ? `read ${walk.read} pee-mails` : '';
  if (best) parts.push(best);
  if (!parts.length) return null;
  const line = parts.join(', ');
  return line[0].toUpperCase() + line.slice(1) + '.';
}

export const PARK_LINE_EN = { line: 'At the park: {list}.', and: ', ', flat: '{n} knocked flat', stolen: ['{n} thing stolen', '{n} things stolen'],
  wrecked: '{n} wrecked',
  races: ['{n} dog race', '{n} dog races'],
  hide: 'best getaway {n} s {at}', at: { shrub: 'in the bushes', shelter: 'under the shelter', gum: 'behind a gum' } };
export const PARK_LINE = overlay(PARK_LINE_EN, ZH.PARK_LINE);
export function parkLine(park) {
  if (!park) return '';
  const W = PARK_LINE, n = (t, v) => t.replace('{n}', String(v)), parts = [], s = Math.round(park.hide || 0);
  if (park.flat > 0) parts.push(n(W.flat, park.flat));
  if (park.stolen > 0) parts.push(n(W.stolen[park.stolen === 1 ? 0 : 1], park.stolen));
  if (park.wrecked > 0) parts.push(n(W.wrecked, park.wrecked));
  if (park.races > 0) parts.push(n(W.races[park.races === 1 ? 0 : 1], park.races));
  if (s > 0) parts.push(n(W.hide, s).replace('{at}', W.at[park.hideAt] || '').trim());
  return parts.length ? W.line.replace('{list}', parts.join(W.and)) : '';
}

export const STASH_WORDS_EN = { sock: ['a sock', 'two socks'], shoe: ['{his} shoe', 'both {his} shoes'], cushion: ['a cushion', 'two cushions'],
  remote: ['the remote', 'the remote'], ball: ["the kid's ball", "the kid's ball"], parcel: ['the parcel', 'the parcel'],
  plant: ['a pot plant', 'two pot plants'], squeaky: ['his squeaky toy', 'his squeaky toys'], dogball: ['his ball', 'his balls'], ring: ['his ring', 'his rings'],
  tennis: ['a tennis ball', 'two tennis balls'], bone: ['an old bone', 'two old bones'], glove: ['a glove', 'two gloves'], oldball: ['an old ball', 'two old balls'] };
export const STASH_WORDS = overlay(STASH_WORDS_EN, ZH.STASH_WORDS);
export function stashLine(stash, who = 'victor') {
  if (!stash || !stash.length) return null;
  const kinds = [];
  for (const w of stash) if (STASH_WORDS[w] && !kinds.includes(w)) kinds.push(w);
  if (!kinds.length) return null;
  if (lang() === 'zh') return fillWho(G.stash(kinds.map(k => STASH_WORDS[k][stash.filter(w => w === k).length > 1 ? 1 : 0])), who);
  return fillWho('Her stash: ' + kinds.map(k => STASH_WORDS[k][stash.filter(w => w === k).length > 1 ? 1 : 0]).join(', ') + '.', who);
}

export const THOUGHTS_EN = {
  pen: ['The barrier was more of a suggestion.'], bench: ['He said back in a sec. I heard help yourself.'],
  parcel: ['Box. Excellent mouthfeel. Five stars.'], sock: ['The sock was asking for it.'],
  accused: ['I have done nothing. Witnesses are lying.'], accident: ['Indoors is just outside with a roof.'],
  rat: ['Rat. Fast. Rude. One star.'], secret: ['Old bone. Vintage. Earthy finish.'], picnic: ['Sandwich. Stolen. Somehow tastier.'],
  pockets: ['Pockets. Biscuits, a tissue, more biscuits. Four stars.'], kid: ["Small human sat down. We're friends now."],
  visitor: ['Greeted the guest. Thoroughly.'], slipped: ['Out. Nobody saw. Nobody ever sees.'], ripped: ["I'm in charge of walks now."],
  beat: ['Beat him there. Easy.'],
  dodged: ['Lead? Never heard of it.'],
  chase: ['Chased the white dog. Or it chased me. I won.'],
  lead: ['Brought him the lead. He took the hint.'],
  wee: ['Left a message for the dogs on this street.', "Signed it. They'll know I was here."],
  poo: ["Done. You carry it. That's the deal.", 'Left you something. Bags are in your pocket.', "Don't watch. You always watch."],
  grass: ['Grass. Crunchy. Three stars.', 'Mmm, I love salad.'],
  roll: ['Found a smell. Wearing it home.', 'Itchy back. Grass fixed it.'],
  meeting: ["He's talking to the laptop again. The laptop never answers.", "He's on mute. So am I. For now."],
  call: ["He's using the important voice. Good time to bark.", "He walks in circles when he's on the phone. And I'm the dog.",
    "Who is he talking to. Is it about me. It's about me."],
  vacuum: ['The round one is back. It eats crumbs. MY crumbs.'],
  couch: ['Couch. Soft. Warm. Smells like him. Five stars.', "He says I'm on his side. All sides are my side."],
  pool: ["They jumped in on purpose. I'll never understand them.", "Under the table. Nobody's making me swim.",
    "Big water. Splashing. I'm under the table. I'm fine."],
  cat: ['I hate that cat so much.'],
  dogFriend: ["Finally. The one who's been leaving the messages.", 'Hello new best friend! I love your smell!'],
  lunchLeft: ["He made this for me. He just doesn't know yet."],
  dinner: ['Sitting nicely. Sitting very nicely. Plate, please.', "Haven't eaten in hours. Minutes. Hours."],
};
export const THOUGHTS = overlay(THOUGHTS_EN, ZH.THOUGHTS);

export const ROUTINE_EN = {
  wake: ['Up. Walk. Now.', "He's not up. One lick should fix that.", "I wonder what's for breakfast. It's biscuits. It's always biscuits. Still exciting."],
  nap: ['Long morning. Barked at two things. Nap.'],
  doorbell: ["DOORBELL. Everyone stay calm. I'll handle it.", "Someone's here. It's for me. It's always for me."],
  bed: ['Big day. Barked at things. Got pats. Ten stars.', "Same again tomorrow. Can't wait."],
};
export const ROUTINE = overlay(ROUTINE_EN, ZH.ROUTINE);

export const QUIET_EN = ['Bored. Considering the couch.', 'Checked my toys. All there. Bored of all of them.', 'Staring at him until something happens.'];
export const QUIET = overlay(QUIET_EN, ZH.QUIET);

export const DIARY_EN = {
  pen: [{ seen: 'Escaped. {He} saw. Worth it.', unseen: 'Escaped. Nobody saw.' }],
  bench: ['Ate {his} toast. {He} was right there. Sort of.'],
  parcel: ['A box came. I opened it. All of it.'],
  'steal:sock': ["Found a sock. It's mine now."], 'steal:shoe': ['Borrowed {his} shoe. Indefinitely.'],
  'steal:remote': ['Hid the remote. TV is cancelled.'], 'steal:plant': ["Moved next door's plant. Improved it."],
  'wreck:bin': ['Went through the bin. Research.'], 'wreck:wheelie': ["Tipped the big bin. Not my rubbish."],
  'wreck:cushion': ['Opened a cushion. Mostly fluff.'], 'wreck:tp': ['Unrolled the toilet paper. Someone had to.'],
  'chain:bin': ['Tipped the bin. While {he} cleaned it, I ate.'], 'chain:window': ['Barked out the front. {He} looked. I moved in.'],
  'chain:tp': ['Toilet paper down the hall. {He} rolled. I took the parcel.'], 'chain:shoe': ['Hid {his} shoe. {He} searched. I found the biscuits.'],
  picnic: ['Took a sandwich off a picnic. They had plenty.'], pockets: ['Checked {his} pockets. Biscuits, as suspected.'],
  kid: ['Made a small friend. They had crumbs.'],
  slipped: [{ seen: 'Slipped the lead. {He} noticed. Eventually.', unseen: 'Slipped the lead. Nobody noticed.' }],
  ripped: ['Took the lead off {him}. I walk me now.'], beat: ["Raced {him} home. Won. {He} says {he} wasn't racing."],
  dodged: ['Dodged the lead. Twice.'], chase: ['Chased a dog. Made a friend. Or an enemy.'],
  lead: ['Brought {him} the lead.'],
  'wreck:couch': ['Redecorated the couch.'], 'steal:cushion': ['Borrowed a cushion. For a nap.'],
  'fence:together': ['Lay by the fence with the dog next door. Good chat.'],
  stash: ["Put things behind the couch. Don't look."],
  stared: ['Got the stare. Did not blink first.'], gotAway: ["{He} chased me. {He} gave up. I'm faster."],
  caughtOut: ["Got caught. I'm appealing."], nipped: ['Nipped {his} trousers. {He} did a little dance.'],
  'chase:birds': ["Moved the magpies on. You're welcome."], rat: ['Chased a rat. Rat one, me also one.'],
  secret: ['Dug up an old bone. Vintage.'],
  'fence:chase': ['Ran the fence with the dog next door. We won.'], 'fence:give': ["Posted a sock under the fence. He'll love it."],
  visitor: ['Said hello to the visitor. With my whole body.'],
  accident: {
    wee: [{ seen: 'Weed on the rug. {He} used the voice.', seenFloor: 'Weed on the floor. {He} used the voice.', unseen: 'Weed inside. {He} found it with {his} sock.', lost: 'Weed inside. Still a secret.' }],
    poo: [{ seen: 'Pooed inside. {He} used the voice.', unseen: 'Pooed inside. {He} found it eventually.', lost: "Pooed inside. {He}'ll find it. Eventually." }],
  },
};
export const DIARY = overlay(DIARY_EN, ZH.DIARY);
export const FILLERS_EN = { wake: 'Woke up. Already hungry.', breakfast: 'Breakfast. Gone in seconds.', walk: 'Walk. Read all my messages.', bed: 'Bed. No regrets.' };
export const FILLERS = overlay(FILLERS_EN, ZH.FILLERS);
