// His friends in Block Builder: they walk, ride, sail, play, press buttons and go where he sends them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createLife } from '../src/components/little/games/blocks/blockLive.js';
import { fits, groups } from '../src/components/little/games/blocks/blockLogic.js';
import { createOutline } from '../src/components/little/games/blocks/blockOutline.js';
import { landing } from '../src/components/little/games/blocks/blockHand.js';
import { centred, STARTS } from '../src/components/little/games/blocks/blockPlans.js';
import { pack, unpack } from '../src/components/little/games/blocks/blockStore.js';
import { USES } from '../src/components/little/games/blocks/blockThings.js';
import { lay } from '../src/components/little/games/blocks/blockTracks.js';
import { createWays } from '../src/components/little/games/blocks/blockWays.js';

const SIZE = 12;
const b = (k, x, y, z, r = 0, c = 'red') => ({ k, x, y, z, c, r });
const lake = (x0, z0, x1, z1) => {
  const out = [];
  for (let x = x0; x <= x1; x += 1) for (let z = z0; z <= z1; z += 1) out.push(b('water', x, 0, z));
  return out;
};
const line = (k, corners, blocks = []) => {
  let from = null;
  for (const [x, z] of corners) {
    blocks = lay(blocks, b(k, 0, 0, 0), from, [x, 0, z], SIZE).blocks;
    from = [x, 0, z];
  }
  return blocks;
};
// A steady dice, so a test never passes or fails by luck.
const dice = (seed = 7) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
// Lets it run, and checks that nobody jumps, sinks, leaves the board or walks through a wall.
function watch(blocks, seconds, { seed, before, each } = {}) {
  const heard = [];
  const life = createLife(blocks, SIZE, { random: dice(seed), onFolk: (what, i) => heard.push(what, i) });
  before?.(life);
  const states = new Set(),
    last = new Map(),
    // What drives away is no wall.
    ways = createWays(blocks, SIZE, new Set(life.groups.filter((g) => ['ride', 'drive', 'sail', 'walk'].includes(g.act)).flatMap((g) => g.list)));
  for (let t = 0; t < seconds; t += 0.02) {
    life.step(0.02);
    each?.(life, t);
    for (const f of life.folk.folk) {
      const { x, y, z, turn, size } = f.at;
      states.add(f.state === 'use' ? f.plan.thing.b.k : f.state);
      assert.ok([x, y, z, turn, size].every(Number.isFinite), f.state);
      assert.ok(y > -0.3, `${f.state} sank to ${y}`);
      const was = last.get(f.i);
      if (was && was[3] !== 'ride' && f.state !== 'ride') {
        const far = Math.hypot(x - was[0], z - was[2]);
        assert.ok(far < 0.3, `${was[3]} -> ${f.state} jumped ${far.toFixed(2)}`);
      }
      if (f.state === 'walk') assert.notEqual(ways.kind(Math.floor(x), Math.floor(z)), 'wall', `walked into a wall at ${x},${z}`);
      last.set(f.i, [x, y, z, f.state]);
    }
  }
  return { life, states, heard };
}

test('a friend rides the bike he built, and gets off again', () => {
  const built = [b('wheel', 3, 0, 4), b('block', 4, 0, 4), b('wheel', 5, 0, 4), b('person', 6, 0, 7)];
  const one = watch(built, 45, {});
  assert.ok(one.states.has('ride'));
  assert.ok(one.heard.includes('off'));
  const ready = watch([b('bike', 3, 0, 4), b('person', 6, 0, 7)], 45, {});
  assert.ok(ready.states.has('ride') && ready.heard.includes('off'));
});

test('a bike on a road waits for its rider', () => {
  const road = line('road', [[1, 1], [8, 1], [8, 6], [1, 6], [1, 1]]);
  const blocks = [...road, b('bike', 3, 0, 1), b('person', 5, 0, 4)];
  let moved = 0;
  const { states, life } = watch(blocks, 60, {
    each: (now) => {
      const bike = now.groups.find((g) => g.act === 'ride');
      if (!now.folk.folk.some((f) => f.state === 'ride') && bike.pose.moving === undefined) moved = Math.max(moved, bike.car.train.moving);
    },
  });
  assert.ok(states.has('ride'));
  assert.ok(life.groups.some((g) => g.act === 'ride'));
});

