import { TUNE } from './tune.js?v=f075809';
import { DODGY } from './dodgywords.js?v=f075809';
import { PLACES, dodge, inYard, hourOf, say, think, who } from './dodgyhouse.js?v=f075809';
import { SOCKS, landed, lands, worse } from './dodgydrama.js?v=f075809';
import { crossed } from './dodgyyard.js?v=f075809';
import { sendable, openNear, youThink } from './ownerday.js?v=f075809';
import { errand, atErrand, onErrand } from './jobs.js?v=f075809';
import { cue } from './react.js?v=f075809';
import { inRect } from './geom.js?v=f075809';
import { goneIn } from './boss.js?v=f075809';

const T = () => TUNE.dodgy.deal, EPS = 1e-9;
export const DEAL_AT = PLACES.lot;
export const HOME = [[3.98, 7.0], [5.8, 9.4], [0.75, 7.85]];
export const FIX_AT = { washer: [-4.85, -61.55], bike: [-4.75, -63.5], mower: [-4.85, -62.4] };

const open = game => !!game.dodgy && !goneIn(game) && !game.asPeanut && dodge(game).deal === 'open' && hourOf(game) >= T().hours[0] - EPS && hourOf(game) < T().hours[1] && game.dodgy.awake &&
  !game.owner.carrying && !game.owner.inBed && !game.fading && !inYard(game.owner) && !(game.dodgy.yard.shooT > 0);
export const dealOpen = game => !!game.dodgy && !goneIn(game) && dodge(game).deal === 'open' && hourOf(game) >= T().hours[0] - EPS && hourOf(game) < T().hours[1];
export function dodgyOffers(game) {
  if (!game.dodgy) return;
  const at = () => PLACES.box;
  game.offers.push({ key: 'dealYes', at, reach: T().reach, sight: false, rank: 0.9, when: open }, { key: 'dealNo', at, reach: T().reach, sight: false, rank: 0.9, beside: true, when: open });
}
export function dealTap(game, key) {
  const f = dodge(game), D = game.dodgy;
  if (!open(game)) return;
  f.deal = key === 'dealYes' ? 'yes' : 'no';
  cue(game.owner, key === 'dealYes' ? 'nod' : 'wave', 1.4);
  D.owe = f.deal;
  game.events.push('dodgy:deal');
}

export function stepDeal(game, D, dt) {
  const f = dodge(game);
  if (D.owe && (D.quietT > 0 ? game.talk === null : true)) {
    if (!D.awake) D.owe = null;
    else if (say(game, D, D.bloke, DODGY[D.owe], { from: 14, over: true })) { cue(D.bloke, D.owe === 'yes' ? 'clap' : D.owe === 'no' ? 'headShake' : 'armsUp', 2); D.owe = null; }
  }
  if (f.deal === 'no' && !D.awake) f.deal = 'gone';
  const it = game.asPeanut && D.items ? D.items.deal : null;
  if (f.deal === 'stolen' && it && it.state === 'lying' && game.dog.z > game.fence && it.z < game.fence) home(it);
  if (f.deal !== 'yes' && f.deal !== 'stolen') return;
  const H = D.home, o = game.owner, d = game.dog, in_ = !!game.indoors || inRect(d.x, d.z, game.world.rooms.living);
  if (!in_ || !game.day || game.day.ended) { H.t = 0; return; }
  if (D.deal === 'telly') telly(game, D, f, H, dt);
  else if (D.deal === 'gnome') gnome(game, D, f, H);
  else if (D.deal === 'fish') fish(game, H, dt);
  else visit(game, D, f, H, dt);
}
const mine = (game, f, text) => { if (!f.home && (game.asPeanut ? think(game, text) : youThink(game, text, 'dodgy:home') || think(game, text))) f.home = true; };
const from = (b, q) => Math.hypot(b.x - q[0], b.z - q[1]);
function telly(game, D, f, H, dt) {
  const [on, off] = T().telly;
  if ((H.t -= dt) <= 0) { H.on = !H.on; H.t = H.on ? on : off; if (H.on) game.events.push('dodgy:telly'); }
  if (H.on && from(who(game), HOME[0]) < 4.5) mine(game, f, DODGY.home.telly);
}
function gnome(game, D, f, H) {
  const q = HOME[H.i], a = Math.min(from(game.owner, q), from(game.dog, q));
  if (a > T().gnome) { if (!H.away) { H.away = true; H.i = (H.i + 1) % HOME.length; H.n++; } } else H.away = false;
  if (H.n > 1 && from(who(game), HOME[H.i]) < 3.2) mine(game, f, DODGY.home.gnome);
}
function fish(game, H, dt) {
  const F = T().fish;
  if (H.on) { if ((H.t -= dt) <= 0) { H.on = false; H.t = F.rest; } return; }
  if (H.t > 0) { H.t -= dt; return; }
  if (Math.min(from(game.owner, HOME[0]), from(game.dog, HOME[0])) > F.near) return;
  H.on = true; H.t = F.sing;
  game.events.push('dodgy:fish');
}
function visit(game, D, f, H, dt) {
  const M = T().mango, d = game.dog, mango = D.deal === 'mangoes';
  if (game.asPeanut) return;
  if (onErrand(d, 'dodgy')) {
    if (!atErrand(d, 'dodgy') || H.at) return;
    H.at = true;
    if (mango) { f.eaten++; cue(d, 'chew', M.eat); game.events.push('dodgy:mango'); if (f.eaten >= M.told) mine(game, f, DODGY.home.mangoes); } else { cue(d, 'wiggle', 2.4); game.events.push('dodgy:shoe'); }
    return;
  }
  H.at = false;
  if (mango && f.eaten >= M.most) return;
  if (H.wait === undefined) H.wait = f.eaten ? M.every : M.first;
  if ((H.wait -= dt) > 0 || !sendable(game)) return;
  H.wait = errand(game, 'wanderIn', openNear(game, [HOME[0][0], HOME[0][1] + 0.55]), HOME[0], mango ? M.eat + 0.6 : 5, 'dodgy') ? M.every : 5;
}
const OUT = { kind: '', x: 0, z: 0, home: false, on: false };
export function dealAt(game) {
  const D = game.dodgy, f = D && dodge(game);
  if (!D || f.deal === 'gone') return null;
  const it = game.asPeanut && D.items ? D.items.deal : null, had = f.deal === 'yes' || f.deal === 'stolen';
  if (it && had && it.state !== 'home') return null;
  const q = had ? HOME[D.deal === 'gnome' ? D.home.i : 0] : DEAL_AT;
  OUT.kind = D.deal; OUT.x = q[0]; OUT.z = q[1]; OUT.home = had; OUT.on = had && !!D.home.on;
  return OUT;
}


