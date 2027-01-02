// How the parts of the pieces in the boxes move: gates lift, cannons fire, volcanoes erupt, lids open.
import * as THREE from 'three';
import { limbPart } from './blockLimbs.js';
import { POP } from './blockPop.js';

const X = new THREE.Vector3(1, 0, 0),
  Y = new THREE.Vector3(0, 1, 0),
  Z = new THREE.Vector3(0, 0, 1);
const { sin, cos, min, max, PI, abs } = Math;

const up = (t, out = 0.35) => min(1, t / 0.35) * min(1, max(0, (POP - t) / out));

// `m.pop` is how long ago it was pressed. Returns false when the part cannot be seen just now.
const MOVES = {
  // The rope of a pulley: from its wheel down to the hook, and the hook itself.
  rope({ position, scale }, m, i, block) {
    const long = 0.55 + (m?.rope ?? block?.rope ?? 0.1);
    scale.y = long;
    position.y -= long / 2;
    return true;
  },
  hook({ position }, m, i, block) {
    position.y -= m?.rope ?? block?.rope ?? 0.1;
    return true;
  },
  reel({ position, turn }, m) {
    const a = (m?.rope ?? 0) * 2.6,
      { x, y } = position,
      up = y - 0.55;
    position.x = x * cos(a) - up * sin(a);
    position.y = 0.55 + x * sin(a) + up * cos(a);
    turn.setFromAxisAngle(Z, a);
    return true;
  },
  // A bell swings from its top while it rings.
  ding({ position, turn }, m) {
    const t = m?.pop ?? POP,
      a = t < POP ? sin(t * 13) * 0.5 * (1 - t / POP) : 0,
      down = position.y - 0.88;
    position.x += sin(a) * -down;
    position.y = 0.88 + down * cos(a);
    turn.setFromAxisAngle(Z, a);
    return true;
  },
  // Round the middle of its own square.
  turn({ position, turn }, m) {
    if (!m?.round) return true;
    const { x, z } = position,
      c = cos(m.round),
      s = sin(m.round);
    position.x = x * c + z * s;
    position.z = z * c - x * s;
    turn.setFromAxisAngle(Y, m.round);
    return true;
  },
  mill({ turn }, m) {
    turn.setFromAxisAngle(Z, PI / 4 + (m?.round ?? 0));
    return true;
  },
  helm({ turn }, m) {
    turn.setFromAxisAngle(Z, m?.time ? sin(m.time * 0.9) * 1.2 : 0);
    return true;
  },
  rib({ turn }) {
    turn.setFromAxisAngle(Y, PI / 2);
    return true;
  },
  lift({ position }, m) {
    position.y += ((m?.door ?? 0) / 1.5) * 1.42;
    // Up behind the stones, it is out of sight.
    return position.y < 1.98;
  },
  fire({ position, scale }, m, i) {
    if (!m?.time) return true;
    scale.y *= 1 + 0.2 * sin(m.time * 15 + i);
    position.x += sin(m.time * 9 + i) * 0.015;
    return true;
  },
  // The ball flies out along the barrel and drops away.
  shot({ position }, m) {
    const t = m?.pop ?? POP;
    if (t > 1.1) return false;
    position.x += t * 6.5;
    position.y += t * 2.6 - t * t * 3.1;
    return true;
  },
  smoke({ position, scale }, m) {
    const t = m?.pop ?? POP;
    if (t > 0.9) return false;
    position.x += t * 0.9;
    position.y += t * 0.5;
    position.z *= 1 + t * 2;
    scale.multiplyScalar(0.4 + t * 1.6 * (1 - t / 1.4));
    return true;
  },
  lava({ position, scale }, m) {
    const t = m?.pop ?? POP;
    if (t > POP - 0.1) return false;
    const way = Math.atan2(position.z, position.x),
      u = (t * 0.9 + abs(way) * 0.6) % 1;
    position.x += cos(way) * u * 1.1;
    position.z += sin(way) * u * 1.1;
    position.y += u * 3.6 - u * u * 4.4;
    scale.multiplyScalar(1.15 - u * 0.6);
    return true;
  },
  lid({ position, turn }, m) {
    const open = m?.pop === undefined ? 0 : up(m.pop) * 1.25;
    if (!open) return true;
    // Hinged along the back edge.
    const y = position.y - 0.5,
      z = position.z + 0.29;
    position.y = 0.5 + y * cos(open) + z * sin(open);
    position.z = -0.29 + z * cos(open) - y * sin(open);
    turn.setFromAxisAngle(X, -open);
    return true;
  },
  // The top of the egg jumps up, and somebody looks out.
  crack({ position, turn }, m) {
    if (m?.pop === undefined) return true;
    const t = m.pop;
    if (t < 0.5) turn.setFromAxisAngle(Z, sin(t * 50) * 0.12);
    else position.y += min(1, (t - 0.5) / 0.25) * 0.34 * min(1, max(0, (POP - t) / 0.3));
    return true;
  },
};

