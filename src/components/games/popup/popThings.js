// One thing that stands on a page: how it pops up, wobbles, grows, flies and goes away.
import { Group } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { recolour } from '../critters/recolour.js';
import { createActor } from '../story/storyActor.js';
import { TINTS } from '../story/storyPlan.js';
import { clamp, lerp, smooth } from '../dinos/stage.js';
import { buildPop, sizeUp, tallOf } from './popModels.js';
import { springy } from './popBook.js';

const RISE = 0.62,
  FOLD = 0.28;
// What every thing has in common.
const base = (key, kind, group) => ({
  key,
  kind,
  group,
  x: 0,
  y: 0,
  z: 0,
  delay: 0,
  up: 0, // how far it has popped up, in seconds
  folding: false,
  hidden: false,
  gone: false,
  wob: 0,
  grow: 1,
  goal: 1,
  flight: null,
  off: 0,
  climb: 0,
  high: 1,
  wide: 1,
});
// Scenery and everything he can give, pop, pump and dig.
export function createThing(stage, key, [id, x, z, high, more = {}], { low = false, seed = 0 } = {}) {
  const { k, solid, glow, reduced } = stage,
    body = buildPop(low ? stage.low : k, id, seed),
    { box, size } = sizeUp(body),
    // Flat, wide things are measured by how wide they are.
    scale = high / Math.max(size.y, size.z * 0.62, size.x * 0.42),
    inner = new Group(),
    group = new Group(),
    one = base(key, 'thing', group);
  body.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const shell = new Group();
  shell.add(body);
  // A thing may bring parts that swing: the shell carries them for `bake`.
  shell.userData.wheels = body.userData.wheels;
  body.userData.wheels = undefined;
  const baked = bake(shell, solid, glow);
  if (more.tint) recolour(baked, TINTS[more.tint], id);
  baked.scale.setScalar(scale);
  baked.rotation.y = -Math.PI / 2 + (more.turn ?? 0);
  inner.add(baked);
  group.add(inner);
  Object.assign(one, {
    id,
    x,
    z,
    y: more.y ?? 0,
    asked: high,
    high: size.y * scale,
    wide: Math.max(size.z, size.x * (more.turn ? 0.95 : 0.6)) * scale,
    more,
    hidden: Boolean(more.hidden),
  });
  one.home = [one.x, one.y, one.z];
  one.dispose = () => {
    unbake(baked);
    group.removeFromParent();
  };
  one.reset = () => {
    [one.x, one.y, one.z] = one.home;
    Object.assign(one, {
      up: 0,
      folding: false,
      hidden: Boolean(more.hidden),
      gone: false,
      wob: 0,
      grow: 1,
      goal: 1,
      flight: null,
      off: 0,
      climb: 0,
      spin: 0,
      sink: 0,
    });
  };
  one.tall = () => one.high * one.grow;
  one.move = (dt, clock) => {
    if (one.hidden) {
      group.visible = false;
      return;
    }
    if (one.folding) one.up = Math.min(one.up, RISE) - (dt * RISE) / FOLD;
    else one.up += dt;
    const t = one.folding ? Math.max(0, one.up / RISE) : (one.up - one.delay) / RISE,
      rise = one.folding ? smooth(clamp(t, 0, 1)) : springy(t);
    one.grow = lerp(one.grow, one.goal, Math.min(1, dt * 7));
    if (one.gone) one.off = Math.min(1, one.off + dt * 5);
    if (one.climb) {
      one.climb += dt * 5;
      one.y += one.climb * dt;
      if (more.sail) one.x += more.sail * dt * one.climb;
      if (one.y > 13) one.gone = true;
    }
    one.wob = Math.max(0, one.wob - dt * 1.5);
    const shake = Math.sin(one.wob * 22) * one.wob * 0.2 + (more.wobble && !reduced ? Math.sin(clock * 3.4) * 0.05 : 0),
      s = Math.max(0.0001, (1 - one.off) * one.grow),
      float = (more.floats || one.y > 0.4) && !reduced ? Math.sin(clock * 1.5 + one.x * 2) * 0.09 : 0;
    group.visible = rise > 0.01 && one.off < 1;
    group.position.set(one.x, one.y + float - (one.sink ?? 0), one.z);
    group.rotation.z = shake;
    group.scale.set(
      s * (0.55 + 0.45 * rise),
      s * Math.max(0.01, rise) * (1 + Math.sin(one.wob * 22) * one.wob * 0.1),
      s * (0.55 + 0.45 * rise),
    );
    if (one.spin) {
      one.turn = (one.turn ?? 0) + one.spin * dt;
      one.spin = Math.max(0, one.spin - dt * 5);
    }
    inner.rotation.y = one.turn ?? 0;
    fly(one, dt);
  };
  one.reset();
  group.visible = false;
  return one;
}
// From where it is to somewhere else, in a high curve.
function fly(one, dt) {
  const f = one.flight;
  if (!f) return;
  f.t = Math.min(1, f.t + dt / f.long);
  const e = smooth(f.t);
  one.x = lerp(f.from[0], f.to[0], e);
  one.z = lerp(f.from[2], f.to[2], e);
  one.y = lerp(f.from[1], f.to[1], e) + Math.sin(e * Math.PI) * f.arc;
  if (f.t >= 1) {
    one.flight = null;
    f.then?.();
  }
}
// Somebody in the story. The film studio's actor does the acting; this puts them on the page.
export function createStar(stage, key, [id, tint]) {
  const { k, solid, glow, reduced } = stage,
    actor = createActor(k, { id, tint, solid, glow, build: buildPop }),
    { size } = sizeUp(actor.body),
    fit = tallOf(id) / Math.max(size.y, size.z * 0.62, size.x * 0.5),
    high = size.y * fit,
    shell = new Group(),
    one = base(key, 'star', shell);
  shell.add(actor.group);
  shell.visible = false;
  Object.assign(one, { id, actor, high, wide: Math.max(size.z, size.x * 0.7) * fit });
  one.dispose = () => {
    actor.dispose();
    shell.removeFromParent();
  };
  // Puts them where the page wants them.
  one.reset = ([x, z, more = {}] = [0, 0]) => {
    const from = { left: [-10.5, 0, z], right: [10.5, 0, z], top: [x, 8, z] }[more.from];
    Object.assign(one, {
      x,
      z,
      y: more.y ?? 0,
      more,
      up: 0,
      folding: false,
      hidden: Boolean(more.hidden),
      gone: false,
      off: 0,
      climb: 0,
      flight: null,
      grow: 1,
      goal: 1,
      wob: 0,
    });
    one.big = more.size ?? 1;
    const at = from ?? [x, one.y, z];
    [actor.x, actor.y, actor.z] = at;
    Object.assign(actor, {
      act: null,
      feel: more.feel ?? null,
      look: more.look ?? 0,
      age: from ? 9 : 0,
      scale: 0,
      size: fit * one.big,
      tip: 0,
      lean: 0,
    });
    actor.go([x, one.y, z], more.from === 'top' ? 9 : 5);
    one.again = more.act;
    one.enters = from ? more.from : null;
  };
  one.tall = () => (one.high * actor.scale) / fit;
  one.go = (x, z, speed = 3.6) => {
    one.x = x;
    one.z = z;
    actor.go([x, one.y, z], speed);
  };
  one.size = (much) => {
    one.big = much;
    actor.size = fit * much;
  };
  one.move = (dt, clock) => {
    if (one.hidden) {
      shell.visible = false;
      return;
    }
    one.up += dt;
    if (one.up < one.delay) {
      shell.visible = false;
      return;
    }
    fly(one, dt);
    if (one.flight || one.climb) actor.goal = [one.x, one.y, one.z];
    if (one.flight) [actor.x, actor.y, actor.z] = actor.goal;
    actor.size = one.folding || one.gone ? 0 : fit * one.big;
    if (one.enters === 'top') actor.y = Math.max(one.y, actor.y - dt * 7);
    if (one.again && !actor.act && !actor.walking && !reduced) actor.do(one.again);
    actor.move(dt, clock, { calm: reduced, wide: 3.6, top: 5 });
    shell.visible = actor.scale > 0.01;
  };
  // Where they are really standing now: they may be on their way.
  one.spot = () => actor.group.position;
  return one;
}
