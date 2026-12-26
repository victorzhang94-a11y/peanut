import { TUNE } from './tune.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { los } from './geom.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { CRIMES, youFree } from './ownerday.js?v=dc17f8a';

export const HABITS = ['armsUp', 'checkPhone', 'headScratch'];
const T = () => TUNE.ownerDay.body;
const EPS = 1e-9;
const bodyOf = game => (game.ownerDay && game.ownerDay.body) || null;

export function createBody(game) {
  if (!game.ownerDayOn || !game.daily) return null;
  const at = Math.min(HABITS.length - 1, Math.floor(dateRand(game.date, 'habits')() * HABITS.length));
  const order = HABITS.map((_, i) => HABITS[(i + at) % HABITS.length]);
  if (game.parkChaosOn) order.push('fidget');
  return { stillT: 0, next: 0, order, mine: '' };
}

const live = game => !!game.day && !game.day.ended && !game.asPeanut;
const running = b => !!b.cue && !!b.cue.kind && b.cue.t < b.cue.dur - EPS;
const sight = game => game.sightRects || game.world.walls;

const hauled = game => !!game.parkChaosOn && !!game.dog.onLead && ((!!game.lead && game.lead.taut) || !!game.dog.strain);

function still(game) {
  const o = game.owner, J = game.jobs, c = o.cue;
  if (c && c.kind && !HABITS.includes(c.kind) && c.kind !== 'fidget') return false;
  return youFree(game) && !o.dozing && !game.match && !(J && J.list.some(j => j.state === 'doing')) && Math.hypot(o.vx || 0, o.vz || 0) < T().still;
}

export function stepBody(game, dt, from = game.events.length) {
  const B = bodyOf(game);
  if (!B || !live(game)) return;
  const o = game.owner, d = game.dog, X = T();
  const cooking = running(o) && (o.cue.kind === 'stir' || o.cue.kind === 'eat');
  if ((!running(o) || cooking) && !o.inBed && !o.dozing && !o.gaming) {
    const gap = Math.hypot(d.x - o.x, d.z - o.z);
    for (let i = from; i < game.events.length; i++) {
      const e = game.events[i];
      if (cooking && e !== 'cook:stole') continue;
      if (e === 'greet:door') { put(B, o, 'crouch'); break; }
      if (!CRIMES[e] || gap > X.see || !los(o.x, o.z, d.x, d.z, sight(game))) continue;
      if (gap <= X.catch) { put(B, o, 'stare'); o.cue.how = 'catch'; } else put(B, o, CRIMES[e]);
      break;
    }
  }
  const haul = hauled(game);
  if (haul && running(o) && o.cue.kind === B.mine && B.order.includes(B.mine)) o.cue.kind = '';
  if (haul || !still(game)) { B.stillT = 0; return; }
  B.stillT += dt;
  if (B.stillT >= X.idle - EPS && !running(o)) {
    put(B, o, B.order[B.next % B.order.length]);
    B.next++;
    B.stillT = X.idle - X.every;
  }
}

function put(B, o, kind) {
  cue(o, kind);
  B.mine = kind;
}

export function leaveBody(game) {
  const B = bodyOf(game), o = game.owner;
  if (!B) return;
  B.stillT = 0;
  if (B.mine && o.cue && o.cue.kind === B.mine) o.cue.kind = '';
  B.mine = '';
}
