import { inOut, smooth } from './smooth.js?v=e8f617c';

const ease = inOut;

export function feelPose(model, b, c, u, K) {
  const A = model.arms, Fo = model.fores, hy = model.head.position.y, side = model.width / 2 + 0.03;
  switch (c.kind) {
    case 'read': {
      const e = ease(u, c.dur, 0.4, 0.4), turn = (u % 5) > 4.4 ? Math.sin(Math.PI * ((u % 5) - 4.4) / 0.6) : 0;
      K.reach(model, 0, 0.09 - 0.1 * turn, hy - 0.4 + 0.03 * turn, 0.27, e);
      K.reach(model, 1, -0.09, hy - 0.4, 0.27, e);
      model.head.rotation.x = 0.5 * e;
      break;
    }
    case 'pet': {
      const e = Math.sin(Math.PI * Math.min(1, u / c.dur));
      K.reach(model, 0, 0.34, hy - 0.95, 0.12, e);
      model.lean.rotation.z += -0.12 * e;
      model.head.rotation.x = 0.3 * e;
      break;
    }
    case 'greet': {
      const e = ease(u, c.dur, 0.35, 0.4), open = 0.5 + 0.5 * Math.sin(Math.min(1, u / 0.8) * Math.PI / 2);
      K.squat(model, e, 0.3);
      K.reach(model, 0, 0.18 + 0.12 * open, hy - 0.62, 0.42, e);
      K.reach(model, 1, -0.18 - 0.12 * open, hy - 0.62, 0.42, e);
      model.head.rotation.x = 0.25 * e;
      break;
    }
    case 'chat': {
      const e = ease(u, c.dur, 0.3, 0.3);
      K.reach(model, 0, 0.16 + 0.04 * Math.sin(u * 5), hy - 0.42 + 0.05 * Math.sin(u * 3.3), 0.3, e);
      Fo[0].rotation.z = 0.4 * Math.sin(u * 4) * e;
      model.head.rotation.x = 0.08 * Math.abs(Math.sin(u * 4.5)) * e;
      break;
    }
    case 'fidget': {
      const e = ease(u, c.dur, 0.3, 0.4), s = Math.sin(Math.PI * 2 * u / c.dur);
      model.lean.rotation.z += 0.07 * s * e;
      model.lean.position.y = -0.012 * Math.abs(s) * e;
      model.head.rotation.y = 0.45 * Math.sin(Math.PI * u / c.dur) * e;
      break;
    }
    case 'crackup': {
      const e = ease(u, c.dur, 0.2, 0.4), f = u / c.dur, bent = f < 0.55 ? 1 : Math.max(0, 1 - (f - 0.55) / 0.2), back = f < 0.55 ? 0 : Math.min(1, (f - 0.55) / 0.2);
      const shake = Math.sin(u * 18);
      model.lean.rotation.x += (0.38 * bent - 0.12 * back) * e;
      model.lean.position.y = 0.02 * Math.abs(shake) * e;
      K.reachTo(model, 0, [0.04, hy + K.CHEST[1] - 0.14, K.CHEST[2] + 0.02], e * bent);
      A[1].rotation.x = -0.25 * e; A[1].rotation.z = -0.25 * e;
      model.head.rotation.x = (0.25 * bent - 0.35 * back + 0.05 * shake) * e;
      break;
    }
    case 'sighDrop': {
      const f = Math.min(1, u / c.dur), inhale = f < 0.3 ? Math.sin(Math.PI * f / 0.3 / 2) : Math.max(0, 1 - (f - 0.3) / 0.15);
      const drop = f < 0.3 ? 0 : Math.sin(Math.PI * Math.min(1, (f - 0.3) / 0.7));
      model.lean.rotation.x += -0.08 * inhale + 0.14 * drop;
      model.lean.position.y = 0.02 * inhale - 0.06 * drop;
      model.head.rotation.x = -0.12 * inhale + 0.5 * drop;
      for (const [i, s] of [[0, 1], [1, -1]]) { A[i].rotation.x = 0.1 * drop - 0.15 * inhale; A[i].rotation.z = s * (0.18 * inhale + 0.04 * drop); }
      Fo[0].rotation.x = Fo[1].rotation.x = -0.05;
      break;
    }
    case 'headShake': {
      const e = ease(u, c.dur, 0.25, 0.35);
      model.head.rotation.y = 0.35 * Math.sin(u * 7) * e;
      model.head.rotation.x = 0.12 * e;
      for (const [i, s] of [[0, 1], [1, -1]]) K.reach(model, i, s * 0.3, hy - 0.62, 0.25, e);
      model.lean.rotation.x += -0.04 * e;
      break;
    }
    case 'tut': {
      const e = ease(u, c.dur, 0.25, 0.35);
      for (const [i, s] of [[0, 1], [1, -1]]) K.reach(model, i, s * side, -0.02, 0.03, e);
      model.head.rotation.y = 0.32 * Math.sin(u * 7) * e;
      model.head.rotation.x = 0.1 * e;
      model.lean.rotation.x += -0.06 * e;
      break;
    }
    case 'palmUp': {
      const e = ease(u, c.dur, 0.4, 0.5);
      K.reach(model, 0, 0.16, hy - 0.4, 0.45, e);
      Fo[0].rotation.z = 0.9 * e;
      model.head.rotation.x = -0.45 * e;
      break;
    }
    case 'yes': {
      const f = Math.min(1, u / c.dur), up = Math.sin(Math.PI * smooth(f / 0.4)),
        pull = f < 0.4 ? 0 : Math.sin(Math.PI * (f - 0.4) / 0.6);
      A[1].rotation.x = -2.3 * up - 0.9 * pull; A[1].rotation.z = -0.2 * up;
      Fo[1].rotation.x = -0.4 * up - 1.6 * pull;
      model.lean.position.y = 0.03 * pull;
      model.head.rotation.x = -0.15 * (up + pull);
      break;
    }
    case 'cheer': {
      const e = ease(u, c.dur, 0.2, 0.3), s = Math.sin(u * 16), gap = 0.03 + 0.07 * (0.5 + 0.5 * s);
      K.reach(model, 0, gap, hy - 0.24, 0.3, e); K.reach(model, 1, -gap, hy - 0.24, 0.3, e);
      model.head.rotation.x = -0.12 * e;
      break;
    }
  }
}
