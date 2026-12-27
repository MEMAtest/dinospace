// One star of the film: how it walks on, acts and feels.
import { Group } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';
import { recolour } from '../critters/recolour.js';
import { TINTS } from './storyPlan.js';
import { buildStar, sizeOf } from './storyModels.js';

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (t) => t * t * (3 - 2 * t);
const FRONT = -Math.PI / 2,
  SCALE = { big: 1.5, tiny: 0.64 },
  // Long ones look better from the side.
  LONG = [
    'lion',
    'elephant',
    'dinosaur',
    'fish',
    'whale',
    'bus',
    'car',
    'van',
    'jet',
    'boat',
    'giraffe',
    'zebra',
    'camel',
    'turtle',
    'crab',
    'bed',
  ],
  TAKES = { jump: 1.8, dance: 4, spin: 1.5, run: 3.2, swim: 4, sing: 4, hide: 4, fly: 4.4, nod: 0.9, cheer: 2.2, eat: 2.4 };
export const takes = (kind) => TAKES[kind] ?? 2;

export function createActor(k, { id, tint, size, solid, glow, at = [0, 0, 0] }) {
  const body = bake(buildStar(k, id), solid, glow),
    turn = new Group(),
    group = new Group();
  turn.add(body);
  group.add(turn);
  group.position.set(...at);
  const one = {
    id,
    body,
    group,
    goal: [...at],
    speed: 3.4,
    act: null,
    feel: null,
    face: LONG.includes(id) ? -0.7 : FRONT,
    look: 0,
    here: 0,
    age: 0,
    scale: 0,
    size: 1,
    turned: FRONT,
    pace: 0,
    lean: 0,
  };
  const setSize = (next) => {
    one.size = (SCALE[next] ?? 1) * sizeOf(id);
  };
  setSize(size);
  const from = id === 'bear' ? 0.09 : undefined;
  if (tint) recolour(body, TINTS[tint], from);
  // Side: -1 looks to the left, 1 to the right, 0 at him.
  one.setSize = setSize;
  one.paint = (next) => next && recolour(body, TINTS[next], from);
  one.go = (to, speed = 3.4) => {
    one.goal = [...to];
    one.speed = speed;
  };
  one.do = (kind) => {
    one.act = { kind, t: 0, long: takes(kind) };
  };
  one.tall = () => 1.9 * one.scale;
  one.busy = () => Boolean(one.act) || one.walking;
  one.dispose = () => {
    unbake(body);
    group.removeFromParent();
  };

  one.move = (dt, clock, { calm, wide, top }) => {
    one.age += dt;
    const p = group.position,
      far = Math.hypot(one.goal[0] - one.x, one.goal[2] - one.z),
      step = one.speed * dt;
    one.walking = far > 0.04;
    if (one.walking) {
      const part = Math.min(1, step / far);
      one.x = lerp(one.x, one.goal[0], part);
      one.z = lerp(one.z, one.goal[2], part);
      one.pace += dt * 9;
    }
    one.y = lerp(one.y, one.goal[1], Math.min(1, dt * 2.6));
    const pop = one.age < 0.5 && !calm ? 1 + 0.35 * Math.sin((one.age / 0.5) * Math.PI) : 1;
    one.scale = lerp(one.scale, one.size, Math.min(1, dt * 9));
    let x = one.x,
      y = one.y,
      z = one.z,
      lean = 0,
      tip = 0,
      puff = 1,
      want = one.walking ? (one.goal[0] > one.x ? 0 : Math.PI) : one.look ? (one.look > 0 ? -0.55 : -Math.PI + 0.55) : one.face,
      lively = one.walking ? 2.6 : 0.8;
    if (one.walking && !calm) y += Math.abs(Math.sin(one.pace)) * 0.22;

    if (one.act) {
      one.act.t += dt;
      const { kind, t, long } = one.act,
        q = clamp(t / long, 0, 1),
        up = Math.sin(q * Math.PI);
      lively = 2.4;
      if (kind === 'jump' || kind === 'cheer') {
        const hop = Math.abs(Math.sin(q * Math.PI * (kind === 'cheer' ? 4 : 3)));
        y += hop * (kind === 'cheer' ? 0.7 : 1.3);
        puff = 1 + hop * 0.06;
      }
      if (kind === 'nod') y += Math.abs(Math.sin(q * Math.PI * 2)) * 0.35;
      if (kind === 'spin') want = one.turned = FRONT + ease(q) * TAU * 3;
      if (kind === 'dance') {
        lean = Math.sin(t * 7.5) * 0.22;
        y += Math.abs(Math.sin(t * 7.5)) * 0.34;
        want += Math.sin(t * 3.7) * 0.7;
      }
      if (kind === 'fly') {
        const a = ease(q) * TAU;
        x += Math.sin(a) * wide * 0.62;
        z -= (1 - Math.cos(a)) * 0.9;
        y += Math.min(1, up * 1.7) * Math.max(0.8, top - one.scale * 2.1);
        want = Math.cos(a) > 0 ? -0.35 : -Math.PI + 0.35;
        lean = Math.cos(a) * -0.16;
      }
      if (kind === 'run') {
        // Off one side, and back on from the other.
        const way = q * 2,
          off = wide + 3;
        x = way < 1 ? lerp(x, off, way * way) : lerp(-off, x, 1 - (2 - way) ** 2);
        y += Math.abs(Math.sin(t * 15)) * 0.2;
        want = -0.12;
        lean = -0.18;
      }
      if (kind === 'swim') {
        y += 0.55 * Math.min(1, up * 3) + Math.sin(t * 4) * 0.14;
        x += Math.sin(q * TAU) * wide * 0.36;
        want = Math.cos(q * TAU) > 0 ? -0.2 : -Math.PI + 0.2;
        tip = -1.05 * Math.min(1, up * 3);
      }
      if (kind === 'sing') {
        lean = Math.sin(t * 3) * 0.12;
        puff = 1 + Math.sin(t * 6) * 0.05;
      }
      if (kind === 'hide') {
        // Down behind the bush, a peep, down again, then up.
        const peep = q < 0.15 ? 1 - q / 0.15 : q > 0.88 ? (q - 0.88) / 0.12 : Math.max(0, Math.sin((q - 0.15) * 13)) * 0.42;
        y -= (1 - peep) * 1.7 * one.scale;
      }
      if (kind === 'eat') puff = 1 + Math.sin(t * 16) * 0.04;
      if (q >= 1) {
        one.act = null;
        one.turned = want;
      }
    } else if (one.feel && !one.walking && !calm) {
      if (one.feel === 'happy') y += Math.abs(Math.sin(clock * 5)) * 0.2;
      if (one.feel === 'scared') x += Math.sin(clock * 42) * 0.035;
      if (one.feel === 'cross') {
        y += Math.max(0, Math.sin(clock * 9)) * 0.12;
        lean = Math.sin(clock * 9) * 0.05;
      }
      if (one.feel === 'hungry') puff = 1 + Math.sin(clock * 4) * 0.03;
    }
    if (!one.act && !one.walking) {
      if (one.feel === 'sad') tip = -0.16;
      if (one.feel === 'sleepy') lean = 0.24 + (calm ? 0 : Math.sin(clock * 1.4) * 0.05);
      if (one.feel === 'asleep') {
        lean = 1.25;
        x += 0.95 * one.scale;
        y += 0.28 * one.scale;
      }
    }
    if (one.id === 'ghost' || one.id === 'bee') y += 0.5 + (calm ? 0 : Math.sin(clock * 2.4) * 0.18);
    const gap = Math.atan2(Math.sin(want - one.turned), Math.cos(want - one.turned));
    one.turned += gap * Math.min(1, dt * 9);
    one.lean = lerp(one.lean, lean, Math.min(1, dt * 12));
    one.tip = lerp(one.tip ?? 0, tip, Math.min(1, dt * 6));
    const breath = calm ? 0 : Math.sin(clock * 2.1 + one.x) * 0.012,
      s = Math.max(0.001, one.scale * pop);
    p.set(x, y, z);
    group.scale.set(s * (1 - breath), s * (1 + breath) * puff, s * (1 - breath));
    group.rotation.z = one.lean;
    turn.rotation.set(0, one.turned, 0);
    body.rotation.z = one.tip;
    body.userData.wheels?.forEach((part) => {
      if (part.userData.roll) {
        if (one.walking || one.act) part.rotation.z -= ((one.speed * dt) / part.userData.roll) * 1.1;
        return;
      }
      const swing = part.userData.swing;
      if (!swing || calm) return;
      const [axis, wideness, fast, when] = swing,
        up = one.act && ['dance', 'cheer', 'sing', 'fly', 'jump'].includes(one.act.kind);
      part.rotation[axis] =
        Math.sin(clock * fast * (part.userData.flap && one.act?.kind === 'fly' ? 2.2 : 1) + when) *
          wideness *
          (part.userData.flap ? 1 : lively) +
        (part.userData.arm && (up || one.age < 2) ? -part.userData.arm * 1.3 : 0);
    });
  };
  [one.x, one.y, one.z] = at;
  return one;
}
