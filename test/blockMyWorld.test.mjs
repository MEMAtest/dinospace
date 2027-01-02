import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/components/little/games/blocks/blockMyWorld.js';
import { occupied, fits } from '../src/components/little/games/blocks/blockLogic.js';
import { CHALLENGES } from '../src/components/little/games/blocks/blockPlans.js';
import { PIECE, WORLDS } from '../src/components/little/games/blocks/blockCatalog.js';
import { joins } from '../src/components/little/games/blocks/blockTracks.js';
import { unpack, pack } from '../src/components/little/games/blocks/blockStore.js';

const plan = (id) => CHALLENGES.find((c) => c.id === id).blocks;
const one = (k, c = 'red') => [{ k, x: 0, y: 0, z: 0, c: PIECE[k].fixed ?? c, r: 0 }];
const MID = [12, 12];
const store = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
};
// Every block must stand where the rules of the board allow it.
const sound = (things) => {
  const { blocks, owner } = W.laidOutWorld(things, 'meadow');
  assert.equal(blocks.length, owner.length);
  const back = unpack(pack(blocks), W.WORLD_SIZE);
  assert.equal(back.length, blocks.length, 'nothing stands in something else');
  return blocks;
};

test('the land: a river and a round road, in every world', () => {
  for (const { id } of WORLDS) {
    const land = W.landOf(id),
      used = occupied(land);
    land.forEach((b, i) => {
      assert.ok(fits([], b, W.WORLD_SIZE), `${id} ${b.k}`);
      if (b.k === 'road') assert.equal(joins(land, i, used).filter((j) => j !== undefined).length, 2);
    });
    assert.equal(unpack(pack(land), W.WORLD_SIZE).length, land.length);
  }
});

test('builds find a place of their own and never touch', () => {
  let things = [];
  for (const id of ['riverbridge', 'littlehouse', 'moonrover', 'dinobuddy', 'glider', 'littlebase', 'littlehouse', 'palace'])
    things = W.added(things, { name: '', blocks: plan(id) }, MID, things.length + 1) ?? things;
  assert.ok(things.length >= 7);
  sound(things);
  const owns = new Map(
    things.flatMap((t) =>
      t.blocks.filter((b) => !PIECE[b.k].loose && !PIECE[b.k].friend).map((b) => [`${t.x + b.x},${t.z + b.z}`, t.id]),
    ),
  );
  for (const t of things)
    for (const b of t.blocks)
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
      ]) {
        const other = owns.get(`${t.x + b.x + dx},${t.z + b.z + dz}`);
        if (other && !PIECE[b.k].loose && !PIECE[b.k].friend) assert.equal(other, t.id);
      }
});

test('a car goes on the road, a boat on the river, and a friend keeps dry feet', () => {
  for (const [k, net] of [
    ['car', 'road'],
    ['bus', 'road'],
    ['boat', 'water'],
  ]) {
    const [t] = W.added([], { name: '', blocks: one(k) }, MID);
    assert.equal(W.landAt(t.x, t.z), net, k);
  }
  const [dog] = W.added([], { name: '', blocks: one('dog') }, [6, 12]);
  assert.equal(W.landAt(dog.x, dog.z), undefined);
});

test('moving and turning: always a good place, and four turns bring it back', () => {
  let things = W.added([], { name: '', blocks: plan('littlehouse') }, [17, 11], 1);
  things = W.added(things, { name: '', blocks: plan('dinobuddy') }, [2, 12], 2);
  const [house, dino] = things;
  for (const [x, z] of [
    [0, 0],
    [23, 23],
    [2, 11],
    [-9, 40],
    [16, 9],
  ])
    sound(W.moved(things, house.id, x, z));
  let now = things;
  for (let n = 0; n < 4; n += 1) {
    now = W.spunRound(now, house.id);
    sound(now);
  }
  assert.deepEqual(pack(now[0].blocks), pack(house.blocks));
  assert.ok(Math.abs(now[0].x - house.x) <= 1 && Math.abs(now[0].z - house.z) <= 1);
  assert.deepEqual(W.removed(things, house.id), [dino]);
});

