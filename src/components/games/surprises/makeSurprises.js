import { Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { dice } from '../../../data/dice.js';
import { buildAny } from '../critters/things.js';
import { FRIENDS } from './surpriseParts.js';
import { THICK } from './surpriseList.js';
import { rollers } from './rollers.js';
import { poppers } from './poppers.js';

const ACTS = { ...rollers, ...poppers },
  SEEN = 52; // further away nothing moves, and nothing is drawn

// A small animal that hops along behind him. A world may bring friends of its own.
function hopper({ k, solid, glow, scene, reduced }, seed, big, floor) {
  const body = new Group(),
    one = { body, x: 0, z: 0, turn: 0, t: seed % 7 };
  body.add(bake(buildAny(k, FRIENDS[seed % FRIENDS.length]), solid, glow));
  body.scale.setScalar(big);
  scene.add(body);
  one.follow = (dt, clock, x, z) => {
    const dx = x - one.x,
      dz = z - one.z,
      far = Math.hypot(dx, dz),
      fast = far > 0.5 ? Math.min(13, far * 2.4) : 0;
    if (fast) {
      one.x += (dx / far) * Math.min(far, fast * dt);
      one.z += (dz / far) * Math.min(far, fast * dt);
      let d = Math.atan2(-dz, dx) - one.turn;
      d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
      one.turn += d * Math.min(1, dt * 7);
    }
    const hop = reduced ? 0 : Math.abs(Math.sin(clock * 8 + one.t)) * Math.min(1, fast / 3) * 0.7;
    body.position.set(one.x, floor(one.x, one.z) + hop, one.z);
    body.rotation.y = one.turn;
  };
  one.leave = () => {
    body.traverse((node) => node.userData.baked && node.geometry.dispose());
    body.removeFromParent();
  };
  return one;
}

// `on(sound)` plays a sound. `pal(seed)` makes one that follows him.
export function makeSurprises(
  stage,
  { on = () => {}, big = 1, floor = () => 0, pal = (seed) => hopper(stage, seed, big, floor) } = {},
) {
  const { k, solid, glow, scene, burst, own } = stage,
    p = new Vector3(),
    kept = new Map(); // made once, for every ride
  let all = [],
    waiting = [],
    pals = [];
  // What a toy needs to be made and to do its trick, in its own place.
  const ctxOf = ({ seed, road = false }, root) => {
    const ctx = {
      ...stage,
      ...dice(seed),
      on,
      root,
      once(id, make) {
        if (!kept.has(id)) kept.set(id, own(make()));
        return kept.get(id);
      },
      road, // it lies on a road, across it
      bit(build, [bx, by, bz] = [0, 0, 0], parent = root) {
        const g = new Group();
        build(g);
        bake(g, solid, glow);
        g.position.set(bx, by, bz);
        parent.add(g);
        return g;
      },
      any: (id, at, parent) => ctx.bit((g) => g.add(buildAny(k, id)), at, parent),
      spark: (at, n, more) => burst(root.localToWorld(p.set(at[0], at[1], at[2])), n, more),
      follow(at) {
        const one = pal(seed);
        root.localToWorld(p.set(at[0], at[1], at[2]));
        [one.x, one.z] = [p.x, p.z];
        pals.push(one);
      },
    };
    return ctx;
  };
  const clear = () => {
    for (const { root } of all) {
      root.traverse((node) => node.userData.baked && node.geometry.dispose());
      root.removeFromParent();
    }
    pals.forEach((one) => one.leave());
    all = [];
    waiting = [];
    pals = [];
  };
  function build(spot) {
    const root = new Group();
    root.position.set(spot.x, spot.y ?? 0, spot.z);
    root.rotation.y = spot.turn ?? 0; // most lie as they are; on a road they follow it
    root.updateMatrixWorld();
    root.scale.setScalar(big);
    scene.add(root);
    all.push({ ...spot, root, met: false, act: ACTS[spot.id](ctxOf(spot, root)) });
  }
  return {
    clear,
    lay(list) {
      clear();
      waiting = [...list];
    },
    // `who`: x, z, turn, and how fast he is.
    tick(dt, clock, who, live) {
      // One toy in every picture, so that nothing stands still while they are made.
      if (live && waiting.length) build(waiting.shift());
      for (const one of all) {
        const dx = (who.x - one.x) / big,
          dz = (who.z - one.z) / big,
          { turn = 0 } = one,
          lx = dx * Math.cos(turn) - dz * Math.sin(turn),
          lz = dx * Math.sin(turn) + dz * Math.cos(turn),
          far = Math.hypot(lx, lz) * (one.reach ?? 1);
        one.root.visible = live && far * big < SEEN;
        if (!one.root.visible) continue;
        if (far < 5) one.met = true;
        one.act(dt, clock, { x: lx, z: lz, far, fast: (who.fast ?? 0) / big });
      }
      // One behind the other, like ducklings.
      let at = [who.x - Math.cos(who.turn) * 3.6, who.z + Math.sin(who.turn) * 3.6];
      for (const one of pals) {
        one.body.visible = live;
        one.follow(dt, clock, ...at);
        at = [one.x - Math.cos(one.turn) * 2.3, one.z + Math.sin(one.turn) * 2.3];
      }
    },
    // The nearest one that he has not met yet.
    next: (x, z) =>
      all.filter((one) => !one.met).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null,
    // Those that nobody walks through: where they stand, and how wide they are.
    solid: () => all.flatMap(({ id, x, z }) => (THICK[id] ? [{ x, z, r: THICK[id] * big }] : [])),
    spots: () => all.map(({ id, x, z, met }) => ({ id, x, z, met })),
    pals: () => pals.length,
  };
}