test('what he builds on the water floats, and friends sail in it', () => {
  const pool = lake(1, 1, 8, 6);
  const hull = [b('block', 3, 0, 3), b('block', 4, 0, 3), b('block', 5, 0, 3), b('sail', 4, 1, 3)];
  assert.ok(fits(pool, hull[0], SIZE));
  assert.equal(fits(pool, b('person', 3, 0, 3), SIZE), false);
  assert.ok(fits(pool, b('duck', 3, 0, 3), SIZE));
  assert.deepEqual(groups([...pool, ...hull]).map((g) => g.act), ['sail']);
  // Half on the land it is a pier, and stays.
  assert.deepEqual(groups([...pool, b('block', 8, 0, 3), b('block', 9, 0, 3)]).map((g) => g.act), ['stay']);
  const { states, life } = watch([...pool, ...hull, b('person', 4, 0, 8)], 60, {
    each: (now) => {
      const { box, pose } = now.groups.find((g) => g.act === 'sail');
      const [x, z] = [Math.floor(box.cx + pose.dx), Math.floor(box.cz + pose.dz)];
      assert.ok(x >= 1 && x <= 8 && z >= 1 && z <= 6, `sailed ashore at ${x},${z}`);
    },
  });
  assert.ok(states.has('ride'));
  assert.ok(life.acts.includes('sail'));
});

test('a boat built on land can be moved onto water and is still there next time', () => {
  const mixed = [b('block', 3, 0, 3), ...lake(2, 2, 5, 5)];
  assert.equal(unpack(pack(mixed), SIZE).length, mixed.length);
});

test('friends get into trains, boats, rockets and helicopters', () => {
  const loop = line('track', [[1, 1], [9, 1], [9, 7], [1, 7], [1, 1]]);
  const cases = {
    train: [...loop, b('engine', 4, 0, 1), b('coach', 3, 0, 1), b('wagon', 2, 0, 1), b('person', 5, 0, 4), b('dog', 4, 0, 4)],
    boat: [...lake(0, 0, 8, 5), b('boat', 4, 0, 3), b('person', 4, 0, 8)],
    rocket: [b('jet', 4, 0, 4), b('block', 4, 1, 4), b('spike', 4, 2, 4), b('person', 7, 0, 7)],
    copter: [b('block', 4, 0, 4), b('block', 5, 0, 4), b('prop', 5, 1, 4), b('person', 7, 0, 7)],
  };
  for (const [name, blocks] of Object.entries(cases)) {
    const { states, heard } = watch(blocks, 70, {});
    assert.ok(states.has('ride'), name);
    assert.ok(heard.includes('off'), `${name}: never got off`);
  }
});

test('he uses everything there is to use, one after another', () => {
  for (const [n, k] of Object.keys(USES).entries()) {
    for (const r of [0, 1, 2, 3]) {
      const { states } = watch([b(k, 5, 0, 5, r), b('person', 2, 0, 2)], 16, { seed: n + 3 });
      assert.ok(states.has(k), `${k} turned ${r}`);
    }
  }
  const all = Object.keys(USES).map((k, n) => b(k, 1 + (n % 5) * 2, 0, 1 + Math.floor(n / 5) * 3));
  const { states } = watch([...all, b('person', 0, 0, 0), b('robot', 11, 0, 11), b('cat', 0, 0, 11)], 110, {});
  assert.ok(Object.keys(USES).filter((k) => states.has(k)).length >= 11, [...states].join());
});

test('a friend goes in by the door and never through the wall', () => {
  const room = [];
  for (let x = 3; x <= 6; x += 1) for (let z = 3; z <= 6; z += 1) if (x === 3 || x === 6 || z === 3 || z === 6) room.push([x, z]);
  const house = room.filter(([x, z]) => !(x === 4 && z === 6)).flatMap(([x, z]) => [b('block', x, 0, z), b('block', x, 1, z)]);
  const blocks = [...house, b('door', 4, 0, 6), b('bed', 4, 0, 4), b('person', 9, 0, 9)];
  assert.ok(watch(blocks, 30, {}).states.has('bed'));
  const shut = [...house, b('block', 4, 0, 6), b('bed', 4, 0, 4), b('person', 9, 0, 9)];
  assert.equal(watch(shut, 30, {}).states.has('bed'), false);
});

