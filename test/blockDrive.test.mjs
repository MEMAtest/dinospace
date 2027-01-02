import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/components/little/games/blocks/driveTrack.js';
import { axleOf, frontOf, noseOf } from '../src/components/little/games/blocks/blockLife.js';
import { namesFor } from '../src/components/little/games/blocks/blockNames.js';
import { CHALLENGES, LAB } from '../src/components/little/games/blocks/blockPlans.js';

const plan = (id) => CHALLENGES.find((c) => c.id === id).blocks;
const run = (keys, seconds, car = T.parked(), half = 1) => {
  const news = [];
  for (let t = 0; t < seconds; t += 1 / 30) {
    let now;
    [car, now] = T.drive(car, typeof keys === 'function' ? keys(car) : keys, 1 / 30, half);
    news.push(...now);
  }
  return [car, news];
};

test('the road is one smooth round', () => {
  let before = T.placeAt(0);
  for (let s = 0.25; s <= T.LONG; s += 0.25) {
    const p = T.placeAt(s),
      bend = Math.abs(Math.atan2(Math.sin(p.way - before.way), Math.cos(p.way - before.way)));
    assert.ok(Math.hypot(p.x - before.x, p.z - before.z) < 0.4, `a gap at ${s}`);
    assert.ok(bend < 0.25 / (T.WIDE + 2), `too sharp at ${s}`);
    assert.ok(Math.abs(p.y - before.y) < 0.15);
    before = p;
  }
});

test('nothing moves by itself', () => {
  const [car, news] = run({}, 20);
  assert.deepEqual(car, T.parked());
  assert.deepEqual(news, []);
});

test('pressing Drive is enough to see it all: wheels, bridge and flag', () => {
  const [car, news] = run({ go: true }, 30);
  assert.ok(T.finished(car));
  for (const what of ['went', 'bridge', 'flag']) assert.equal(news.filter((n) => n === what).length, 1, what);
});

test('the crystals ask for steering, and can all be had', () => {
  for (const half of [0.6, 1, 1.9]) {
    const ahead = (car) => T.CRYSTALS.filter((_, i) => !car.got.includes(i)).sort((a, b) => a.s - b.s)[0];
    const [car] = run(
      (c) => {
        const next = ahead(c),
          off = next ? next.d - c.d : 0;
        return { go: true, right: off > 0.25, left: off < -0.25 };
      },
      22,
      T.parked(),
      half,
    );
    assert.equal(car.got.length, T.CRYSTALS.length, `half ${half}`);
  }
  assert.ok(run({ go: true }, 22)[0].got.length < T.CRYSTALS.length);
});

test('it never leaves the road, and stops when he lets go', () => {
  for (const keys of [
    { up: true, left: true },
    { up: true, right: true },
    { down: true, left: true },
  ]) {
    const [car] = run(keys, 25);
    assert.ok(Math.abs(car.d) <= T.WIDE && Number.isFinite(car.s) && car.s >= 0 && car.s < T.LONG);
    assert.equal(run({}, 3, car)[0].v, 0);
  }
  assert.ok(run({ down: true }, 1)[0].v < 0);
});

test('only what goes can go for a drive', () => {
  assert.ok(T.vehicleOf(plan('moonrover')).blocks.some((b) => b.k === 'wheel'));
  assert.equal(T.vehicleOf(plan('glider')).flies, true);
  assert.equal(T.vehicleOf(plan('littlehouse')), null);
  assert.equal(T.vehicleOf([{ k: 'car', x: 3, y: 0, z: 3, c: 'red', r: 0 }]).blocks.length, 1);
  assert.equal(T.vehicleOf([]), null);
});

test('big wheels and tracks drive, and a vehicle goes the way its cabin looks', () => {
  const at = (k, x, y, z, r = 0) => ({ k, x, y, z, c: 'red', r });
  for (const k of ['wheel', 'tyre', 'tread']) assert.equal(T.vehicleOf([at(k, 0, 0, 0), at('block', 0, 1, 0)])?.flies, false, k);
  const truck = (r) => [...[0, 1, 2].map((x) => at('tyre', x, 0, 0)), at('cabin', 1, 1, 0, r)];
  assert.deepEqual([0, 1, 2, 3].map((r) => frontOf(truck(r), { wide: 3, deep: 1 })), [0, undefined, 2, undefined]); // prettier-ignore
  assert.equal(noseOf({ wide: 3, deep: 1, way: 2 }), Math.PI);
  assert.equal(noseOf({ wide: 1, deep: 3 }), Math.PI / 2);
});

test('the three new pictures can be driven and have fitting names', () => {
  for (const [id, word] of [
    ['rescuerover', 'help'],
    ['digger', 'dig'],
    ['firetruck', 'help'],
  ]) {
    const { blocks } = LAB.find((one) => one.id === id);
    assert.equal(T.vehicleOf(blocks).blocks.length, blocks.length, `${id} is all one piece`);
    const names = namesFor({ blocks, world: 'moon' });
    assert.ok(
      names.some((n) => (word === 'dig' ? /Digger/ : /Rescue/).test(n)),
      id,
    );
  }
});

test('the wheels always stand the way it drives', () => {
  for (const r of [0, 1, 2, 3]) {
    const turned = { wide: 1, deep: 1, r };
    assert.equal((axleOf(turned) * Math.PI) / 2, noseOf(turned));
    const cabin = { wide: 1, deep: 1, r: 0, way: r };
    assert.equal((axleOf(cabin) * Math.PI) / 2, noseOf(cabin));
  }
});