// On the rim of a wheel, `far` from its middle.
function rim({ position, turn }, angle, far) {
  position.x += cos(angle) * far;
  position.y += sin(angle) * far;
  turn.setFromAxisAngle(Z, angle - PI / 2);
}
// Round the rollers of a digger: along the top, round the end, and back underneath.
const [HALF, ROUND] = [0.24, 0.32];
const BELT = 4 * HALF + 2 * PI * ROUND;
function belt({ position, turn }, along) {
  const s = ((along % BELT) + BELT) % BELT,
    end = PI * ROUND;
  if (s < 2 * HALF) {
    position.x += HALF - s;
    position.y += ROUND;
  } else if (s < 2 * HALF + end) {
    const a = PI / 2 + (s - 2 * HALF) / ROUND;
    position.x += cos(a) * ROUND - HALF;
    position.y += sin(a) * ROUND;
    turn.setFromAxisAngle(Z, a - PI / 2);
  } else if (s < 4 * HALF + end) {
    position.x += s - 2 * HALF - end - HALF;
    position.y -= ROUND;
  } else {
    const a = -PI / 2 + (s - 4 * HALF - end) / ROUND;
    position.x += cos(a) * ROUND + HALF;
    position.y += sin(a) * ROUND;
    turn.setFromAxisAngle(Z, a - PI / 2);
  }
}

const SHAFT = 0.49; // how high it is
export function kitPart(how, part, m, i, at, block) {
  if (limbPart(how, at, m, i, block)) return true;
  const nth = (word) => Number(how.slice(word.length));
  if (how.startsWith('ray')) at.turn.setFromAxisAngle(Z, (-nth('ray') * PI) / 180);
  else if (how.startsWith('lug')) rim(at, (nth('lug') * PI) / 180 + (m?.roll ?? 0), 0.55);
  else if (how === 'shaft') at.turn.setFromAxisAngle(Z, PI / 2);
  else if (how.startsWith('axis') || how.startsWith('hole')) {
    // Round the shaft, which runs along x.
    const a = (nth('axis') * PI) / 180 + (m?.cog ?? 0),
      far = at.position.y - SHAFT;
    at.position.y = SHAFT + cos(a) * far;
    at.position.z = sin(a) * far;
    if (how.startsWith('hole')) at.turn.setFromAxisAngle(Z, PI / 2);
    else at.turn.setFromAxisAngle(X, a);
  } else if (how.startsWith('bolt')) rim(at, (nth('bolt') * PI) / 180 + (m?.roll ?? 0), 0.2);
  else if (how.startsWith('belt')) belt(at, (nth('belt') * BELT) / 12 + (m?.roll ?? 0) * ROUND);
  else if (how.startsWith('slat')) {
    // Along the top of a conveyor, and round again.
    const s = (nth('slat') / 4 + (m?.run ?? 0)) % 1;
    at.position.x += s - 0.5;
    at.scale.z *= min(1, s * 12, (1 - s) * 12);
  }
  return MOVES[how]?.(at, m, i, block) ?? true;
}