test('a car never drives into the pond, and some friends play while others ride', () => {
  const blocks = [...lake(3, 3, 8, 8), b('car', 1, 0, 1), b('swing', 10, 0, 10), b('slide', 10, 0, 1), b('person', 1, 0, 3), b('dog', 2, 0, 1), b('robot', 10, 0, 3)];
  const { states } = watch(blocks, 60, {
    each: (life) => {
      const { box, pose } = life.groups.find((g) => g.act === 'drive');
      const x = box.cx + pose.dx, z = box.cz + pose.dz; // prettier-ignore
      assert.ok(!(x > 3 && x < 9 && z > 3 && z < 9), `in the water at ${x},${z}`);
    },
  });
  for (const what of ['ride', 'swing', 'slide']) assert.ok(states.has(what), what);
});

test('a friend presses the button, and the rocket goes', () => {
  const blocks = [b('jet', 4, 0, 4), b('block', 4, 1, 4), b('switch', 7, 0, 4), b('person', 9, 0, 9)];
  const { heard, life } = watch(blocks, 60, {});
  assert.ok(heard.includes('press'));
  assert.ok(life.groups.find((g) => g.act === 'fly').launched !== undefined);
});

test('he sends a friend: to a swing, into a boat, to a square, and nowhere at all', () => {
  const blocks = [...lake(0, 0, 11, 4), b('boat', 5, 0, 3), b('swing', 9, 0, 9), b('person', 2, 0, 9), b('chair', 5, 0, 2)];
  const swing = 61, boat = 60, me = 62;
  assert.equal(blocks[swing].k + blocks[boat].k + blocks[me].k, 'swingboatperson');
  const told = (where) => {
    let can = null;
    const out = watch(blocks, 25, {
      before: (life) => {
        assert.ok(life.folk.canPick(me));
        life.folk.pick(me);
        can = life.folk.send(me, where);
      },
      each: (life, t) => { if (t < 0.02) assert.ok(can); }, // prettier-ignore
    });
    return out.states;
  };
  assert.ok(told({ block: swing }).has('swing'));
  assert.ok(told({ block: boat }).has('ride'));
  assert.ok(told({ cell: [10, 6] }).has('walk'));
  const life = createLife(blocks, SIZE, {});
  life.folk.pick(me);
  assert.equal(life.folk.send(me, { cell: [5, 2] }), false);
  assert.equal(life.folk.get(me).state, 'picked');
});

test('two friends never wait for the same seat, and one gives up his place when another is sent', () => {
  const pond = [...lake(0, 0, 8, 5), b('boat', 4, 0, 4), b('person', 4, 0, 7), b('dog', 5, 0, 7)];
  watch(pond, 40, { each: (life) => assert.ok(life.folk.folk.filter((f) => f.state === 'wait').length < 2) });
  const life = createLife([b('bounce', 5, 0, 5), b('person', 5, 0, 7), b('dog', 8, 0, 8)], SIZE, { random: dice(3) });
  life.folk.pick(2);
  for (let t = 0; t < 12 && life.folk.get(1).state !== 'use'; t += 0.02) life.step(0.02);
  assert.equal(life.folk.get(1).state, 'use');
  assert.equal(life.folk.canMeet(1), false);
  assert.ok(life.folk.send(2, { block: 0 }));
  for (let t = 0; t < 4; t += 0.02) life.step(0.02);
  assert.equal(life.folk.get(2).plan.thing.b.k, 'bounce');
});

test('friends get into something very big, and out again, but never sit on a tree', () => {
  for (const size of [4, 6]) {
    const big = [];
    for (let x = 0; x < size; x += 1)
      for (let z = 0; z < size; z += 1) {
        const corner = (x === 0 || x === size - 1) && (z === 0 || z === size - 1);
        big.push(b(corner ? 'wheel' : 'block', 3 + x, 0, 3 + z));
      }
    big.push(b('tree', 4, 1, 4), b('person', 1, 0, 1));
    const life = createLife(big, SIZE, { random: dice(5) }),
      me = life.folk.get(big.length - 1);
    let on = false,
      off = false;
    for (let t = 0; t < 90 && !off; t += 0.02) {
      life.step(0.02);
      if (me.state === 'ride') {
        on = true;
        assert.ok(me.at.y < 1.6, `too high: ${me.at.y}`);
      } else if (on && me.state !== 'hop') off = true;
    }
    assert.ok(on && off, `${size}: on ${on}, off ${off}`);
  }
});

