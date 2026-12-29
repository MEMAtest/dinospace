import { Group, Vector3 } from 'three';
import { wild } from '../../shared/texture.js';
import { bake } from '../../little/games/train/trainModels.js';
import { clamp, smooth } from '../dinos/stage.js';
import { canDo, GIFTS, LAKE, TREASURES } from './treasureList.js';
import { PLACES, TOP, chestParts, lookOf } from './treasureModels.js';
import { besideWonder, roundWonder } from './wonderList.js';

const SHUT = 'shut',
  CHEST = 'chest', // it stands there and waits for a tap
  OPEN = 'open',
  // Where the chest comes down: in front of the place, or beside it when he stands in front.
  FRONT = [0, 0, 3.4],
  SIDE = 3.3;

// The treasures out in the park. `on('treasure', id)`: he is near a closed one. `on('chest', id)`: the chest is free.
// `on('left', id)`: he has gone away again. `work(id)` is one tap: it answers 'more', 'chest' or 'open'.
export function makeTreasures(stage, { on }) {
  const { k, solid, glow, scene, burst, reduced } = stage,
    // Hills, rocks and trees have a grain; water and gold shine.
    rough = (stage.wild ??= wild(stage.own)),
    box = chestParts(k),
    v = new Vector3();
  const all = TREASURES.map((one) => {
    const root = new Group(),
      own = new Group(); // the chest is painted, not grown
    root.add(own);
    root.position.set(one.at[0], 0, one.at[1]);
    scene.add(root);
    const part = (build, [x, y, z] = [0, 0, 0], parent = root) => {
        const g = new Group();
        build(g);
        bake(g, parent === root && one.gift !== 'swim' ? rough : solid, glow);
        g.position.set(x, y, z);
        parent.add(g);
        return g;
      },
      has = PLACES[one.gift]({ k, id: one.id, part, still: (build) => part(build) }),
      chest = part(box.box, [0, 0, 0], own),
      lid = part(box.lid, [0, 0.9, -0.57], chest);
    return {
      ...one,
      root,
      has,
      chest,
      lid,
      at3: new Vector3(),
      from: null,
      fall: 0,
      hits: 0,
      shake: 0,
      broken: 0,
      lidUp: 0,
      state: SHUT,
      inside: false,
    };
  });
  const byId = (id) => all.find((one) => one.id === id);
  // Where the chest is as long as nobody has got it.
  const home = {
    smash: [0, 0.4, 0],
    reach: [0.2, 5.1, 1.1],
    swim: [0, 0.55, 0],
    small: [0, 0.35, -0.4],
    fly: [0, TOP + 0.2, 0],
  };
  function settle(one, state) {
    one.state = state;
    one.hits = one.shake = one.fall = 0;
    one.broken = state === SHUT ? 0 : 1;
    one.lidUp = state === OPEN ? 1 : 0;
    one.from = null;
    one.at3.set(...(state === SHUT || one.gift === 'swim' ? home[one.gift] : FRONT));
  }
  all.forEach((one) => settle(one, SHUT));
  const spotOf = (one, up = 0) => v.set(one.at[0] + one.at3.x, one.at3.y + up, one.at[1] + one.at3.z).clone();
  // The chest comes down in front of the place.
  function free(one, rider) {
    one.state = CHEST;
    const dx = rider.x - one.at[0],
      dz = rider.z - one.at[1];
    one.land = Math.hypot(dx, dz - FRONT[2]) < 4 ? [dx > 0 ? -SIDE : SIDE, 0, 1.9] : FRONT;
    if (one.gift !== 'swim') {
      one.from = one.at3.clone();
      one.fall = 0.001;
    }
    burst(spotOf(one, 1), 26, { speed: 7, life: 1.1, size: 1.3 });
    on('chest', one.id);
  }
  return {
    // What he has opened before.
    got(ids) {
      for (const one of all) if (ids.includes(one.id) !== (one.state === OPEN)) settle(one, ids.includes(one.id) ? OPEN : SHUT);
    },
    here: () => all.find((one) => one.inside && one.state !== OPEN) ?? null,
    // The one he stands at, also when he has just opened it.
    beside: () => all.find((one) => one.inside) ?? null,
    // He rides on: what he has opened is done with.
    part() {
      for (const one of all) if (one.state === OPEN) one.inside = false;
    },
    // Which way the arrow takes him when he swims.
    island: (rider) => {
      const one = all.find((each) => each.inside && each.state === SHUT && each.gift === 'swim');
      return one && canDo('swim', rider.id) ? one.at : null;
    },
    work(id, rider) {
      const one = byId(id);
      if (one.state === CHEST) {
        if (one.fall && one.fall < 1) return 'wait';
        one.state = OPEN;
        burst(spotOf(one, 1.2), 60, { speed: 9, life: 1.6, size: 1.5 });
        return 'open';
      }
      if (one.state !== SHUT) return 'wait';
      one.hits += 1;
      one.shake = 0.5;
      const { rock } = lookOf(one.id);
      if (one.gift === 'smash')
        burst(new Vector3(one.at[0], 2, one.at[1] + 1.6), 18, { colours: rock, speed: 6, life: 0.9, size: 1.9 });
      if (one.gift === 'reach')
        burst(new Vector3(one.at[0], 6.4, one.at[1]), 16, {
          colours: ['#57c25f', '#3fb257', '#8bd36a'],
          speed: 4,
          life: 1.6,
          size: 1.6,
          fall: 5,
        });
      if (one.hits < GIFTS[one.gift].taps) return 'more';
      one.broken = 0.001;
      if (one.gift === 'smash')
        burst(new Vector3(one.at[0], 1.8, one.at[1]), 60, { colours: [...rock, '#ffe06a'], speed: 9, life: 1.3, size: 2.6 });
      free(one, rider);
      return 'chest';
    },
    // How far he has come at this one: 0 to 1.
    share: (id) => clamp(byId(id).hits / Math.max(1, GIFTS[byId(id).gift].taps), 0, 1),
    // The place to tap: the thing, or the chest.
    spot(id) {
      const one = byId(id);
      if (!one.inside) return null;
      if (one.state === CHEST) return spotOf(one, 0.6);
      if (one.state === OPEN) return null;
      if (one.gift === 'swim') return null;
      const [x, y, z] = { smash: [0, 1.9, 1.8], reach: [0.1, 4.9, 1], small: [0, 1.1, 1], fly: [0, TOP + 0.7, 0] }[one.gift];
      return new Vector3(one.at[0] + x, y, one.at[1] + z);
    },
    // `free_`: he is riding about, and nothing else is going on.
    tick(dt, clock, rider, free_) {
      const calm = reduced ? 0 : 1;
      for (const one of all) {
        const { far } = besideWonder(one, rider.x, rider.z);
        one.root.visible = far < 78;
        if (free_ && one.state !== OPEN) {
          if (!one.inside && far < one.near) {
            one.inside = true;
            on(one.state === CHEST ? 'chest' : 'treasure', one.id);
          } else if (one.inside && far > one.near + 4.5) {
            one.inside = false;
            on('left', one.id);
          }
          // The chest on the island is only his as long as he is there.
          if (one.inside && one.gift === 'swim' && one.state === SHUT && canDo('swim', rider.id) && far < 4.6) free(one, rider);
          else if (one.inside && one.gift === 'swim' && one.state === CHEST && far > 6) {
            one.state = SHUT;
            on('treasure', one.id);
          }
        } else if (!free_ || far > one.near + 4.5) one.inside = false;
        if (!one.root.visible) continue;
        one.shake = Math.max(0, one.shake - dt);
        const wob = Math.sin(clock * 46) * one.shake * calm;
        if (one.fall && one.fall < 1) {
          one.fall = Math.min(1, one.fall + dt * 1.5);
          const t = smooth(one.fall),
            [x, y, z] = one.land;
          one.at3.set(
            one.from.x + (x - one.from.x) * t,
            Math.max(0, one.from.y * (1 - one.fall * one.fall) + Math.sin(one.fall * Math.PI) * 1.4),
            one.from.z + (z - one.from.z) * t,
          );
          if (one.fall >= 1) {
            one.at3.y = y;
            burst(spotOf(one, 0.2), 14, { colours: ['#fff3c4', '#ffe06a'], speed: 4, life: 0.7, size: 1.2 });
          }
        }
        const eager = one.state === CHEST && (!one.fall || one.fall >= 1) ? Math.abs(Math.sin(clock * 4)) * 0.16 * calm : 0;
        one.chest.position.set(one.at3.x, one.at3.y + eager, one.at3.z);
        one.chest.visible = one.gift !== 'smash' && one.gift !== 'small' ? true : one.state !== SHUT;
        one.chest.rotation.z =
          (one.gift === 'reach' && one.state === SHUT ? Math.sin(clock * 1.4) * 0.08 * calm : 0) + eager * 0.4;
        one.chest.scale.setScalar(one.gift === 'swim' ? 1.15 : 1.1);
        one.lidUp += ((one.state === OPEN ? 1 : 0) - one.lidUp) * Math.min(1, dt * 7);
        one.lid.rotation.x = -one.lidUp * 1.9;
        const { bits, cracks, tree, shine } = one.has;
        if (bits) {
          one.broken = one.broken ? Math.min(1, one.broken + dt * 2.2) : 0;
          bits.forEach((bit, i) => {
            const a = (i / 6) * Math.PI * 2,
              out = one.broken * (i === 6 ? 0 : 1.7),
              r = (i === 6 ? 0 : 1.15) + out;
            bit.visible = i !== 6 || one.broken < 0.4;
            // The pieces lie in a half circle behind the chest.
            bit.position.set(
              Math.cos(a) * r + wob * 0.18,
              (i === 6 ? 2.3 : 1.05) * (1 - one.broken) + 0.28 * one.broken + Math.sin(one.broken * Math.PI) * 2,
              Math.sin(a) * r * (Math.sin(a) > 0 ? 1 - one.broken * 0.5 : 1),
            );
            bit.scale.setScalar(1 - one.broken * 0.5);
            bit.rotation.y = one.broken * (i - 3);
          });
          cracks.forEach((crack, i) => {
            crack.visible = !one.broken && one.hits >= [1, 0, 2][i];
          });
        }
        if (tree) tree.rotation.z = wob * 0.16 + Math.sin(clock * 0.9) * 0.015 * calm;
        // Something blinks in the dark.
        if (shine) shine.visible = one.state === SHUT && Math.sin(clock * 2.2) > -0.86;
        if (one.state === SHUT && far < 30 && !reduced && Math.random() < dt * 1.6) {
          const p = spotOf(one, one.gift === 'smash' ? 3.4 : 1.2);
          burst(p, 1, { colours: ['#ffe06a', '#fff7c4'], speed: 1.6, fall: -0.6, life: 1.2, size: 0.9 });
        }
      }
    },
    keepOut(rider, dt) {
      for (const one of all) roundWonder(one.gift === 'swim' && canDo('swim', rider.id) ? { ...one, near: 5.6 } : one, rider, dt);
    },
    // How deep the water is where he is: 0 on dry land.
    deep(x, z) {
      let most = 0;
      for (const one of all)
        if (one.gift === 'swim')
          most = Math.max(most, clamp((LAKE + 0.4 - Math.hypot(x - one.at[0], z - one.at[1])) / 1.4, 0, 1));
      return most;
    },
    spots: () => all.map(({ id, gift, at, near, state, inside }) => ({ id, gift, at, near, state, inside })),
  };
}
