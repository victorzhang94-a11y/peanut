import { TUNE } from './tune.js?v=0da81a3';
import { inRect, los, slideOn } from './geom.js?v=0da81a3';
import { onLadder, runHome, dropCarry, layDrop, iceCreamBy, knockFlat } from './people.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { SCREAM, ROBBED, GRUMBLE, LOST, EW, MUD, WET, DRAGGED, EASY } from './parkwords.js?v=0da81a3';
import { sees, startGetaway } from './ownerbrain.js?v=0da81a3';
import { chaosAct, COURT, looseBall, ballDown, ballBack, ballTo, PICNIC, clothBack } from './peanutchaos.js?v=0da81a3';
import { go } from './peanut/core.js?v=0da81a3';

export function createUproar() {
  return { pts: 0, level: 0, visit: false, best: { flat: 0, stolen: 0, wrecked: 0, hide: 0 }, hiding: false, hideT: 0, hideAt: null, shrub: null,
    pend: [], fled: [], called: false, screamT: 0, screams: 0, drop: null, ice: false, muds: 0 };
}
export function createParkTally() { return { flat: 0, stolen: 0, wrecked: 0, races: 0, hide: 0, hideAt: null, from: [], wrecks: [] }; }

const ENDS = ['retry', 'skip', 'lieDown'], LEAD = ['leadOn', 'getaway:caught'];
const SHOUT = ['scream', 'robbed', 'ew', 'mud', 'wet', 'dragged', 'easy'];
const PEOPLE = ['chase:walker', 'chase:jogger', 'chase:kid'];
const REACT = [null, 'edge', 'away', 'run'];

function inPark(game) {
  const r = game.street && game.street.park;
  return !!r && inRect(game.dog.x, game.dog.z, r);
}
function on(game) { return !!(game.parkChaosOn && game.uproar && game.asPeanut); }
function levelOf(pts) {
  const at = TUNE.asPeanut.uproar.at;
  let l = 0;
  for (let i = 1; i < at.length; i++) if (pts >= at[i]) l = i;
  return l;
}
function begin(U) {
  if (U.visit) return;
  U.visit = true;
  U.best.flat = U.best.stolen = U.best.wrecked = U.best.hide = 0;
}
const fleeing = p => !!(p && p.goal && p.goal.flee);
function any(list, of) { for (let i = 0; i < list.length; i++) if (of.includes(list[i])) return list[i]; return null; }
function count(list, e) { let n = 0; for (let i = 0; i < list.length; i++) if (list[i] === e) n++; return n; }

export function uproarLevel(game) { return on(game) && inPark(game) ? game.uproar.level : 0; }

export function addUproar(game, kind, p = null) {
  if (!on(game) || !inPark(game)) return;
  const U = game.uproar, G = TUNE.asPeanut.uproar.gain, P = game.asPeanut, day = P.park || (P.park = createParkTally());
  begin(U);
  if (kind === 'chase') U.pts += G.chase + (fleeing(p) ? G.again : 0);
  else if (kind === 'steal') {
    U.pts += G.steal;
    const from = day.from || (day.from = []);
    if (p === null || !from.includes(p)) { U.best.stolen++; day.stolen++; if (p !== null) from.push(p); }
  }
  else if (kind === 'flat') { U.pts += G.flat; U.best.flat++; day.flat++; }
  else if (kind === 'wreck') {
    U.pts += G.wreck;
    const keys = day.wrecks || (day.wrecks = []);
    if (p === null || !keys.includes(p)) { U.best.wrecked++; day.wrecked++; if (p !== null) keys.push(p); }
  }
  else return;
  U.level = levelOf(U.pts);
}

export function parkWreck(game, P, key) {
  if (!on(game) || !inPark(game)) return;
  P.ev.push('pwreck:' + key);
}

export function endUproar(game, why) {
  if (!game.uproar) return;
  if (game.asPeanut) game.asPeanut.drag = null;
  game.dog.crouch = false; game.dog.crouchAt = null;
  if (ENDS.includes(why)) { game.uproar = createUproar(); calmAll(game); rightBins(game); clean(game); return; }
  const U = game.uproar;
  if (why === 'left') {
    for (const h of U.pend) record(game.asPeanut, U, h);
    if (U.hiding) record(game.asPeanut, U, { t: U.hideT, at: U.hideAt });
  }
  U.pts = 0; U.level = 0; U.hiding = false; U.hideT = 0; U.shrub = null; U.pend.length = 0;
  if (why === 'left') { U.visit = false; U.fled.length = 0; rightBins(game); clean(game); }
  if (why === 'lead') giveBack(game, game.asPeanut);
}