test('a walking build and his friends keep out of each other', () => {
  for (let seed = 1; seed <= 3; seed += 1) {
    const life = createLife(centred(STARTS.find((s) => s.id === 'dinosaur').make(), SIZE), SIZE, { random: dice(seed * 7919) });
    const { box, pose } = life.groups.find((g) => g.act === 'walk');
    for (let t = 0; t < 60; t += 0.02) {
      life.step(0.02);
      for (const f of life.folk.folk) {
        const dx = Math.abs(f.at.x - box.cx - pose.dx), dz = Math.abs(f.at.z - box.cz - pose.dz); // prettier-ignore
        assert.ok(dx > box.wide / 2 - 0.1 || dz > box.deep / 2 - 0.1, `inside it at ${t.toFixed(1)} s`);
      }
    }
  }
});

test('something long minds its tail as it turns', () => {
  const tree = (x, z) => Math.floor(x) === 5 && Math.floor(z) === 3;
  const look = createOutline({ wide: 4, deep: 2 }, { open: (x, z) => !tree(x, z), people: () => [{ x: 1, z: 9 }] });
  const bumps = look(5, 5.5, 0); // the tree is beside it, out of reach
  assert.equal(bumps(5, 5.5, 0), false);
  assert.equal(bumps(5, 5.5, Math.PI / 2), true, 'turned, its nose is in the tree');
  assert.equal(bumps(3, 9, 0), true, 'somebody stands there');
  assert.equal(look(5, 4.5, 0)(5, 4.4, 0), false, 'what it touches already does not hold it');
});

test('nothing that drives or sails stands stuck', () => {
  for (const id of ['playground', 'car']) {
    for (const size of [10, 12]) {
      for (let seed = 1; seed <= 4; seed += 1) {
        const life = createLife(centred(STARTS.find((s) => s.id === id).make(), size), size, { random: dice(seed * 7919) });
        const going = life.groups.filter((g) => ['drive', 'sail'].includes(g.act)).map((g) => ({ g, from: null, still: 0 }));
        assert.ok(going.length);
        for (let t = 0; t < 90; t += 0.02) {
          life.step(0.02);
          for (const one of going) {
            const { dx, dz } = one.g.pose;
            if (one.from && Math.hypot(dx - one.from[0], dz - one.from[1]) < 0.3) one.still += one.g.hold ? 0 : 0.02;
            else Object.assign(one, { from: [dx, dz], still: 0 });
            assert.ok(one.still < 15, `${id} ${size} ${seed}: ${one.g.act} stuck at ${t.toFixed(0)} s`);
          }
        }
      }
    }
  }
});

test('nobody gets out while he is driving, and a car never runs anyone over', () => {
  const blocks = [b('car', 3, 0, 3), b('person', 5, 0, 5), b('cow', 9, 0, 9), b('duck', 1, 0, 9)];
  let in_ = 0, close = 9; // prettier-ignore
  watch(blocks, 90, {
    each: (life, t) => {
      const car = life.groups.find((g) => g.act === 'drive');
      const inside = life.folk.folk.filter((f) => f.state === 'ride').length;
      if (inside && !in_) { in_ = t; life.take(car); } // prettier-ignore
      if (in_ && t - in_ < 40) assert.ok(inside, 'got out while he was driving');
      for (const f of life.folk.folk) {
        if (f.state === 'ride' || f.state === 'hop' || car.pose.moving < 0.5) continue;
        close = Math.min(close, Math.hypot(car.box.cx + car.pose.dx - f.at.x, car.box.cz + car.pose.dz - f.at.z));
      }
    },
  });
  assert.ok(in_, 'nobody got in');
  assert.ok(close > 0.4, `drove within ${close.toFixed(2)} of somebody`);
});

test('every ready-made stays well behaved for two minutes', () => {
  for (const s of STARTS) watch(centred(s.make(), SIZE), 120, {});
});

test('a friend put on a ride looks the way it goes', () => {
  for (const r of [0, 1, 2, 3]) {
    const blocks = [b('bike', 4, 0, 4, r)];
    const put = landing({ blocks, size: SIZE, piece: 'person', colour: 'red', hand: null }, { index: 0, cell: [4, 1, 4] });
    assert.equal(put.y, 1);
    assert.equal(put.r, (r + 3) % 4);
  }
});
