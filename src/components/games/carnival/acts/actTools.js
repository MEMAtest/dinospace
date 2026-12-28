import { CircleGeometry, Group, Mesh, MeshBasicMaterial, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { buildCritter } from '../../critters/critters.js';
import { clamp, lerp, smooth } from '../../dinos/stage.js';
import { bake } from '../../../little/games/train/trainModels.js';
import { plate } from '../carnivalModels.js';

export const FRONT = -Math.PI / 2; // facing the child
export const V = (x, y, z) => new Vector3(x, y, z);
// Places side by side, with the middle one in the middle.
export const row = (n, gap) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap);
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86];

// What the street lends to an act. All places are measured from the middle of its stage.
export function actTools(stage, { on, size }) {
  const { k, solid, glow, camera, project, burst, reduced } = stage,
    maps = new Map(),
    ray = new Raycaster(),
    plane = new Plane(),
    v = new Vector3();
  const friend = (id) => {
    const g = bake(buildCritter(k, id), solid, glow);
    g.rotation.y = FRONT;
    return g;
  };
  // Arms, ears and tails which move by themselves.
  const swing = (g, clock, speed = 1, joy = false) =>
    g.userData.wheels?.forEach((part) => {
      const { swing: s, arm } = part.userData;
      if (!s || reduced) return;
      if (joy && arm) part.rotation.x = -arm * (2.2 + Math.sin(clock * 8 + arm) * 0.35);
      else part.rotation[s[0]] = Math.sin(clock * s[2] * speed + s[3]) * s[1];
    });
  const picture = (name, colour) => {
    const id = `${name}${colour}`;
    if (!maps.has(id)) {
      const map = stage.own(plate(name, colour));
      maps.set(id, stage.own(new MeshBasicMaterial({ map, transparent: true })));
    }
    return maps.get(id);
  };
  // The parts stay apart, so that one of them can change its colour.
  const loose = (build) => {
    const g = new Group();
    build(k, g);
    return g;
  };
  const model = (build) => {
    const g = new Group();
    build(k, g);
    return bake(g, solid, glow);
  };
  return {
    friend,
    swing,
    model,
    // For one act: its own corner of the street.
    forAct(parent, x, active) {
      const box = new Group();
      box.position.x = x;
      parent.add(box);
      const moves = new Set(),
        jobs = new Set(),
        away = (p) =>
          v
            .copy(p)
            .setX(p.x + x)
            .clone();
      const stand = (g, dx = 0, y = 0, z = 0, turn = null, big = 1) => {
        g.position.set(dx, y, z);
        if (turn !== null) g.rotation.y = turn;
        g.scale.setScalar(big);
        box.add(g);
        return g;
      };
      return {
        box,
        // An upright screen is narrow: what he touches is made bigger there.
        get tall() {
          this.turns = true; // built again when the screen is turned
          return size.width < size.height;
        },
        turns: false,
        closing: false, // solved, and about to join the parade
        reduced,
        active,
        swing,
        model, // a model which belongs to something bigger
        put: (build, ...rest) => stand(model(build), ...rest),
        loose: (build, ...rest) => stand(loose(build), ...rest),
        colour: (mesh, colour, lit = false) => (mesh.material = k.paint(colour, lit)),
        friend: (id, dx, y, z, big = 1) => stand(friend(id), dx, y, z, null, big),
        sign(name, colour, dx, y, z, big = 0.5) {
          const m = new Mesh(
            k.shape('sign', () => new CircleGeometry(1, 34)),
            picture(name, colour),
          );
          m.userData.show = (next, tint) => (m.material = picture(next, tint));
          return stand(m, dx, y, z, null, big);
        },
        project: (p) => project(away(p)),
        burst: (p, n, opts) => burst(away(p), n, opts),
        // Which of these did the finger touch? The nearest one, if it is near.
        pick(px, py, list, reach = 0.11) {
          const near = list
            .map((one) => {
              const p = project(away(one.at));
              return { one, far: Math.hypot(p.x - px, p.y - py) };
            })
            .sort((a, b) => a.far - b.far)[0];
          return near && near.far < Math.max(52, Math.min(size.width, size.height) * reach) ? near.one : null;
        },
        // Where the finger is, on a wall (z) or on the ground (y).
        reach(px, py, { z, y }) {
          ray.setFromCamera(new Vector2((px / size.width) * 2 - 1, 1 - (py / size.height) * 2), camera);
          stage.local?.(ray.ray); // the stage may stand turned in its world
          if (z === undefined) plane.set(new Vector3(0, 1, 0), -y);
          else plane.set(new Vector3(0, 0, 1), -z);
          const p = ray.ray.intersectPlane(plane, new Vector3());
          return p ? p.setX(p.x - x) : null;
        },
        // Moves something to a place, with a hop on the way.
        go(g, to, seconds, { arc = 0, big = null, then } = {}) {
          for (const one of moves) if (one.g === g) moves.delete(one);
          moves.add({
            g,
            a: g.position.clone(),
            b: new Vector3(...to),
            s0: g.scale.x,
            s1: big ?? g.scale.x,
            t: 0,
            seconds,
            arc,
            then,
          });
        },
        // Nothing is on its way, and nothing is about to happen.
        quiet: () => !moves.size && !jobs.size,
        moving: (g) => [...moves].some((one) => one.g === g),
        later(seconds, run) {
          const job = { left: seconds, run };
          jobs.add(job);
          return () => jobs.delete(job);
        },
        // Stops everything that was still going to happen.
        calm: () => jobs.clear(),
        tick(dt) {
          for (const one of [...moves]) {
            one.t += dt;
            const s = smooth(clamp(one.t / (reduced ? 0.05 : one.seconds), 0, 1));
            one.g.position.lerpVectors(one.a, one.b, s);
            one.g.position.y += Math.sin(s * Math.PI) * one.arc;
            one.g.scale.setScalar(lerp(one.s0, one.s1, s));
            if (s >= 1) {
              moves.delete(one);
              one.then?.();
            }
          }
          for (const job of [...jobs]) {
            job.left -= dt;
            if (job.left > 0 || !jobs.has(job)) continue;
            jobs.delete(job);
            job.run();
          }
        },
        play: (who, note, wait = 0) => on('play', { who, note, wait }),
        // One step of a small ladder of notes: the same thing always sounds the same.
        chime: (n, wait = 0, who = 'xylophone') => on('play', { who, note: SCALE[n % SCALE.length], wait }),
        hop(g, high = 0.7, seconds = 0.34) {
          if (![...moves].some((one) => one.g === g)) this.go(g, g.position.toArray(), seconds, { arc: high });
        },
        // Everything once more from left to right: now he can hear his pattern too.
        sing(list, then, pace = 0.27) {
          this.closing = true;
          list.forEach(({ n, run }, i) =>
            this.later(0.45 + i * pace, () => {
              this.chime(n);
              run?.();
            }),
          );
          this.later(0.75 + list.length * pace, then);
        },
        sfx: (name) => on('sfx', name),
        say: (...lines) => on('say', lines),
        // The name of what he picked up. It is no new question, so his slips still count.
        tell: (...lines) => on('tell', lines),
        missed: (line) => on('missed', line),
        finish(line, keep) {
          this.closing = true;
          on('finished', { line, keep });
        },
      };
    },
  };
}

