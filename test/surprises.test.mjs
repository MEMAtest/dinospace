import assert from 'node:assert/strict';
import test from 'node:test';
import { KINDS, ROOM, alongRoad, layOut, pickKinds } from '../src/components/games/surprises/surpriseList.js';
import { rollers } from '../src/components/games/surprises/rollers.js';
import { poppers } from '../src/components/games/surprises/poppers.js';
import { GAME_SOUND_CUES } from '../src/data/gameSounds.js';
import { readFileSync } from 'node:fs';

test('every surprise can be built, and every ride brings other ones', () => {
  assert.deepEqual([...KINDS].sort(), [...Object.keys(rollers), ...Object.keys(poppers)].sort());
  let last = [];
  for (let seed = 1; seed < 200; seed += 1) {
    const now = pickKinds(seed, 8, last);
    assert.equal(new Set(now).size, 8);
    // Of 15 kinds 7 were not there last time, and all of those come now.
    assert.equal(now.filter((id) => last.includes(id)).length, last.length ? 1 : 0);
    last = now;
  }
});
test('surprises lie on free land, away from each other, and one is near the start', () => {
  const edge = [-90, 120, -60, 58],
    free = (x, z, room) => Math.hypot(x, z) > 19 + room;
  for (let seed = 1; seed < 120; seed += 1) {
    const list = layOut(pickKinds(seed, 11), { seed, edge, free, start: [-13, 14] });
    assert.ok(list.length >= 9, `only ${list.length}`);
    for (const one of list) {
      const room = ROOM[one.id];
      assert.ok(one.x - room >= edge[0] && one.x + room <= edge[1] && one.z - room >= edge[2] && one.z + room <= edge[3]);
      assert.ok(free(one.x, one.z, room));
      for (const other of list) if (other !== one) assert.ok(Math.hypot(other.x - one.x, other.z - one.z) >= 17);
    }
    assert.ok(list.some(({ x, z }) => Math.hypot(x + 13, z - 14) <= 26));
  }
  assert.deepEqual(layOut(KINDS, { seed: 1, edge, free: () => false }), []);
});
test('every sound of a surprise exists', () => {
  for (const file of ['rollers', 'poppers']) {
    const code = readFileSync(new URL(`../src/components/games/surprises/${file}.js`, import.meta.url), 'utf8');
    for (const [, name] of code.matchAll(/\bon\('([\w-]+)'\)/g)) assert.ok(GAME_SOUND_CUES[name], name);
  }
});
test('beside a road they keep clear of a fence, and they come all the way along it', () => {
  for (let seed = 1; seed < 60; seed += 1) {
    const list = alongRoad(pickKinds(seed, 8), { seed, from: 9, to: 124, free: (s, side) => side < 0 });
    assert.ok(list.every((one) => one.side <= 0));
    assert.ok(list.at(-1).s > 105);
    assert.ok(alongRoad(pickKinds(seed, 8), { seed, from: 9, to: 29 }).length >= 2);
  }
});
test('on a road they come one after another, and never at the place where he stops', () => {
  for (let seed = 1; seed < 60; seed += 1)
    for (const to of [26, 60, 130]) {
      const list = alongRoad(pickKinds(seed, 8), { seed, from: 9, to: to - 6 });
      assert.ok(list.length >= 1);
      if (to > 30) assert.ok(list.length >= 5);
      else assert.equal(list.length, 1);
      list.forEach((one, i) => {
        assert.ok(one.s > 9 && one.s < to - 5);
        if (i) assert.ok(one.s - list[i - 1].s > 5);
      });
    }
});