const home = it => { it.home[0] = HOME[0][0]; it.home[1] = HOME[0][1]; it.x = it.home[0]; it.z = it.home[1]; it.state = 'home'; };
const LOOK = { mangoes: 'mango', shoe: 'oneShoe', telly: 'telly', gnome: 'gnome', fish: 'fish' };
export function dodgyItems(game, item) {
  const D = game.dodgy;
  if (!D) return [];
  const mk = (far, what, at, more) => item('dodgy:' + far, what, at[0], at[1], { state: 'hidden', reach: T().take, place: 'street', far, ...more });
  const part = FIX_AT[D.fix], had = ['yes', 'stolen'].includes(dodge(game).deal);
  D.items = {
    deal: mk('deal', LOOK[D.deal], DEAL_AT, { eat: D.deal === 'mangoes' }), part: mk('part', 'part', part, { inYard: true }),
    sock: mk('sock', 'sock', lands(SOCKS[0]), { inYard: true, i: SOCKS[0] }), sock2: mk('sock2', 'sock', lands(SOCKS[1]), { inYard: true, i: SOCKS[1] }),
    hat: mk('hat', 'hat', PLACES.box), spanner: mk('spanner', 'spanner', [1.15, -54.1]), snags: mk('snags', 'snags', [5.4, -61.05], { inYard: true, eat: true, reach: 1.1 }),
  };
  if (had) home(D.items.deal);
  return Object.values(D.items);
}
const DRAMA = { sock: 'couple', sock2: 'couple', hat: 'police', spanner: 'car', snags: 'party' };
const WHEN = { hat: [10, 30], spanner: [30, 60], snags: [36, 58] };
export const hatOn = s => s >= WHEN.hat[0] && s < WHEN.hat[1];
export const snagsOn = s => s >= WHEN.snags[0] && s < WHEN.snags[1];
export const spannerOn = s => s >= WHEN.spanner[0] && s < WHEN.spanner[1];
const FREE = new Set(['hidden', 'home']);
export function stepItems(game, D) {
  const P = game.asPeanut, I = D.items, f = dodge(game);
  if (!P || !I) return;
  for (const k of Object.keys(I)) {
    const it = I[k];
    if (!FREE.has(it.state)) continue;
    let on = true;
    if (k === 'deal') on = f.deal !== 'gone' && (f.deal === 'stolen' || f.deal === 'yes' || dealOpen(game));
    else if (DRAMA[k]) on = D.kind === DRAMA[k] && !!D.scene && !f.over && (WHEN[k] ? f.s >= WHEN[k][0] && f.s < WHEN[k][1] : landed(f.s, it.i));
    if (on !== (it.state === 'home')) it.state = on ? 'home' : 'hidden';
  }
  const c = P.carry && P.carry.far ? P.carry : null;
  if (c && c !== D.had) {
    if (c.far === 'deal' && !c.counted && f.deal !== 'stolen') { f.deal = 'stolen'; c.home[0] = HOME[0][0]; c.home[1] = HOME[0][1]; D.owe = 'stolen'; game.events.push('dodgy:stolen'); }
    else if (DRAMA[c.far] && !c.was) worse(game, D);
    if (c.inYard && !c.was) crossed(game, D, 'steal');
    c.was = true;
  }
  D.had = c;
}
export function farBack(it) {
  if (it.far === 'deal' || it.far === 'part') it.state = 'home'; else it.state = 'gone';
  it.was = it.far === 'deal';
}
