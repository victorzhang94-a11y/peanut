import { IDS, DEFS } from './thingwords.js?v=f075809';
import { EXTRAS } from './firsts.js?v=f075809';
import { MOMENTS_OWNER } from './moments.js?v=f075809';
import { TRICKS } from './tricks.js?v=f075809';
import { STEPS, MISCHIEF, fillWho } from './peanutwords.js?v=f075809';
import { MOMENTS_PEANUT } from './ownermood.js?v=f075809';
import { SECRETS } from './secrets.js?v=f075809';
import { KINDS } from './discoveries.js?v=f075809';
import { VISITORS } from './visitor.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { FOUND, TEASE } from './findwords.js?v=f075809';

export const KEY = 'peanutsDay.finds';
const LUNGE = 'walk:0';
const CHAINS = ['bin', 'window', 'tp', 'shoe'];
const all = (side, group, ids) => ids.map(id => ({ id: group + ':' + id, side }));
export const FINDS = [
  ...all('you', 'thing', IDS), ...all('you', 'first', EXTRAS), ...all('you', 'moment', MOMENTS_OWNER), ...all('you', 'trick', Object.keys(TRICKS)),
  ...all('peanut', 'badge', [...STEPS.flatMap(s => [0, 1, 2].map(i => s + ':' + i)).filter(id => id !== LUNGE), 'friend', 'feeder', 'rug', 'sand']),
  ...all('peanut', 'hers', MOMENTS_PEANUT), ...all('peanut', 'chain', CHAINS), ...all('peanut', 'secret', SECRETS),
  ...all('both', 'boss', ['won']), ...all('both', 'lying', Object.keys(KINDS)), ...all('both', 'visitor', Object.keys(VISITORS)),
];
const HAS = new Set(FINDS.map(f => f.id));

export function foundNow(game) {
  const out = [], add = (group, id, on) => { if (on && HAS.has(group + ':' + id)) out.push(group + ':' + id); };
  const OD = game.ownerDay, P = game.asPeanut;
  if (P) {
    for (const s of STEPS) for (let i = 0; i < 3; i++) add('badge', s === 'home' && i === 0 && game.breakfast === 'puzzle' ? 'feeder' : s + ':' + i, P.done[s][i]);
    for (const k of ['rug', 'sand']) add('badge', k, P.extra[k]);
    add('badge', 'friend', game.nextDoor && game.nextDoor.togetherAt > -Infinity);
    for (const k of MOMENTS_PEANUT) add('hers', k, P.his && P.his.seen[k]);
    for (const k of CHAINS) add('chain', k, P.chains && P.chains.landed[k]);
    if (P.secret) add('secret', P.secret.kind, P.secret.found);
  } else if (OD) {
    for (const k of (OD.world && OD.world.firsts.seen) || []) add(EXTRAS.includes(k) ? 'first' : 'thing', k, true);
    const seen = (game.day && game.day.stats.moments) || {};
    for (const k of MOMENTS_OWNER) add('moment', k, seen[k]);
    if (OD.trick) add('trick', OD.trick.kind, OD.trick.clicked);
  }
  for (const f of (game.discover && game.discover.list) || []) add('lying', f.kind, f.state !== 'lying');
  add('visitor', game.visitorId, game.flags && game.flags.greeted);
  add('boss', 'won', game.flags && game.flags.boss && game.flags.boss.done === 'won');
  return [...new Set(out)];
}

const known = list => [...new Set((Array.isArray(list) ? list : []).filter(id => HAS.has(id)))];
export function readFinds(store) {
  try {
    const s = (store && JSON.parse(store.getItem(KEY))) || {}, d = s.day || {};
    return { got: known(s.got), day: { key: typeof d.key === 'string' ? d.key : '', fresh: known(d.fresh) } };
  } catch { return { got: [], day: { key: '', fresh: [] } }; }
}

export function bank(store, ids, key) {
  const was = readFinds(store), had = new Set(was.got), same = key === null || key === was.day.key;
  const fresh = [...(same ? was.day.fresh : [])];
  for (const id of known(ids)) if (!had.has(id)) { had.add(id); fresh.push(id); }
  const got = [...had];
  try {
    if (!store) throw new Error('no store');
    store.setItem(KEY, JSON.stringify({ got, day: { key: key === null ? was.day.key : key, fresh } }));
  } catch { return { fresh: known(ids), got: null }; }
  return { fresh, got };
}

const fill = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
export function findsLine(game, store, key) {
  const { fresh, got } = bank(store, foundNow(game), key), of = FINDS.length, n = got ? got.length : null;
  const card = got ? fill(FOUND.card, { m: n, of }) : '';
  const line = fill(!got ? FOUND.only : n >= of ? FOUND.all : fresh.length ? FOUND.today : FOUND.far, { n: fresh.length, m: n, of });
  const had = new Set(got || fresh), missing = FINDS.filter(f => !had.has(f.id));
  const can = missing.filter(f => f.id !== 'thing:makeup' || game.who === 'emily'), left = can.length ? can : missing;
  if (!left.length) return { line, hint: '', id: null, n, of, card };
  const rand = dateRand(game.date, 'findsHint'), other = game.asPeanut ? 'you' : 'peanut', mine = rand() < 2 / 3;
  const from = left.filter(f => (f.side !== other) === mine), list = from.length ? from : left;
  const groups = [...new Set(list.map(f => f.id.split(':')[0]))], g = groups[Math.floor(rand() * groups.length) % groups.length];
  const those = list.filter(f => f.id.split(':')[0] === g), id = those[Math.floor(rand() * those.length) % those.length].id;
  return { line, hint: tease(id, game.who), id, n, of, card };
}
function tease(id, who) {
  const [g, a, b] = id.split(':');
  return fill(TEASE[id] || TEASE[g], { name: g === 'thing' ? DEFS[a].name : g === 'trick' ? TRICKS[a] : '',
    what: g === 'badge' && MISCHIEF[a] ? fillWho(MISCHIEF[a][b], who).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()) : '' });
}
