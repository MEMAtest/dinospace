// How the limbs of a robot or a dinosaur move. Pure motion of one part, in its own block.
import * as THREE from 'three';
import { POP } from './blockPop.js';

const Y = new THREE.Vector3(0, 1, 0),
  X = new THREE.Vector3(1, 0, 0),
  Z = new THREE.Vector3(0, 0, 1);
const { sin, cos, min, max, PI } = Math;
export const STRIDE = PI / 4; // how far a leg comes for each turn of a wheel: one square of Code Cadets is two whole steps

// Round an axle along z, at (x, y). Forwards and up when `a` is above zero.
function swing({ position, turn }, x, y, a) {
  const dx = position.x - x,
    dy = position.y - y,
    c = cos(a),
    s = sin(a);
  position.x = x + dx * c - dy * s;
  position.y = y + dx * s + dy * c;
  turn.premultiply(tilt.setFromAxisAngle(Z, a));
}
const tilt = new THREE.Quaternion();
// Now and then: 0 nearly all the time, and up to 1 for `long` seconds out of every `every`.
const nowAndThen = (t, every, long) => {
  const s = t % every;
  return s < long ? sin((s / long) * PI) : 0;
};
// How far it has walked, as an angle; `stride` is how much it is walking just now.
const walked = (m, block) => (m?.roll ?? 0) * STRIDE + (((block?.x ?? 0) + (block?.z ?? 0)) % 2) * PI;

const LIMBS = {
  step(at, m, i, block, n) {
    const a = sin(walked(m, block) + n * PI);
    swing(at, 0, 0.9, a * 0.5 * (m?.stride ?? 1));
  },
  arm(at, m, i, block) {
    if (!m?.time) return;
    const stride = m.stride ?? 1,
      walk = sin(walked(m, block)) * 0.55 * stride;
    // Standing still, it waves.
    const hello = (1 - stride) * min(1, nowAndThen(m.time + i * 1.7, 6, 2.2) * 2);
    swing(at, 0, 0.74, walk * (1 - hello) + hello * (2.5 + sin(m.time * 9) * 0.3));
  },
  jaw(at, m, i) {
    if (!m?.time) return;
    const roar = m.pop !== undefined ? min(1, m.pop * 5) * min(1, max(0, (POP * 0.6 - m.pop) * 4)) : 0;
    swing(at, -0.12, 0.42, -max(roar * 0.62, nowAndThen(m.time + i * 1.3, 4.6, 0.9) * 0.34));
  },
  // `wag1`: a part that lies along the tail.
  wag({ position, turn }, m, i, block, n) {
    if (n) turn.setFromAxisAngle(Z, PI / 2);
    if (!m?.time) return;
    // The further from the body, the more.
    const a = sin(m.time * 3.4 + i) * 0.34,
      dx = position.x - 0.5;
    position.x = 0.5 + dx * cos(a);
    position.z -= dx * sin(a);
    turn.premultiply(tilt.setFromAxisAngle(Y, a));
  },
  flap({ position, turn }, m, i, block, n) {
    if (!m?.time) return;
    const up = sin(m.time * 9) * 0.55 + 0.1,
      a = n ? -up : up, // about x, so the two wings go the other way round
      y = position.y - 0.28,
      { z } = position;
    position.y = 0.28 + y * cos(a) - z * sin(a);
    position.z = y * sin(a) + z * cos(a);
    turn.setFromAxisAngle(X, a);
  },
  grip({ position }, m, i) {
    if (!m?.time) return;
    position.z += Math.sign(position.z) * (0.5 + 0.5 * sin(m.time * 1.8 + i)) * 0.13;
  },
};
const NAME = /^(step|flap|wag)([01])$/;
// Is this part a limb? Then it moves.
export function limbPart(how, at, m, i, block) {
  const [, name = how, n = 0] = NAME.exec(how) ?? [];
  const move = LIMBS[name];
  if (!move) return false;
  move(at, m, i, block, Number(n));
  return true;
}
