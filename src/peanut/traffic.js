import { easeAngle } from '../ease.js?v=f075809';
import { ACCEL, STOP, go, next, move, tune, wrap } from './core.js?v=f075809';

const BUSY = new Set(['sniff', 'graze', 'eat', 'roll', 'squat', 'munch', 'lunge', 'jump', 'wait', 'breakfast', 'puzzle', 'hide',
  'proll', 'scoff', 'grab', 'bedJump']);
const REACT = new Set(['roam', 'follow', 'plant', 'loose', 'steer', 'brace']);
const HORN = new Set(['freeze', 'sit']);
const STILL = [0, 0];

export const busy = dog => BUSY.has(dog.state) || !!dog.sniffing;

export const states = {
  startle: {
    enter(dog, ctx) {
      const S = tune(ctx).cars.startle, car = dog.car, side = car && dog.z < car.z ? -1 : 1;
      dog.path = null; dog.target = null; dog.urge = null;
      dog.zoom = Math.min(100, dog.zoom + S.zoom);
      dog.away[0] = 0; dog.away[1] = side * S.speed;
    },
    step(dog, ctx, dt) {
      if (dog.stateT >= tune(ctx).cars.startle.seconds) return done(dog, ctx);
      move(dog, ctx, dt, dog.away, ACCEL);
    },
  },

  freeze: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt) {
      if (dog.stateT >= tune(ctx).cars.stare) return done(dog, ctx);
      move(dog, ctx, dt, STILL, STOP);
      const car = dog.car;
      if (car && car.on) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(car.x - dog.x, car.z - dog.z), 10, dt));
    },
  },
};

function done(dog, ctx) {
  dog.car = null;
  go(dog, next(dog), ctx);
}

export function carsAbout(dog, ctx) {
  const tr = ctx.traffic;
  if (!tr) return;
  const T = tune(ctx), C = T.cars, cars = tr.cars, rand = ctx.rand || Math.random;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    const free = REACT.has(dog.state) || HORN.has(dog.state) || busy(dog);
    if (c.on && c.startles && free && Math.hypot(c.x - dog.x, c.z - dog.z) < C.notice) {
      c.noticed = true;
      dog.car = c;
      go(dog, 'startle', ctx);
      continue;
    }
    if (!c.on || c.noticed || !(c.v > C.closeSpeed) || Math.hypot(c.x - dog.x, c.z - dog.z) >= C.notice) continue;
    c.noticed = true;
    if (busy(dog) || !REACT.has(dog.state)) continue;
    dog.car = c;
    go(dog, rand() < C.startle.odds ? 'startle' : 'freeze', ctx);
  }
}
