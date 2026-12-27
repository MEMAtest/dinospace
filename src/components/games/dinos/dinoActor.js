import { Group } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';
import { buildDino } from './dinos.js';
import { clamp, odd, smooth } from './stage.js';

// How big each one is beside the others. Real sizes would hide the small ones.
export const DINO_SIZE = Object.freeze({
  trex: 1.5,
  babyrex: 0.72,
  spino: 1.5,
  raptor: 0.95,
  pachy: 1.05,
  para: 1.25,
  trike: 1.3,
  stego: 1.3,
  ankylo: 1.35,
  brachio: 1.65,
  ptero: 1.2,
});
// How fast each one walks, and how long its steps are.
const PACE = { trex: 1.6, brachio: 1.2, raptor: 2.2, babyrex: 2 };

// One dinosaur that can stand, walk to a place, jump for joy, roar and eat.
export function createDino(stage, id, { size = 1, seed = 0 } = {}) {
  const { k, solid, glow, reduced } = stage,
    body = new Group(),
    g = bake(buildDino(k, id), solid, glow),
    big = (DINO_SIZE[id] ?? 1) * size,
    flies = id === 'ptero',
    one = {
      id,
      body,
      big,
      x: 0,
      y: 0,
      z: 0,
      turn: 0,
      to: null,
      speed: 0,
      joy: 0,
      roar: 0,
      eat: 0,
      shown: 1,
      face: null,
      wait: 1 + odd(seed) * 4,
    };
  body.add(g);
  g.traverse((m) => {
    if (m.isSkinnedMesh) m.frustumCulled = false;
  });
  const parts = g.userData.wheels ?? [];
  const lift = flies ? 1.5 : 0;
  one.tick = (dt, clock) => {
    let fast = 0;
    if (one.to) {
      const dx = one.to[0] - one.x,
        dz = one.to[1] - one.z,
        far = Math.hypot(dx, dz);
      let d = Math.atan2(-dz, dx) - one.turn;
      d -= Math.round(d / TAU) * TAU;
      one.turn += clamp(d, -dt * 3.4, dt * 3.4);
      if (far < 0.12) {
        one.to = null;
        one.speed = 0;
        one.wait = 2.5 + Math.random() * 5;
        one.onArrive?.();
      } else if (Math.abs(d) < 0.8) {
        fast = one.speed || PACE[id] || 1.4;
        const step = Math.min(far, fast * dt);
        one.x += (dx / far) * step;
        one.z += (dz / far) * step;
      }
    } else if (one.face !== null) {
      let d = one.face - one.turn;
      d -= Math.round(d / TAU) * TAU;
      one.turn += clamp(d, -dt * 3.4, dt * 3.4);
    }
    one.wait -= dt;
    one.joy = Math.max(0, one.joy - dt);
    one.roar = Math.max(0, one.roar - dt);
    one.eat = Math.max(0, one.eat - dt);
    one.shown = Math.min(1, one.shown + dt * 2);
    one.fast = fast;
    const calm = reduced ? 0 : 1,
      hop = one.joy > 0 ? Math.abs(Math.sin(clock * 7 + seed)) * 0.45 * calm : 0,
      s = big * smooth(clamp(one.shown, 0, 1));
    body.position.set(
      one.x,
      one.y + hop * big * 0.8 + (lift + Math.sin(clock * 2.1 + seed) * 0.16 * calm * (flies ? 1 : 0)) * big,
      one.z,
    );
    body.rotation.set(0, one.turn, 0);
    body.scale.setScalar(Math.max(0.001, s));
    if (reduced) return;
    parts.forEach((part) => {
      const { swing, leg, arm, knee } = part.userData;
      if (!swing) return;
      const [axis, by, rate, when] = swing;
      if (leg) part.rotation[axis] = Math.sin(clock * (3.4 + fast * 1.7) + when) * by * Math.min(1, fast / 1.2);
      else if (knee)
        part.rotation[axis] = -Math.max(0, Math.cos(clock * (3.4 + fast * 1.7) + when)) * by * Math.min(1, fast / 1.4);
      else if (flies && arm) part.rotation[axis] = Math.sin(clock * rate * (one.joy > 0 ? 1.7 : 1) + when) * by;
      else if (axis === 'z' && !arm) {
        // The head: up for a roar, down for a bite.
        const nod =
          one.roar > 0
            ? 0.34 * Math.sin(Math.min(1, one.roar * 1.6) * Math.PI * 0.5) + Math.sin(clock * 31) * 0.03
            : one.eat > 0
              ? -0.5 + Math.sin(clock * 9) * 0.12
              : 0;
        part.rotation[axis] += (Math.sin(clock * rate + when + seed) * by + nod - part.rotation[axis]) * Math.min(1, dt * 7);
      } else part.rotation[axis] = Math.sin(clock * rate * (one.joy > 0 ? 2.4 : 1) + when + seed) * by * (one.joy > 0 ? 1.7 : 1);
    });
  };
  one.leave = () => {
    body.traverse((node) => {
      if (node.userData.baked) node.geometry.dispose();
      node.skeleton?.dispose();
    });
    body.removeFromParent();
  };
  return one;
}
