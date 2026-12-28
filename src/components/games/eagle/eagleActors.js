import { Box3, Group, Vector3 } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { recolour } from '../critters/recolour.js';
import { clamp, lerp, odd } from '../dinos/stage.js';
import { TAU } from '../worldquest/questKit.js';
import { BALLOONS } from './eaglePlan.js';
import { buildAnimalFor, buildBalloon } from './eagleModels.js';

// Side by side everybody is about as big as the others, so that a mouse can be seen from far away.
const TALL = 2.15,
  LONG = 2.9;
const SIZE = {
  elephant: 1.08,
  giraffe: 1.3,
  brachio: 1.25,
  trex: 1.15,
  bear: 1.1,
  mouse: 0.8,
  hen: 0.85,
  duck: 0.85,
  frog: 0.8,
  treefrog: 0.85,
  chick: 0.8,
  hedgehog: 0.8,
  squirrel: 0.85,
  crab: 0.85,
  clownfish: 0.85,
  bluefish: 0.85,
  cub: 0.85,
};
export const SWIMS = new Set(['turtle', 'clownfish', 'bluefish', 'jelly', 'squid', 'petrel']);
export const FACING = -0.62; // Turned a little towards whoever is looking.

// One animal that can stand, hide, walk, jump for joy and pose.
export function createActor(stage, { id, balloon = null, paint = null, size = 1, away = false }, seed = 0) {
  const { k, solid, glow, reduced } = stage,
    body = new Group(),
    inner = new Group(),
    g = bake(buildAnimalFor(k, id), solid, glow),
    box = new Box3(),
    v = new Vector3();
  if (paint) recolour(g, paint, id);
  inner.add(g);
  body.add(inner);
  g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (m.isSkinnedMesh) m.frustumCulled = false;
  });
  box.setFromObject(g);
  box.getSize(v);
  const fit = Math.min(TALL / v.y, LONG / Math.max(v.x, v.z)) * (SIZE[id] ?? 1);
  inner.scale.setScalar(fit);
  inner.position.set((-(box.min.x + box.max.x) / 2) * fit, -box.min.y * fit, 0);
  const high = v.y * fit * size,
    long = v.x * fit * size;
  if (balloon) {
    const b = bake(buildBalloon(k, BALLOONS[balloon]), solid, glow);
    b.position.set(-long * 0.08, high * 0.86, 0);
    b.scale.setScalar(1.05 / size);
    if (size !== 1) b.position.divideScalar(size);
    body.add(b);
  }
  const parts = (g.userData.wheels ?? []).filter((part) => part.userData.swing),
    lift = SWIMS.has(id) ? 0.75 : 0;
  const one = {
    id,
    body,
    high,
    long,
    lift,
    at: new Vector3(),
    to: new Vector3(),
    front: away ? Math.PI - FACING : FACING,
    turn: away ? Math.PI - FACING : FACING,
    face: away ? Math.PI - FACING : FACING,
    speed: 7,
    joy: 0,
    shake: 0,
    wiggle: 0,
    shown: 1,
    show: 1,
    float: 1, // how high swimmers and flyers are
  };
  one.put = (x, y, z) => {
    one.at.set(x, y, z);
    one.to.copy(one.at);
    return one;
  };
  one.arrived = () => one.at.distanceTo(one.to) < 0.08;
  one.tick = (dt, clock) => {
    v.copy(one.to).sub(one.at);
    const far = v.length(),
      go = Math.min(far, Math.max(one.speed * 0.25, Math.min(one.speed, far * 5)) * dt);
    if (far > 0.001) one.at.addScaledVector(v, go / far);
    let d = one.face - one.turn;
    d -= Math.round(d / TAU) * TAU;
    one.turn += clamp(d, -dt * 6, dt * 6);
    one.joy = Math.max(0, one.joy - dt);
    one.shake = Math.max(0, one.shake - dt);
    one.wiggle = Math.max(0, one.wiggle - dt);
    one.shown = lerp(one.shown, one.show, Math.min(1, dt * 9));
    const calm = reduced ? 0 : 1,
      hop = one.joy > 0 ? Math.abs(Math.sin(clock * 7.5 + seed)) * 0.75 * calm : 0,
      wag = one.wiggle > 0 ? Math.sin(clock * 22) * 0.16 : one.shake > 0 ? Math.sin(clock * 30) * 0.12 : 0;
    body.position.set(
      one.at.x + (one.shake > 0 ? wag * 0.7 : 0),
      one.at.y + hop + (lift ? (lift + Math.sin(clock * 1.7 + seed) * 0.14 * calm) * one.float : 0),
      one.at.z,
    );
    body.rotation.set(0, one.turn + (one.shake > 0 ? wag : 0), one.wiggle > 0 ? wag : 0);
    const breath = Math.sin(clock * 2 + seed) * 0.012 * calm,
      s = Math.max(0.001, size * one.shown);
    body.visible = one.shown > 0.02;
    body.scale.set(s, s * (1 + breath), s);
    if (reduced) return;
    parts.forEach((part) => {
      const { swing, leg, arm, knee } = part.userData,
        [axis, by, rate, when] = swing;
      if (leg || knee) return;
      part.rotation[axis] =
        Math.sin(clock * rate * (one.joy > 0 ? 1.8 : 1) + when + odd(seed) * 5) * by - (arm && one.joy > 0 ? arm * 1.2 : 0);
    });
  };
  one.leave = () => {
    unbake(body);
    body.removeFromParent();
  };
  return one;
}
