import { messLeft } from './mess.js?v=0da81a3';
import { createFind } from './parkfind.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const HERS = ['spent', 'plantTreats', 'rips', 'tugs', 'shoes', 'crashes', 'scrapsGone', 'dugHome', 'hoseTries'];
const CHAOS = ['stolen', 'wrecked', 'chased', 'buried', 'shredded', 'boxed', 'dodged', 'stashed', 'given', 'nips'];
const WALK = ['read', 'tricks', 'pockets', 'dodges'];
const GONE = new Set(['stashed', 'buried', 'gone']);
const NOT_KEPT = new Set(['parkbin', 'wheelie', 'tp']);
const OVER = new Set(['done', 'spent', 'shredded', 'collected', 'found', 'dropped', 'moved']);
const MOMENTS = ['lost', 'out', 'power', 'nextParcel', 'pot'];

const most = a => a.slice(0, TUNE.resume.most);
const pick = (from, keys) => { const o = {}; for (const k of keys) if (from && from[k] !== undefined) o[k] = from[k]; return o; };
const copy = v => JSON.parse(JSON.stringify(v));

export function recordOf(game) {
  const P = game.asPeanut, OD = game.ownerDay, nd = game.nextDoor;
  return { breakfast: game.breakfast, meals: P ? [!!(P.meal && P.meal.done), !!(P.dinner && P.dinner.done)] : null, bond: game.bond ? game.bond.v : null, jobs: (game.day && game.day.stats.jobs) || null, together: !!nd && nd.togetherAt > -Infinity, heard: game.heard ? most([...game.heard]) : [],
    her: P ? hers(game, P) : null, yours: OD ? yours(game, OD) : null };
}
function hers(game, P) {
  const C = P.chaos, W = P.walk, D = P.diary;
  return { n: pick(P, HERS), done: P.done, bigs: P.bigs, extra: P.extra, dragged: P.dragged, holes: most(P.holes), wee: most(P.spots.wee), poo: most(P.spots.poo),
    chaos: pick(C, CHAOS), wrecks: C.wrecks.filter(w => w.done && !NOT_KEPT.has(w.what)).map(w => w.id),
    things: C.items.filter(q => q.counted || GONE.has(q.state)).map(q => [q.id, GONE.has(q.state) ? q.state : '', q.x, q.z, !!q.counted, !!q.chewed]),
    stash: P.schemes && P.schemes.stash ? P.schemes.stash.map(q => q.id) : [], wants: P.wants ? P.wants.got : null, mood: P.mood ? P.mood.v : null, seen: P.his ? P.his.seen : null,
    diary: D ? { notes: most(D.notes), crime: D.crime, fill: D.fill } : null, chains: P.chains ? P.chains.landed : null, secret: !!P.secret && P.secret.found,
    walk: W ? { ...pick(W, WALK), places: most(W.places), over: most([...W.overMarked]), scent: !!W.scentKept || !!(W.scent && W.scent.found) } : null,
    park: P.park ? { ...P.park, from: most(P.park.from), wrecks: most(P.park.wrecks) } : null, mess: messLeft(game) + (P.messKept || 0) };
}
function yours(game, OD) {
  const W = OD.world, L = OD.later;
  return { tried: most([...game.tried]), log: most(OD.log.filter(l => l.kind !== 'hit')), seen: W ? most([...W.firsts.seen]) : [], find: !!(W && W.find && W.find.state === 'found'),
    friends: !!(W && W.friends && W.friends.made), trick: pick(OD.trick, ['tries', 'clicked']), stash: { items: OD.stash.items, found: OD.stash.found, runs: OD.stash.runs.filter(r => OVER.has(r.state)).map(r => r.what) },
    foiled: OD.foiled ? [...OD.foiled.done] : [], later: L ? { earned: L.earned, done: L.done, fetches: L.fetches } : null, cook: pick(OD.cook, ['done', 'taken']), hose: !!(OD.hose && OD.hose.done),
    best: OD.fetch ? OD.fetch.best : 0, over: MOMENTS.filter(k => OD[k] && OVER.has(OD[k].state)).map(k => [k, OD[k].state]), hosed: !!(game.grubby && game.grubby.did), late: !!(game.feed && game.feed.late),
    meeting: game.work && game.work.moved && !game.work.over.meeting && !game.work.now ? game.work.moved : null };
}