// Friends or bulbs which are carried to a place, with a finger or with one tap.
// `things`: [{ id, g, home: [x, y, z] }]. `spots()`: [{ id, at }]. `give(thing, spot)` says whether it stays.
// `fits` says where a friend belongs, when there are more places than one.
export function makeCarry(ctx, { things, spots, give, fits, lift = 0.7, level = 0.2, touch }) {
  let held = null,
    from = null,
    start = null,
    moved = false;
  const middle = (one) => one.g.position.clone().setY(one.g.position.y + lift);
  const home = (one) => ctx.go(one.g, one.home, 0.35, { arc: 0.6 });
  const drop = (one, spot) => {
    if (!spot || !give(one, spot)) home(one);
  };
  return {
    down(px, py) {
      const free = things().filter((one) => !ctx.moving(one.g));
      const one = ctx.pick(
        px,
        py,
        free.map((thing) => ({ thing, at: middle(thing) })),
      )?.thing;
      if (!one) return false;
      held = one;
      from = start = [px, py];
      moved = false;
      touch?.(one);
      return true;
    },
    move(px, py) {
      if (!held) return;
      if (Math.hypot(px - from[0], py - from[1]) > 14) moved = true;
      if (!moved) return;
      const p = ctx.reach(px, py, { y: level + lift });
      if (p) held.g.position.set(clamp(p.x, -7, 7), level + 0.25, clamp(p.z, -4, 6));
      from = moved ? [px, py] : from;
    },
    up() {
      const one = held;
      held = null;
      if (!one) return;
      // A drag needs to end near a place. A tap, a wobbly one too, sends it to where it fits, or to the first free place.
      const tapped = !moved || Math.hypot(from[0] - start[0], from[1] - start[1]) < 50;
      drop(
        one,
        (moved && ctx.pick(...from, spots(), 0.17)) ||
          (tapped ? (spots().find((spot) => fits?.(one, spot)) ?? spots()[0]) : null),
      );
    },
    holding: () => held,
    target(one, spot) {
      return { id: one.id, ...ctx.project(middle(one)), to: spot && ctx.project(spot.at) };
    },
  };
}
