import assert from 'node:assert/strict';
import test from 'node:test';
import { bundle } from '../src/components/little/games/blocks/blockBundles.js';
import { isName, kindOf, named, namesFor, renamed, stages } from '../src/components/little/games/blocks/blockNames.js';
import { CHALLENGES, STARTS } from '../src/components/little/games/blocks/blockPlans.js';
import * as shelf from '../src/components/little/games/blocks/blockStore.js';
import { surprises } from '../src/components/little/games/blocks/blockSurprise.js';

const plan = (id) => CHALLENGES.find((c) => c.id === id).blocks,
  start = (id) => STARTS.find((c) => c.id === id).make();

test('everything he makes lands where he would look for it', () => {
  for (const id of ['glider', 'moonrover', 'bike', 'truck', 'plane', 'rover', 'train'])
    assert.equal(kindOf(plan(id)), 'vehicle', id);
  for (const id of ['dinobuddy', 'robot']) assert.equal(kindOf(plan(id)), 'creature', id);
  for (const id of ['tower', 'hut', 'gate', 'palace', 'littlehouse', 'littlebase'])
    assert.equal(kindOf(plan(id)), 'building', id);
  for (const id of ['railway', 'town', 'harbour']) assert.equal(kindOf(start(id)), 'world', id);
  for (const id of ['rocket', 'copter', 'car']) assert.equal(kindOf(start(id)), 'vehicle', id);
  const names = (id, world = 'city') => namesFor({ blocks: plan(id), world }).join();
  assert.match(names('riverbridge'), /Bridge/);
  assert.match(names('tower'), /Tower/);
  assert.match(names('littlehouse'), /House/);
  assert.match(names('littlebase', 'moon'), /Base/);
  for (const s of surprises(6, true)) assert.ok(namesFor({ blocks: s.blocks, world: 'moon' }).length > 5);
});

test('every build has a name of its own, keeps it, and gets another when he asks', () => {
  const items = Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => [`b${i}`, { world: 'city', at: i, blocks: plan('hut') }]),
  );
  const all = named(items),
    names = Object.values(all).map((item) => item.name);
  assert.equal(new Set(names).size, 12);
  assert.ok(names.every(isName));
  assert.equal(named(all), all, 'nothing to do, nothing changed');
  let now = all;
  const seen = new Set();
  for (let n = 0; n < 8; n += 1) {
    now = renamed(now, 'b3');
    seen.add(now.b3.name);
    assert.ok(isName(now.b3.name));
  }
  assert.ok(seen.size >= 3);
  assert.equal(now.b4, all.b4);
});

test('names, hearts and photos stay with a build through saving and building on', () => {
  const kept = {},
    storage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) };
  let save = { ...shelf.newSave(), ...shelf.withNew(shelf.newSave(), plan('hut'), 50) };
  const id = shelf.currentId(save);
  save = { ...save, ...shelf.withNames(save) };
  save = { ...save, ...shelf.withExtra(save, id, { heart: true, cover: { a: 1.2, w: 'snow' } }) };
  const { name } = save.items[id];
  save = { ...save, ...shelf.withBlocks(save, plan('hut').slice(1)) };
  shelf.writeSave('amari', save, storage);
  const back = shelf.readSave('amari', 12, storage).items[id];
  assert.deepEqual([back.name, back.heart, back.cover], [name, true, { a: 1.2, w: 'snow' }]);
  assert.deepEqual(shelf.withExtra(save, 'nobody', { heart: true }), {});
  // Nothing strange comes in from outside.
  const raw = JSON.parse(kept.amari_blocks_v2);
  Object.assign(raw.items[id], { name: 'Somebody Else', heart: 'yes', cover: { a: 'x', w: 'mars' } });
  kept.amari_blocks_v2 = JSON.stringify(raw);
  const safe = shelf.readSave('amari', 12, storage).items[id];
  assert.deepEqual([safe.name, safe.heart, safe.cover], [undefined, undefined, undefined]);
});

test('it grew in steps, and a bigger piece is never cut in two', () => {
  assert.equal(stages(plan('tower')).length, 1);
  const [one, two, all] = stages(plan('palace'));
  assert.ok(one.length < two.length && two.length < all.length);
  const beams = [0, 1, 2, 3].flatMap((z) => bundle([], 'beam', [3, 0, z], 'white', 12).map((b) => ({ ...b, g: z + 1 })));
  for (const list of stages(beams)) assert.equal(list.length % 4, 0);
});

test('a build he clears keeps its name, heart and photo where it waits', () => {
  let save = { ...shelf.newSave(), world: 'city' };
  save = { ...save, ...shelf.withNew(save, plan('moonrover'), 5) };
  save = { ...save, ...shelf.withNames(save) };
  const [id] = Object.keys(save.items);
  save = { ...save, ...shelf.withExtra(save, id, { heart: true, cover: { a: 1, w: 'moon' } }) };
  const { name } = save.items[id];
  const was = save.items[id];
  save = { ...save, ...shelf.withBlocks(save, []) };
  save = { ...save, ...shelf.withCleared(save, was.blocks, 9, undefined, was) };
  const looks = ({ name: called, heart, cover }) => assert.deepEqual([called, heart, cover], [name, true, { a: 1, w: 'moon' }]);
  looks(Object.entries(save.items).find(([key]) => key.startsWith('gone-'))[1]);
  // Undo brings all of it back.
  save = { ...save, ...shelf.withBlocks(save, was.blocks) };
  save = { ...save, ...shelf.withoutCleared(save, was.blocks) };
  assert.equal(Object.keys(save.items).length, 1);
  looks(Object.values(save.items)[0]);
});