export function stepUproar(game, P, dt) {
  if (!on(game)) return;
  const ev = game.events, mine = P.ev, A = TUNE.asPeanut, U = game.uproar;
  const end = any(ev, ENDS) || any(mine, ENDS);
  if (end) { endUproar(game, end); return; }
  iceCream(game, U);
  if (!inPark(game)) { endUproar(game, 'left'); leftWith(game, P); react(game, P, U, dt); return; }
  begin(U);
  stepStir(game, P, dt);
  U.pts = Math.max(0, U.pts - (U.hiding ? A.uproar.coolHidden : A.uproar.cool) * dt);
  let crashes = 0, chased = 0, wet = false;
  const chasers = P.chaos ? P.chaos.chasers : [];
  for (let i = 0; i < mine.length; i++) {
    const e = mine[i];
    if (e.startsWith('crash:')) { if (e !== 'crash:you') crashes++; }
    else if (e.startsWith('chase:')) {
      if (!PEOPLE.includes(e)) continue;
      let p = null;
      if (e === 'chase:walker' || e === 'chase:jogger') {
        for (; chased < chasers.length; chased++) {
          const c = chasers[chased];
          if (c.p && (c.what === 'walker' || c.what === 'jogger') && c.rest === A.chaseRest) { p = U.fled.includes(c.p) ? c.p : null; chased++; break; }
        }
      }
      addUproar(game, 'chase', p);
    } else if (e.startsWith('stole:')) addUproar(game, 'steal', e.slice(6));
    else if (e.startsWith('pwreck:')) {
      addUproar(game, 'wreck', e.slice(7));
      if (e.startsWith('pwreck:bin:')) ew(game, P, e.slice(11));
    } else if (e.startsWith('muddied:')) mudSays(game, U, e.slice(8));
    else if (e.startsWith('wetted:') && !wet) { wet = true; wetSays(game, e.slice(7)); }
  }
  const flats = Math.max(crashes, count(ev, 'flat') + count(mine, 'flat'));
  for (let i = 0; i < flats; i++) addUproar(game, 'flat');
  U.level = levelOf(U.pts);
  if (any(ev, LEAD) || any(mine, LEAD)) endUproar(game, 'lead');
  hide(game, P, U, dt);
  react(game, P, U, dt);
  U.fled.length = 0;
  for (let i = 0; i < game.cast.length; i++) if (fleeing(game.cast[i])) U.fled.push(game.cast[i]);
}


function react(game, P, U, dt) {
  const R = TUNE.asPeanut.uproar, d = game.dog, L = U.level, park = game.street.park, cast = game.cast, T = game.talk;
  if (T && SHOUT.includes(T.role) && !game.chatter && ((T.t -= dt) <= 1e-6 || !cast.includes(T.p))) game.talk = null;
  robbery(game, P, R, d, inPark(game), U.hiding, dt);
  if (U.screamT > 0) U.screamT = Math.max(0, U.screamT - dt);
  let called = false, stirred = false, loud = null, ld = Infinity;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (p.leaving || p.gone) { if (p.uproar) calm(p); continue; }
    if (p.robbed) continue;
    if (p.ew && stepAway(game, P, p, R, park, dt)) { stirred = true; continue; }
    if (L === 0 || !stirs(p, park)) { if (p.uproar) settle(p, d, R, dt); stirred = stirred || !!p.uproar; continue; }
    const busy = p.downT > 0 || p.stunT > 0 || p.rubT > 0;
    let pushed = true;
    if (p.kind === 'kid') {
      if (L >= 2 && !p.uproar && !busy) { callBack(game, p); called = true; }
      pushed = L >= 2;
    } else if (p.kind !== 'parent' && !busy && !runningOff(P, p)) {
      const r = Math.hypot(p.x - d.x, p.z - d.z);
      if (r <= (L === 3 ? R.near3 : L === 2 ? R.near2 : R.near)) {
        if (L === 3 && p.uproar !== 'run' && p.carry && (U.drop || (U.drop = dateRand(game.date, 'parkchaos:drop')))() < R.dropChance) dropCarry(game, p);
        p.uproar = REACT[L];
        away(p, d, pace(p, L, R), R, park);
        if (L === 3 && r < ld) { loud = p; ld = r; }
      } else pushed = false;
    }
    if (p.uproar) {
      if (pushed) p.backT = R.back;
      else settle(p, d, R, dt);
      stirred = stirred || !!p.uproar;
    }
  }
  if (called && !U.called) { U.called = true; P.ev.push('kids:called'); }
  if (L === 0 && !stirred) U.called = false;
  if (loud && !(U.screamT > 0) && (!game.talk || game.talk.role === 'scream')) {
    game.talk = { who: loud.id, role: 'scream', text: SCREAM[U.screams++ % SCREAM.length], t: TUNE.talk.for, p: loud };
    U.screamT = R.screamEvery;
    P.ev.push('uproar:scream');
  }
}

