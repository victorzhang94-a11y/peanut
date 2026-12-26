import { TUNE } from './tune.js?v=dc17f8a';
import { los } from './geom.js?v=dc17f8a';
import { said } from './quiet.js?v=dc17f8a';
import { named } from './lang.js?v=dc17f8a';
import { NAMES } from './helper.js?v=dc17f8a';
import { busy, sight } from './partner.js?v=dc17f8a';
import { partnerOk, textLine, ICON } from './texts.js?v=dc17f8a';
import { roomAt } from './game.js?v=dc17f8a';
import { doorways } from './doorways.js?v=dc17f8a';
import { roomSet } from './wallrooms.js?v=dc17f8a';
import { sayable } from './withher.js?v=dc17f8a';

const EPS = 1e-6;
const xOf = at => (Array.isArray(at) ? at[0] : at.x), zOf = at => (Array.isArray(at) ? at[1] : at.z);

function mute(game, p, swim, bed) {
  if ((p.inBed && !(bed && game.helper && p === game.helper.p)) || p.couch === 'lie' || p.ground || p.downT > 0) return true;
  return !!game.helper && p === game.helper.p && busy(game, { swim, bed });
}
function capped(game, S) {
  const P = game.asPeanut, V = P ? P.voice : game.ownerDay && game.ownerDay.voice;
  return S.n + (V ? V.n : 0) >= (P ? TUNE.asPeanut.thoughts : TUNE.ownerDay.thoughts).max;
}
const quiet = (game, past) => !(past && game.thought === past ? said(Object.create(game, { thought: { value: null } })) : said(game));
export const frenzied = game => !!game.dog && (!!game.dog.frenzy || game.dog.state === 'growl');
export const textable = game => !!game.helper && partnerOk(game) && !game.match;

function joined(world, a, b) {
  if (!a || !b) return false;
  if (roomSet(world, [a]).has(b)) return true;
  const ds = doorways(world);
  for (let i = 0; i < ds.length; i++) { const r = ds[i].rooms; if ((r[0] === a && r[1] === b) || (r[0] === b && r[1] === a)) return true; }
  return false;
}

export function hearer(game, at, { swim = false, only = null, bed = false } = {}) {
  const x = xOf(at), z = zOf(at), near = TUNE.ownerDay.partner.wave.near, h = game.helper;
  const toYou = !game.asPeanut && at === game.owner, mine = toYou ? roomAt(game, x, z) : null;
  let best = null, bd = Infinity;
  for (const p of [game.asPeanut ? game.owner : null, h ? h.p : null]) {
    if (!p || (only && p !== only) || mute(game, p, swim, bed)) continue;
    const r = Math.hypot(p.x - x, p.z - z);
    if (r > near + EPS || r >= bd) continue;
    if (!los(p.x, p.z, x, z, sight(game)) && !(toYou && joined(game.world, roomAt(game, p.x, p.z), mine))) continue;
    best = p; bd = r;
  }
  return best;
}

export const nameOf = (game, p) => (p === game.owner ? NAMES[game.who] || NAMES.victor : p.name);

export const createSpeech = () => ({ said: new Set(), n: 0, calm: 0, held: false, line: null });

export function speak(S, game, key, line, p, { free = false, past = null, text = false, frenzy = false, for: secs = 0 } = {}) {
  if (!sayable(game, line, p)) return false;
  if (!S || !p || S.line || S.held || S.said.has(key) || (!free && capped(game, S)) || !quiet(game, past)) return false;
  if (frenzy ? !frenzied(game) : frenzied(game) || S.calm > EPS) return false;
  if (text && !textable(game)) return false;
  S.said.add(key);
  if (!free) S.n++;
  const name = nameOf(game, p), by = text ? 'text' : 'them';
  S.line = { key, text: text ? ICON.partner + named(name, line) : line, p, by, frenzy, t: secs || (text ? TUNE.ownerDay.texts.for : TUNE.speech.for), view: null };
  S.line.view = { text: S.line.text, p, by, name, line };
  return true;
}

export function nag(S, game, key, line, { bed = true, past = null, for: secs = 0 } = {}) {
  if (!game.helper) return false;
  const p = hearer(game, game.owner, { bed });
  return p ? speak(S, game, key, line, p, { free: true, past, for: secs }) : speak(S, game, key, line, game.helper.p, { free: true, past, text: true });
}

export function stepSpeech(S, game, dt) {
  if (!S) return;
  const fr = frenzied(game);
  S.calm = fr ? TUNE.speech.calm : Math.max(0, S.calm - Math.max(0, dt));
  const L = S.line;
  if (!L) return;
  const over = !game.day || game.day.ended || (game.asPeanut && game.asPeanut.ended);
  const off = L.by === 'text' ? game.msg.left > 0 || !!game.match || textLine(game) !== ''
    : !!game.talk || (L.p !== game.owner && !game.cast.includes(L.p));
  if ((L.t -= dt) <= EPS || over || off || S.held || !!game.fading || (fr && !L.frenzy)) S.line = null;
}

export const speechLine = S => (S && S.line ? S.line.view : null);

export function pinLine(game, p, text) {
  if (!text || !p) return '';
  const home = (game.helper && p === game.helper.p) || (!!game.asPeanut && p === game.owner);
  return home ? named(nameOf(game, p), text) : '';
}
export const offScreen = at => !at || !!at.behind || Math.abs(at.x) > 1 || Math.abs(at.y) > 1;
export function heardOff(game, p, text, at) {
  if (!text || !p || !offScreen(at)) return '';
  const home = (game.helper && p === game.helper.p) || (!!game.asPeanut && p === game.owner);
  return home ? named(nameOf(game, p), text) : '';
}