test('roads he built himself keep their joins when they turn', () => {
  const bend = [
    { k: 'road', x: 0, y: 0, z: 0, c: 'black', r: 0, l: 1 },
    { k: 'road', x: 1, y: 0, z: 0, c: 'black', r: 0, l: 4 | 2 },
    { k: 'road', x: 1, y: 0, z: 1, c: 'black', r: 0, l: 8 },
  ];
  for (let r = 0; r < 4; r += 1) {
    const list = W.turnedBy(bend, r);
    assert.equal(
      list.reduce((n, _, i) => n + joins(list, i).filter((j) => j !== undefined).length, 0),
      4,
    );
  }
});

test('there is an end to it, and nothing that stands there goes', () => {
  let things = [];
  for (let n = 0; n < 60; n += 1) things = W.added(things, { name: '', blocks: plan('palace') }, MID, n) ?? things;
  assert.ok(things.reduce((sum, t) => sum + t.blocks.length, 0) <= W.ROOM && things.length <= W.MAX_THINGS);
  sound(things);
  let dogs = [];
  for (let n = 0; n < 60; n += 1) dogs = W.added(dogs, { name: '', blocks: one('dog') }, MID, n) ?? dogs;
  assert.equal(dogs.length, W.MAX_THINGS);
});

test('it is kept, and grows along with the build on the shelf', () => {
  const disk = store(),
    blocks = W.trimmed(plan('littlehouse'));
  let things = W.added([], { name: 'Sunny House', by: 'amari', from: 'b1', blocks }, MID, 1);
  things = W.spunRound(things, things[0].id);
  W.writeWorld({ look: 'snow', things }, disk);
  const back = W.readWorld(['amari', 'askia'], disk);
  assert.deepEqual(JSON.parse(JSON.stringify(back)), JSON.parse(JSON.stringify({ look: 'snow', things })));
  const more = [...blocks, { k: 'flag', x: 0, y: 5, z: 0, c: 'red', r: 0 }];
  const grown = W.refreshed(back.things, { amari: { items: { b1: { blocks: more } } } });
  assert.equal(grown[0].blocks.length, more.length);
  assert.equal(W.refreshed(back.things, { amari: { items: {} } }), back.things);
  for (const bad of ['', '{', '[]', '{"things":5}', '{"things":[null,{"id":"a"},{"id":"b","x":1,"z":1,"blocks":[["zz"]]}]}']) {
    const odd = store();
    odd.setItem('dinospace_blocks_world_v1', bad);
    assert.deepEqual(W.readWorld(['amari'], odd).things, []);
  }
});

test('four turns bring anything back, whatever its shape', () => {
  for (const [wide, deep] of [
    [4, 1],
    [5, 2],
    [3, 2],
    [4, 2],
    [1, 3],
    [6, 1],
  ]) {
    const blocks = Array.from({ length: wide * deep }, (_, i) => ({ ...one('block')[0], x: i % wide, z: Math.floor(i / wide) }));
    let things = W.added([], { name: '', blocks }, [16, 11], 1);
    const { id, x, z } = things[0];
    for (let n = 1; n <= 12; n += 1) {
      things = W.spunRound(things, id);
      if (n % 4 === 0) assert.deepEqual([things[0].x, things[0].z], [x, z], `${wide} by ${deep}`);
      assert.ok(Math.abs(things[0].x - x) < 4 && Math.abs(things[0].z - z) < 4);
    }
  }
});

test('a car and a boat stay where he left them', () => {
  const disk = store(),
    things = [
      { id: 'a', name: 'Car', x: 2, z: 20, r: 0, blocks: one('car') },
      { id: 'b', name: 'Boat', x: 10, z: 3, r: 0, blocks: one('boat') },
    ];
  W.writeWorld({ look: 'meadow', things }, disk);
  assert.deepEqual(W.readWorld([], disk).things.map(({ x, z }) => [x, z]), [[2, 20], [10, 3]]); // prettier-ignore
  const on = W.moved(things, 'a', 11, 10).find((t) => t.id === 'a');
  assert.equal(W.landAt(on.x, on.z), 'road', 'beside the road it goes onto it');
});

test('two big open builds stand beside each other, not in each other', () => {
  const frame = [[0, 0], [9, 0], [0, 7], [9, 7]].map(([x, z]) => ({ ...one('tree')[0], x, z })); // prettier-ignore
  const things = W.added(W.added([], { name: '', blocks: frame }, undefined, 1), { name: '', blocks: frame }, undefined, 2);
  const [a, b] = things;
  assert.ok(Math.abs(a.x - b.x) >= 10 || Math.abs(a.z - b.z) >= 8);
});