const stirs = (p, park) => onLadder(p) && !p.seated && inRect(p.x, p.z, park);
const runningOff = (P, p) => !!(P.chaos && P.chaos.fleeing.includes(p) && p.goal && p.goal.flee && !p.goal.uproar);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function pace(p, L, R) {
  if (L === 3) return Math.max(TUNE.asPeanut.fleeSpeed, (p.speed || 0) * TUNE.asPeanut.fleeRunK);
  return Math.max(L === 2 ? R.brisk : TUNE.people.walk, p.speed || 0);
}
function goalOf(p) {
  if (!(p.goal && p.goal.uproar)) p.goal = { x: p.x, z: p.z, speed: 0, stop: 0, face: null, flee: true, uproar: true, at: [0, 0] };
  return p.goal;
}
function away(p, d, v, R, park) {
  const k = Math.hypot(p.x - d.x, p.z - d.z), g = goalOf(p), ux = k > 1e-6 ? (p.x - d.x) / k : 0, uz = k > 1e-6 ? (p.z - d.z) / k : 0;
  g.x = clamp(p.x + ux * R.ahead, park[0] + R.edge, park[2] - R.edge);
  g.z = clamp(p.z + uz * R.ahead, park[1] + R.edge, park[3] - R.edge);
  g.speed = v; g.face = null;
}
function watch(p, d) {
  const g = goalOf(p);
  g.x = p.x; g.z = p.z; g.speed = TUNE.people.walk; g.at[0] = d.x; g.at[1] = d.z; g.face = g.at;
}
function callBack(game, p) {
  if (p.id === 'kid' && !p.uproarSpot) p.uproarSpot = p.spot;
  runHome(game, p);
  p.uproar = 'away';
}
function settle(p, d, R, dt) {
  if ((p.backT = (p.backT || 0) - dt) > 1e-9) { if (p.kind !== 'kid' && p.goal && p.goal.uproar && !(p.downT > 0)) watch(p, d); return; }
  calm(p);
}
function calm(p) {
  p.uproar = null; p.backT = 0; p.ew = null;
  if (p.goal && p.goal.uproar) p.goal = null;
  if (p.uproarSpot) { p.spot = p.uproarSpot; p.uproarSpot = null; p.goal = null; }
}
function calmAll(game) {
  giveBack(game, game.asPeanut);
  for (let i = 0; i < game.cast.length; i++) {
    const p = game.cast[i];
    if (p.robbed) {
      const s = lying(game, p.robbed.from || p.id, p.robbed.what);
      if (s) regain(game, p, p.robbed, s);
      over(p);
    }
    if (p.uproar) calm(p);
  }
  if (game.talk && SHOUT.includes(game.talk.role)) game.talk = null;
}


const dazed = p => p.downT > 0 || p.stunT > 0 || p.rubT > 0;
function ew(game, P, id) {
  const b = game.parkBins && game.parkBins[id], K = TUNE.asPeanut.uproar.wreck, park = game.street.park, cast = game.cast;
  if (!b) return;
  let near = null, nd = Infinity;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (p.leaving || p.gone || p.robbed || p.kind === 'kid' || p.kind === 'parent' || !stirs(p, park) || dazed(p) || runningOff(P, p)) continue;
    const r = Math.hypot(p.x - b.x, p.z - b.z);
    if (r > K.ewR) continue;
    p.ew = { id, t: K.ewFor };
    if (r < nd) { nd = r; near = p; }
  }
  if (!near || (game.talk && (!SHOUT.includes(game.talk.role) || game.talk.role === 'robbed'))) return;
  game.talk = { who: near.id, role: 'ew', text: EW, t: TUNE.talk.for, p: near };
  P.ev.push('uproar:ew');
}
function stepAway(game, P, p, R, park, dt) {
  const e = p.ew, b = game.parkBins && game.parkBins[e.id];
  if (!b || !b.tipped || !stirs(p, park) || runningOff(P, p) || (e.t -= dt) <= 1e-9) { p.ew = null; return false; }
  if (!p.uproar) p.uproar = 'edge';
  p.backT = R.back;
  if (!dazed(p)) away(p, b, pace(p, 1, R), R, park);
  return true;
}
function rightBins(game) {
  const B = game.parkBins, C = game.asPeanut && game.asPeanut.chaos;
  if (!B || !C) return;
  let over = !!C.flood;
  for (const id in B) if (B[id].tipped) { B[id].tipped = false; B[id].t = 0; over = true; }
  if (!over) return;
  C.flood = null;
  for (let i = 0; i < C.wrecks.length; i++) if (C.wrecks[i].what === 'parkbin') C.wrecks[i].done = false;
  const bits = game.fx && game.fx.bits, park = game.street.park;
  for (let i = 0; bits && i < bits.length; i++) if (bits[i].on && inRect(bits[i].x, bits[i].z, park)) bits[i].on = false;
}