export function putRecord(game, rec) {
  if (!rec || typeof rec !== 'object') return;
  rec = copy(rec);
  if (rec.breakfast) game.breakfast = rec.breakfast;
  if (rec.heard && rec.heard.length) game.heard = new Set([...(game.heard || []), ...rec.heard]);
  if (game.bond && Number.isFinite(rec.bond)) game.bond.v = rec.bond;
  if (rec.together && game.nextDoor) game.nextDoor.togetherAt = game.time - TUNE.daily.friend.togetherRest;
  const J = game.jobs, s = game.day.stats;
  if (J && rec.jobs) {
    const done = J.list.filter(j => j.state === 'done').length;
    J.before = { done: Math.max(0, rec.jobs.done - done), offered: Math.max(0, rec.jobs.offered - J.list.length) };
    s.jobs = { done: done + J.before.done, offered: J.list.length + J.before.offered };
  }
  if (game.asPeanut && rec.her) putHers(game, game.asPeanut, rec.her);
  if (game.ownerDay && rec.yours) putYours(game, game.ownerDay, rec.yours);
}
function putHers(game, P, r) {
  const C = P.chaos, W = P.walk, D = P.diary;
  Object.assign(P, r.n);
  for (const k in r.done) if (P.done[k]) P.done[k] = r.done[k];
  Object.assign(P.bigs, r.bigs); Object.assign(P.extra, r.extra); Object.assign(P.dragged, r.dragged);
  P.holes = r.holes; P.spots.wee = r.wee; P.spots.poo = r.poo;
  Object.assign(C, r.chaos);
  for (const w of C.wrecks) if (r.wrecks.includes(w.id)) w.done = true;
  for (const [id, state, x, z, counted, chewed] of r.things) {
    const q = C.items.find(i => i.id === id);
    if (!q) continue;
    q.counted = counted; if (chewed) q.chewed = true;
    if (state && q !== C.toy) Object.assign(q, { state, x, z });
  }
  if (P.schemes && P.schemes.stash) for (const id of r.stash) { const q = C.items.find(i => i.id === id); if (q) P.schemes.stash.push(q); }
  if (P.wants) Object.assign(P.wants.got, r.wants);
  if (P.mood && Number.isFinite(r.mood)) P.mood.v = r.mood;
  if (P.his) Object.assign(P.his.seen, r.seen);
  if (P.chains) Object.assign(P.chains.landed, r.chains);
  if (P.secret && r.secret) P.secret.found = true;
  if (D && r.diary) {
    D.notes = r.diary.notes.map(q => ({ ...q, t: -1e6 }));
    D.kinds = new Set(D.notes.map(q => q.kind)); D.crime = r.diary.crime;
    const F = r.diary.fill; if (F && F.bed) F.bed = null; Object.assign(D.fill, F);
  }
  if (W && r.walk) {
    Object.assign(W, pick(r.walk, WALK)); W.places = r.walk.places; W.overMarked = new Set(r.walk.over);
    W.scentKept = !!r.walk.scent;
  }
  if (P.park && r.park) Object.assign(P.park, r.park);
  P.messKept = 0; P.messKept = Math.max(0, r.mess - messLeft(game));
}
function putYours(game, OD, r) {
  const W = OD.world;
  for (const id of r.tried) game.tried.add(id);
  OD.log = r.log;
  if (W) { W.firsts.seen = new Set(r.seen); W.firsts.triedN = game.tried.size; if (W.find === undefined && game.grid) W.find = createFind(game); if (W.find && r.find) W.find.state = 'found'; if (W.friends && r.friends) W.friends.made = true; }
  if (OD.trick) Object.assign(OD.trick, r.trick);
  OD.stash.items = r.stash.items; OD.stash.found = r.stash.found;
  for (const q of OD.stash.runs) if (r.stash.runs.includes(q.what)) q.state = 'done';
  if (OD.foiled) for (const k of r.foiled) OD.foiled.done.add(k);
  if (OD.later && r.later) Object.assign(OD.later, r.later);
  if (OD.cook) Object.assign(OD.cook, r.cook);
  if (OD.hose && r.hose) OD.hose.done = true;
  if (OD.fetch) OD.fetch.best = r.best;
  for (const [k, state] of r.over) if (OD[k]) OD[k].state = state;
  if (game.grubby && r.hosed) game.grubby.did = true;
  if (game.feed && r.late) game.feed.late = true;
  const w = game.work;
  if (w && r.meeting) { w.moved = r.meeting; w.over.meeting = false; w.reminded.meeting = clockHours(game.day) >= r.meeting - TUNE.work.remind / 60; }
}