function mudSays(game, U, id) {
  const p = byId(game, id), T = game.talk;
  if (!p || (T && (!SHOUT.includes(T.role) || T.role === 'robbed'))) return;
  game.talk = { who: p.id, role: 'mud', text: MUD[U.muds++ % MUD.length], t: TUNE.talk.for, p };
}
function clean(game) {
  const cast = game.cast;
  for (let i = 0; i < cast.length; i++) { if (cast[i].muddy) cast[i].muddy = false; if (cast[i].wet) cast[i].wet = false; }
}
function wetSays(game, id) {
  const p = byId(game, id), T = game.talk;
  if (!p || (T && (!SHOUT.includes(T.role) || T.role === 'robbed'))) return;
  game.talk = { who: p.id, role: 'wet', text: WET, t: TUNE.talk.for, p };
}


export function stirLunge(game, P, q) {
  const D = TUNE.dogs;
  if (!on(game) || !inPark(game) || !q || !q.onLead || !q.owner || q.fence || !(D.levels[q.level] >= D.levels.barker) || q.leaveT > 0 || P.drag) return false;
  const T = TUNE.asPeanut.stir, all = P.stir || (P.stir = {}), s = all[q.id] || (all[q.id] = { n: 0, at: -Infinity }), now = P.stirT || 0;
  if (now - s.at > T.forget) s.n = 0;
  s.n++; s.at = now;
  P.stirOn = { w: q.owner, at: now };
  if (s.n < T.lunges) {
    q.stirUp = TUNE.asPeanut.lungeFor + T.up[Math.min(s.n, T.up.length) - 1];
    P.ev.push((s.n === 1 ? 'stir:up:' : 'stir:up2:') + q.id);
    const w = q.owner, Tk = game.talk;
    if (s.n >= 2 && (!Tk || (SHOUT.includes(Tk.role) && Tk.role !== 'robbed'))) game.talk = { who: w.id, role: 'easy', text: EASY, t: TUNE.talk.for, p: w };
  }
  if (s.n >= T.lunges) {
    s.n = 0;
    const w = q.owner, dx = game.dog.x - w.x, dz = game.dog.z - w.z, d = Math.hypot(dx, dz) || 1;
    P.drag = { q, w, t: 0, ux: dx / d, uz: dz / d };
    P.ev.push('stir:lunge:' + q.id);
  }
  return true;
}
function stepStir(game, P, dt) {
  P.stirT = (P.stirT || 0) + dt;
  const G = P.drag;
  if (!G) return;
  const T = TUNE.asPeanut.stir, w = G.w, q = G.q, step = Math.min(dt, Math.max(0, T.dragFor - G.t));
  G.t += dt;
  if (step > 0) {
    const m = T.drag * step / T.dragFor;
    slideOn(w, G.ux * m, G.uz * m, w.r || 0.3, game.solidRects);
    slideOn(q, G.ux * m, G.uz * m, q.r || 0.3, game.solidRects);
    w.pause = true;
    q.state = 'bark';
    q.heading = Math.atan2(game.dog.x - q.x, game.dog.z - q.z);
  }
  if (G.t < T.dragFor) return;
  P.drag = null;
  knockFlat(game, w, q);
  parkWreck(game, P, 'dog:' + q.id);
  q.leaveT = T.rest;
  const Tk = game.talk;
  if (!Tk || (SHOUT.includes(Tk.role) && Tk.role !== 'robbed')) game.talk = { who: w.id, role: 'dragged', text: DRAGGED, t: TUNE.talk.for, p: w };
}


const byId = (game, id) => { for (let i = 0; i < game.cast.length; i++) if (game.cast[i].id === id) return game.cast[i]; return null; };
function lying(game, id, what) {
  if (id === COURT) return looseBall(game);
  const D = game.fx && game.fx.drops;
  for (let i = 0; D && i < D.length; i++) if (D[i].on && D[i].from === id && D[i].what === what) return D[i];
  return null;
}
const shout = (game, p, text) => { game.talk = { who: p.id, role: 'robbed', text, t: TUNE.talk.for, p }; };
function regain(game, p, r, s) {
  if (r.from === COURT) { ballTo(game, p); return; }
  s.on = false; p.carry = r.what;
}
function over(p) {
  p.robbed = null;
  if (p.goal && p.goal.robbed) p.goal = null;
}

export function robbedSees(game, p) {
  const d = game.dog;
  return Math.hypot(d.x - p.x, d.z - p.z) <= TUNE.asPeanut.uproar.robbedSee + 1e-9 && los(p.x, p.z, d.x, d.z, game.sightRects || []);
}

export function giveBack(game, P) {
  const it = P && P.carry;
  if (!it || it.kind !== 'thing') return false;
  P.carry = null;
  if (it.from === PICNIC) { clothBack(game); return true; }
  if (it.from === COURT) {
    ballBack(game);
    for (let i = 0; i < game.cast.length; i++) if (game.cast[i].robbed && game.cast[i].robbed.from === COURT) over(game.cast[i]);
    return true;
  }
  const p = byId(game, it.from);
  if (p && !p.gone) { p.carry = it.what; if (p.robbed) over(p); }
  return true;
}

function leftWith(game, P) {
  const it = P.carry;
  if (!it || it.kind !== 'thing') return;
  const d = game.dog, park = game.street.park, e = TUNE.asPeanut.uproar.edge, x = clamp(d.x, park[0] + e, park[2] - e), z = clamp(d.z, park[1] + e, park[3] - e);
  if (it.from === COURT) ballDown(game, x, z);
  else if (it.from === PICNIC) clothBack(game);
  else layDrop(game, it.what, it.from, x, z, d.heading, it.counted);
  P.carry = null;
}

function robbery(game, P, R, d, here, hid, dt) {
  const cast = game.cast, park = game.street.park, it = P.carry && P.carry.kind === 'thing' ? P.carry : null;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i], r = p.robbed;
    if (!r) continue;
    if (p.leaving || p.gone) { over(p); continue; }
    if (!r.said) {
      r.said = true; calm(p);
      if (!r.with) shout(game, p, ROBBED[r.what]);
      else if (r.with[0] === p.id && (!game.talk || SHOUT.includes(game.talk.role))) shout(game, p, ROBBED[r.what]);
    }
    r.t += dt;
    if (r.glareT > 0) {
      if ((r.glareT -= dt) > 1e-9) stand(p, r, d); else over(p);
      continue;
    }
    const own = r.from || p.id, mine = !!it && it.from === own, s = mine ? null : lying(game, own, r.what);
    if (!mine && !s) { over(p); continue; }
    if (p.downT > 0 || p.stunT > 0 || p.rubT > 0) continue;
    const g = p.goal = r.g || (r.g = { x: p.x, z: p.z, speed: 0, stop: 0, face: null, robbed: true });
    if (s) {
      if (Math.hypot(s.x - p.x, s.z - p.z) <= R.pickReach + 1e-9) { regain(game, p, r, s); over(p); shout(game, p, GRUMBLE); continue; }
      if ((r.fetchT = (r.fetchT || 0) + dt) >= R.giveUp - 1e-9) { regain(game, p, r, s); over(p); continue; }
      g.x = s.x; g.z = s.z; g.speed = TUNE.people.walk; g.stop = 0; g.face = null;
      continue;
    }
    if (!here) { r.glareT = R.glare; stand(p, r, d); continue; }
    if (hid && !r.where) {
      r.where = true;
      if (!r.with || (r.with[0] === p.id && (!game.talk || SHOUT.includes(game.talk.role)))) shout(game, p, LOST);
    }
    if (!hid && robbedSees(game, p)) { r.lost = 0; r.at[0] = d.x; r.at[1] = d.z; }
    else if ((r.lost += dt) >= (hid ? R.searchFor : R.giveUp) - 1e-9) { r.glareT = R.glare; stand(p, r, d); continue; }
    g.x = clamp(r.at[0], park[0] + R.edge, park[2] - R.edge); g.z = clamp(r.at[1], park[1] + R.edge, park[3] - R.edge);
    g.speed = hid ? TUNE.people.walk : R.robbedSpeed; g.stop = r.lost === 0 ? R.robbedStop : 0; g.face = null;
  }
}
function stand(p, r, d) {
  const g = p.goal = r.g || (r.g = { x: p.x, z: p.z, speed: 0, stop: 0, face: null, robbed: true });
  g.x = p.x; g.z = p.z; g.speed = TUNE.people.walk; g.stop = 0; r.at[0] = d.x; r.at[1] = d.z; g.face = r.at;
}

function iceCream(game, U) {
  if (U.ice === false) U.ice = iceCreamBy(game);
  if (!U.ice || !game.day || clockHours(game.day) < TUNE.asPeanut.uproar.icecream.from - 1e-9) return;
  const p = byId(game, U.ice);
  if (!p || p.iced || p.robbed || p.downT > 0 || p.leaving || p.gone) return;
  p.carry = 'icecream'; p.iced = true;
}


export function hideSpot(game, x, z) {
  const lay = game.lay, park = game.street && game.street.park;
  if (!lay || !park || !inRect(x, z, park)) return null;
  const sh = lay.shrubs || [];
  for (let i = 0; i < sh.length; i++) if (Math.hypot(x - sh[i].x, z - sh[i].z) <= sh[i].r + 1e-9) return { kind: 'shrub', it: sh[i] };
  if (lay.shelter && inRect(x, z, lay.shelter.roof)) return { kind: 'shelter', it: lay.shelter };
  const R = TUNE.asPeanut.uproar, tr = lay.trees || [];
  for (let i = 0; i < tr.length; i++) {
    const t = tr[i];
    if (t.kind === 'gum' && inRect(t.x, t.z, park) && Math.hypot(x - t.x, z - t.z) <= R.trunkHide + 1e-9) return { kind: 'gum', it: t };
  }
  return null;
}
export function hidden(game) { return on(game) && game.uproar.hiding; }
const NEAR = [0, 0];
export function nearestHide(game, x, z) {
  const lay = game.lay, park = game.street && game.street.park;
  if (!lay || !park) return null;
  let bd = Infinity;
  const take = (hx, hz) => { const r = Math.hypot(hx - x, hz - z); if (r < bd) { bd = r; NEAR[0] = hx; NEAR[1] = hz; } };
  const sh = lay.shrubs || [], tr = lay.trees || [];
  for (let i = 0; i < sh.length; i++) if (inRect(sh[i].x, sh[i].z, park)) take(sh[i].x, sh[i].z);
  if (lay.shelter) { const r = lay.shelter.roof; take((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); }
  for (let i = 0; i < tr.length; i++) if (tr[i].kind === 'gum' && inRect(tr[i].x, tr[i].z, park)) take(tr[i].x, tr[i].z);
  return bd < Infinity ? NEAR : null;
}
export const shouting = t => !!t && !Array.isArray(t) && SHOUT.includes(t.role);

function behind(t, cx, cz, x, z) {
  const dx = x - cx, dz = z - cz, l2 = dx * dx + dz * dz;
  if (l2 < 1e-12) return false;
  const u = ((t.x - cx) * dx + (t.z - cz) * dz) / l2;
  return u > 0 && u < 1 && Math.hypot(cx + dx * u - t.x, cz + dz * u - t.z) <= t.trunk + 1e-9;
}
function unseen(game, P, s) {
  const d = game.dog, o = game.owner, gum = s.kind === 'gum' ? s.it : null;
  const out = c => gum && behind(gum, c.x, c.z, d.x, d.z);
  let n = 0;
  if (P.brain && P.brain.getaway && o) { n++; if (sees(game, d.x, d.z) && !out(o)) return false; }
  const it = P.carry && P.carry.kind === 'thing' ? P.carry : null, cast = game.cast;
  for (let i = 0; it && i < cast.length; i++) {
    const p = cast[i], r = p.robbed;
    if (!r || (r.from || p.id) !== it.from || r.glareT > 0 || p.leaving || p.gone) continue;
    n++;
    if (robbedSees(game, p) && !out(p)) return false;
  }
  return n > 0;
}
function record(P, U, h) {
  if (h.t > U.best.hide) U.best.hide = h.t;
  const day = P.park || (P.park = createParkTally());
  if (h.t > day.hide) { day.hide = h.t; day.hideAt = h.at; }
}
function hide(game, P, U, dt) {
  const R = TUNE.asPeanut.uproar, d = game.dog, pend = U.pend;
  for (let i = pend.length - 1; i >= 0; i--) if ((pend[i].left -= dt) <= 1e-9) { record(P, U, pend[i]); pend.splice(i, 1); }
  const s = d.onLead ? null : hideSpot(game, d.x, d.z), now = !!s && unseen(game, P, s);
  U.shrub = s && s.kind === 'shrub' ? s.it : null;
  if (now && !U.hiding) {
    U.hideT = 0; U.hideAt = s.kind;
    P.ev.push('uproar:lost');
  }
  if (now) U.hideT += dt;
  else if (U.hiding) pend.push({ t: U.hideT, at: U.hideAt, left: R.cleanFor });
  U.hiding = now; d.crouch = now;
  d.crouchAt = now && U.shrub ? U.shrub : null;
}


const SHOTS = ['stirred', 'rampage', 'phone', 'hide', 'run', 'card', 'bin', 'flock', 'mud', 'shake', 'frisbee', 'game', 'cloth', 'stir'];
const place = (b, x, z) => Object.assign(b, { x, z, vx: 0, vz: 0 });
const facing = (b, x, z) => { b.heading = Math.atan2(x - b.x, z - b.z); };
function holdAt(U, L) {
  const R = TUNE.asPeanut.uproar, at = R.at;
  U.pts = L < at.length - 1 ? (at[L] + at[L + 1]) / 2 : at[L] + R.gain.flat;
  U.level = levelOf(U.pts);
}
function spotHer(game, S) {
  const d = game.dog, o = game.owner;
  place(d, S.at[0], S.at[1]);
  if (d.onLead) place(o, S.at[0] + TUNE.game.beside, S.at[1]);
}
const W_ = () => TUNE.asPeanut.uproar.wreck;
const STAGE_B = {
  bin(game, P, S, d, ask) {
    const w = P.chaos.wrecks.find(q => q.what === 'parkbin' && q.bin === 'gate');
    if (ask) return !!w && !w.done;
    const s = (game.spots || []).find(q => q.id === w.sniff), ux = s ? w.x - s.x : 1, uz = s ? w.z - s.z : 0, l = Math.hypot(ux, uz) || 1;
    const r = TUNE.poo.binSize / 2 + S.binOff;
    place(d, w.x + ux / l * r, w.z + uz / l * r); facing(d, w.x, w.z);
    return true;
  },
  flock(game, P, S, d, ask) {
    const C = P.chaos, j = byId(game, 'jogger'), line = game.lay.path;
    if (ask) return !!j && !j.gone && !j.leaving && !(j.downT > 0) && onLadder(j) && !C.flood && !!line && line.length > S.flockAt + 1;
    const i = S.flockAt, [x0, z0] = line[i], [x1, z1] = line[i + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1;
    let s = (j.speed || TUNE.people.walk) * TUNE.asPeanut.birdFly, k = i, x = x0, z = z0;
    while (k > 0) {
      const [px, pz] = line[k - 1], r = Math.hypot(px - x, pz - z);
      if (r >= s) { x += (px - x) / r * s; z += (pz - z) / r * s; break; }
      s -= r; x = px; z = pz; k--;
    }
    place(j, x, z); j.leg = k; j.dir = 1; j.goal = null; j.pace = j.speed || 0; j.heading = Math.atan2(line[k][0] - x, line[k][1] - z);
    const nx = -(z1 - z0) / l, nz = (x1 - x0) / l, side = game.street.open || !inRect(x0 + nx * S.flockOff, z0 + nz * S.flockOff, game.street.park) ? -1 : 1;
    const b = C.birds;
    Object.assign(b, { x: x0 + nx * S.flockOff * side, z: z0 + nz * S.flockOff * side, flying: false, t: 0, at: null });
    place(d, b.x + nx * side * S.flockPast, b.z + nz * side * S.flockPast); facing(d, b.x, b.z);
    return true;
  },
  mud(game, P, S, d, ask) {
    const w = byId(game, 'walker1');
    if (ask) return !!w && !w.gone && !w.leaving && !w.muddy && !(w.downT > 0) && onLadder(w);
    place(d, S.at[0], S.at[1]);
    place(w, d.x + S.mudBy[0], d.z + S.mudBy[1]); facing(w, d.x, d.z); facing(d, w.x, w.z);
    P.chaos.muddy = TUNE.asPeanut.muddyFor;
    return true;
  },
  shake(game, P, S, d, ask) {
    const cp = P.chaos.couple, b = game.lay.seats && game.lay.seats[2];
    if (ask) return !!cp && !!b && cp.every(p => game.cast.includes(p) && p.seated);
    const f = b.face, mx = (b.rect[0] + b.rect[2]) / 2, mz = (b.rect[1] + b.rect[3]) / 2;
    const out = (Math.abs(f[0]) * (b.rect[2] - b.rect[0]) + Math.abs(f[1]) * (b.rect[3] - b.rect[1])) / 2 + S.front;
    place(d, mx + f[0] * out, mz + f[1] * out); facing(d, mx, mz);
    P.chaos.wetCoat = W_().wetFor;
    return true;
  },
  frisbee(game, P, S, d, ask) {
    const F = game.frisbee, m = P.chaos.mate, w = F && byId(game, F.from);
    if (ask) return !!w && !!m && !w.gone && !w.leaving && !w.iced && !w.robbed && game.cast.includes(m) && !m.leaving;
    const W = W_(), [x3, z3] = W.throwAt, xm = x3 - W.throwGap;
    place(w, x3, z3); place(m, xm, z3); facing(w, xm, z3); facing(m, x3, z3);
    w.carry = null; m.carry = null; w.goal = null; m.goal = null;
    Object.assign(F, { state: 'air', by: w.id, to: m.id, t: 0, x0: x3, z0: z3, x1: xm, z1: z3, x: x3, z: z3, y: W.throwY, fetchT: 0 });
    place(d, xm + S.disc, z3); facing(d, x3, z3);
    return true;
  },
  game(game, P, S, d, ask) {
    const kids = P.chaos.kids;
    if (ask) return !!kids && kids.every(k => game.cast.includes(k) && !k.leaving && !k.gone && !k.robbed && k.phase !== 'home');
    const W = W_(), [mx, mz] = W.kickAt;
    kids.forEach((k, i) => { place(k, mx + (i ? 1 : -1) * W.kickGap / 2, mz); k.goal = null; facing(k, mx, mz); });
    place(d, mx + S.kick[0], mz + S.kick[1]); facing(d, 2 * d.x - mx, 2 * d.z - mz);
    ballDown(game, d.x + Math.sin(d.heading) * S.ball, d.z + Math.cos(d.heading) * S.ball);
    return true;
  },
  cloth(game, P, S, d, ask) {
    const pic = game.picnic, it = P.chaos.cloth, t = game.lay.shelter && game.lay.shelter.table;
    if (ask) return !!it && !!t && !!pic && pic.in && pic.cloth === 'table' && it.state !== 'carried';
    const [k, out] = S.cloth;
    place(d, (k > 0 ? t[2] : t[0]) + k * out, (t[1] + t[3]) / 2); facing(d, d.x + k, d.z);
    return true;
  },
  stir(game, P, S, d, ask) {
    const q = (game.parkDogs || []).find(x => x.id === 'rover'), w = q && q.owner;
    if (ask) return !!w && q.onLead && game.cast.includes(w) && !w.leaving && !w.gone && !(w.downT > 0) && !(q.leaveT > 0);
    const [x, z] = S.at;
    place(w, x, z); w.goal = null; w.pause = true; w.carry = null;
    place(q, x + S.stirBy, z); place(d, x + 2 * S.stirBy + TUNE.asPeanut.dogReach / 2, z); facing(q, d.x, d.z); facing(d, q.x, q.z);
    const all = P.stir || (P.stir = {});
    all.rover = { n: TUNE.asPeanut.stir.lunges - 1, at: P.stirT || 0 };
    return true;
  }
};
function loose(game, P, hold) {
  const d = game.dog;
  d.onLead = false; game.leadAt = 'hand'; P.trailing = true;
  go(d, 'steer', game);
  startGetaway(P.brain);
  P.brain.stunT = hold ? Infinity : 0;
}

export function uproarHook(game, kind) {
  if (!on(game) || !SHOTS.includes(kind)) return false;
  const P = game.asPeanut, U = game.uproar, S = TUNE.asPeanut.uproar.shot, d = game.dog, o = game.owner;
  if (kind === 'card') { Object.assign(P.park, S.card); return true; }
  if (!inPark(game)) return false;
  if (STAGE_B[kind]) {
    if (P.carry || d.carry || !STAGE_B[kind](game, P, S, d, true)) return false;
    begin(U);
    STAGE_B[kind](game, P, S, d, false);
    loose(game, P, true);
    place(o, S.himAt[0], S.himAt[1]);
    return true;
  }
  begin(U);
  if (kind === 'stirred' || kind === 'rampage') {
    spotHer(game, S);
    loose(game, P, true);
    ['walker1', 'walker2', 'walker3', 'jogger'].forEach((id, i) => {
      const p = byId(game, id);
      if (p && !p.gone && !p.leaving) { place(p, d.x + S.ring[i][0], d.z + S.ring[i][1]); facing(p, d.x, d.z); }
    });
    holdAt(U, kind === 'stirred' ? 1 : 3);
    if (kind === 'rampage') {
      [['walker1', 'coffee'], ['walker3', 'icecream']].forEach(([id, what], i) => {
        const p = byId(game, id);
        if (p) { p.carry = null; if (what === 'icecream') p.iced = true; }
        layDrop(game, what, id, d.x + S.drops[i][0], d.z + S.drops[i][1], d.heading);
      });
    }
    return true;
  }
  if (kind === 'phone') {
    const w = byId(game, 'walker2');
    if (!w || w.gone || w.leaving || P.carry || d.carry) return false;
    spotHer(game, S);
    loose(game, P, true);
    place(o, d.x + S.him[0], d.z + S.him[1]);
    place(w, d.x + S.robbed[0], d.z + S.robbed[1]);
    const by = byId(game, 'walker1');
    if (by && !by.gone && !by.leaving) place(by, d.x + S.ring[0][0], d.z + S.ring[0][1]);
    facing(w, d.x, d.z); facing(d, 2 * d.x - w.x, 2 * d.z - w.z);
    w.carry = 'phone';
    const C = P.chaos;
    C.snatch.p = w; C.snatch.s = null; P.chaosAt = C.snatch;
    chaosAct(game, P, 'pGrab');
    return P.carry !== null && P.carry.from === 'walker2';
  }
  if (kind === 'hide') {
    const park = game.street.park, sh = (game.lay.shrubs || []).filter(q => inRect(q.x, q.z, park));
    let s = null;
    for (const q of sh) if (!s || Math.hypot(q.x - S.shrub[0], q.z - S.shrub[1]) < Math.hypot(s.x - S.shrub[0], s.z - S.shrub[1])) s = q;
    if (!s) return false;
    place(d, s.x, s.z);
    loose(game, P, true);
    place(o, s.x + S.himHide[0], s.z + S.himHide[1]);
    facing(o, 2 * o.x - s.x, 2 * o.z - s.z);
    holdAt(U, 2);
    return true;
  }
  spotHer(game, S);
  loose(game, P, false);
  place(o, d.x + S.himRun[0], d.z + S.himRun[1]);
  facing(o, d.x, d.z);
  holdAt(U, 3);
  return true;
}
