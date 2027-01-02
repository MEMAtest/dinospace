import assert from 'node:assert/strict';
import test from 'node:test';
import { COLOUR, GRID, MAX_BUILDS, MAX_HEIGHT, PIECE, PIECES, SHELVES, tileArt, worldArt, WORLDS } from '../src/components/little/games/blocks/blockCatalog.js';
import { canPlace, compare, groups, paintAt, pick, place, removeAt, turnFor } from '../src/components/little/games/blocks/blockLogic.js';
import { centred, CHALLENGES, STARTS } from '../src/components/little/games/blocks/blockPlans.js';
import { currentBlocks, currentId, firstKey, hasRoom, newSave, onShelf, readSave, storageKey, unpack, withBlocks, withCleared, withCopy, withFinished, withNew, withOpen, without, withoutCleared, writeSave } from '../src/components/little/games/blocks/blockStore.js';
import { extent, fly, wanderer } from '../src/components/little/games/blocks/blockLife.js';
import { BLOCK_LINES } from '../src/components/little/games/blocks/blockWords.js';
import { existsSync } from 'node:fs';

const b = (k, x, y, z, c = 'red') => ({ k, x, y, z, c, r: 0 });
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('blocks stack, never overlap and stay on the board', () => {
  let blocks = place([], b('door', 1, 0, 1), 8);
  assert.equal(canPlace(blocks, b('block', 1, 1, 1), 8), false);
  assert.equal(canPlace(blocks, b('block', 8, 0, 1), 8), false);
  assert.equal(canPlace(blocks, b('tree', 0, MAX_HEIGHT - 1, 0), 8), false);
  blocks = place(blocks, b('block', 1, 2, 1), 8);
  assert.equal(blocks.length, 2);
  assert.equal(paintAt(blocks, 1, 'blue')[1].c, 'blue');
  assert.equal(paintAt(blocks, -1, 'blue'), null);
  assert.equal(removeAt(blocks, 0).length, 1);
  assert.equal(removeAt(blocks, -1), null);
});

test('a finger finds the ground, a top and a side', () => {
  assert.deepEqual(pick([], [2.5, 5, 3.5], [0, -1, 0], 8), { index: -1, cell: [2, 0, 3] });
  const one = [b('block', 2, 0, 3)];
  assert.deepEqual(pick(one, [2.5, 5, 3.5], [0, -1, 0], 8), { index: 0, cell: [2, 1, 3] });
  assert.deepEqual(pick(one, [2.5, 0.5, 9], [0, 0, -1], 8), { index: 0, cell: [2, 0, 4] });
  assert.equal(pick([], [20, 5, 3], [0, -1, 0], 8), null);
});

test('roofs lean on their neighbour, or toward the middle', () => {
  assert.equal(turnFor([b('block', 3, 0, 3)], 'roof', 2, 0, 3, 8), 0);
  assert.equal(turnFor([b('block', 3, 0, 3)], 'roof', 4, 0, 3, 8), 2);
  assert.equal(turnFor([], 'roof', 7, 0, 4, 8), 2);
});

test('every ready-made and picture fits both boards with nothing overlapping', () => {
  for (const size of [GRID.little, GRID.big]) {
    for (const blocks of [...STARTS.map((s) => s.make()), ...CHALLENGES.map((c) => c.blocks)]) {
      let built = [];
      for (const block of centred(blocks, size)) {
        const next = place(built, block, size);
        assert.ok(next, `${size}: ${JSON.stringify(block)}`);
        built = next;
      }
    }
  }
});

test('ready-mades come alive the right way', () => {
  const acts = Object.fromEntries(STARTS.map((s) => [s.id, groups(s.make()).map((g) => g.act)]));
  assert.ok(acts.car.includes('drive'));
  assert.ok(acts.rocket.includes('fly'));
  assert.ok(acts.dinosaur.includes('walk'));
  assert.deepEqual([...new Set(acts.house)], ['stay']);
  assert.deepEqual([...new Set(acts.castle)], ['stay']);
});

test('pictures get harder, and a copy counts anywhere and either way round', () => {
  const sizes = CHALLENGES.map((c) => c.blocks.length);
  assert.deepEqual(sizes, [...sizes].sort((a, z) => a - z));
  for (const { blocks } of CHALLENGES) {
    const moved = blocks.map((p) => ({ ...p, x: p.z + 2, z: 6 - p.x }));
    assert.equal(compare(centred(blocks, 10), moved, 10).done, true);
  }
  const target = centred(CHALLENGES[0].blocks, 10);
  const part = compare(target, [b('block', 0, 0, 0, 'red'), b('block', 5, 0, 5, 'green')], 10);
  assert.equal(part.found, 1);
  assert.deepEqual(part.extra, [1]);
  assert.equal(part.missing[0].y, 1);
  assert.equal(part.done, false);
});

test('what he cleared waits among his builds, and never takes their room', () => {
  const made = (n) => [b('block', n, 0, 1), b('block', n, 0, 2), b('block', n, 0, 3)];
  let save = { ...newSave(), ...withNew(newSave(), made(1), 1) };
  for (let n = 1; n <= 5; n += 1) {
    save = { ...save, ...withBlocks(save, made(n), n * 10) };
    save = { ...save, ...withBlocks(save, []) };
    save = { ...save, ...withCleared(save, made(n), n * 10 + 1) };
  }
  assert.equal(currentBlocks(save), undefined, 'the board is empty');
  assert.deepEqual(onShelf(save).map((item) => item.blocks[0].x), [5, 4, 3], 'the last three wait'); // prettier-ignore
  const opened = { ...save, ...withOpen(save, onShelf(save)[0].id, 999) };
  assert.deepEqual(currentBlocks(opened), made(5));
  assert.ok(!currentId(opened).startsWith('gone'), 'it is an ordinary build again');
  assert.equal(onShelf({ ...save, ...withoutCleared(save, made(5)) }).length, 2, 'taken back with Undo');
  assert.deepEqual(withCleared(save, [b('block', 0, 0, 0)]), {}, 'one block is not a build');
  const full = { ...newSave(), items: Object.fromEntries(Array.from({ length: MAX_BUILDS - 1 }, (_, i) => [`b${i}`, { world: 'meadow', at: i, blocks: made(1) }])) };
  assert.ok(hasRoom({ ...full, ...withCleared(full, made(4), 50) }));
});

test('motion stays finite and wanderers stay on the board', () => {
  for (let t = 0; t < 20; t += 0.5) {
    assert.ok(Number.isFinite(fly(t).dy));
    assert.ok(fly(t).dy >= -0.1);
  }
  const roam = wanderer(extent([b('dino', 0, 0, 0)], [0]), new Set(['1,0']), 8, () => 0.99);
  for (let t = 0; t < 60; t += 0.2) {
    const p = roam(t);
    assert.ok(p.dx >= -0.001 && p.dz >= -0.001 && p.dx <= 7.001 && p.dz <= 7.001);
  }
});

test('each child keeps a shelf of builds, and damage is dropped safely', () => {
  const storage = memory();
  let save = { ...newSave(), world: 'moon', night: true, done: ['tower'] };
  save = { ...save, ...withBlocks(save, [b('block', 1, 0, 1)], 10) };
  save = { ...save, ...withNew(save, [b('dome', 2, 0, 2)], 20) };
  assert.deepEqual(onShelf(save).map((item) => item.blocks[0].k), ['dome', 'block']);
  assert.equal(currentBlocks(save)[0].k, 'dome');
  save = { ...save, ...withOpen(save, 'first-moon') };
  assert.equal(currentBlocks(save)[0].k, 'block');
  assert.ok(writeSave('amari', save, storage));
  assert.equal(storageKey('amari'), 'amari_blocks_v2');
  assert.deepEqual(readSave('amari', GRID.big, storage), save);
  assert.deepEqual(readSave('askia', GRID.little, storage), newSave());
  assert.equal(onShelf({ ...save, ...without(save, 'first-moon') }).length, 1);
  assert.equal(onShelf({ ...save, ...withBlocks(save, []) }).length, 1, 'an empty board takes no room');
  for (let i = 0; i < MAX_BUILDS; i += 1) save = { ...save, ...withNew(save, [b('block', 0, 0, 0)], 1000 + i) };
  assert.equal(hasRoom(save), false);
  storage.setItem('askia_blocks_v2', '{broken');
  assert.deepEqual(readSave('askia', 10, storage), newSave());
  assert.equal(unpack([['block', 0, 0, 0, 'red', 0], ['block', 0, 0, 0, 'red', 0], ['__proto__', 1, 0, 0, 'red', 0], ['block', 99, 0, 0, 'red', 0], ['track', 3, 0, 3, 'brown', 0, 99], 7], 8).length, 2);
});

test('a picture he is part-way through is kept, and a finished one joins his shelf', () => {
  const storage = memory();
  let save = { ...newSave(), ...withCopy(newSave(), 'hut', [b('block', 1, 0, 1)]) };
  writeSave('askia', save, storage);
  save = readSave('askia', GRID.little, storage);
  assert.equal(save.copies.hut.length, 1);
  save = { ...save, ...withFinished(save, 'hut', save.copies.hut) };
  assert.deepEqual([Object.keys(save.copies), onShelf(save).map((item) => item.id)], [[], ['copy-hut']]);
  const again = [b('dome', 1, 0, 1)];
  save = { ...save, ...withFinished(save, 'hut', again) };
  save = { ...save, ...withFinished(save, 'hut', again) };
  assert.equal(onShelf(save).length, 2, 'a new one beside the one he changed, and only once');
});

test('builds from before the shelf move across, and the old save is left alone', () => {
  const storage = memory(), old = JSON.stringify({ v: 1, world: 'river', night: true, builds: { river: [['block', 9, 0, 0, 'red', 0]] }, kept: { moon: [['tree', 0, 0, 9, 'green', 0]] }, done: ['hut'], cheered: true });
  storage.setItem(firstKey('amari'), old);
  const save = readSave('amari', GRID.big, storage);
  assert.deepEqual([save.world, save.night, save.done, save.cheered], ['river', true, ['hut'], true]);
  assert.deepEqual(currentBlocks(save), [b('block', 10, 0, 1)]);
  assert.equal(onShelf(save).length, 2);
  writeSave('amari', save, storage);
  assert.equal(storage.getItem(firstKey('amari')), old);
  assert.deepEqual(readSave('amari', GRID.big, storage), save);
});

test('catalogue, art and the line budget', () => {
  assert.ok(PIECES.every((p) => !p.fixed || COLOUR[p.fixed]));
  assert.ok(Object.keys(PIECE).length === PIECES.length);
  for (const w of WORLDS) assert.ok([worldArt(w.id), tileArt(w)].every((path) => existsSync(new URL(`../public${path}`, import.meta.url))));
  assert.ok(PIECES.every((p) => SHELVES.some((s) => s.id === p.shelf)) && SHELVES.every((s) => PIECE[s.show].shelf === s.id));
  assert.ok(BLOCK_LINES.length <= 25 && BLOCK_LINES.join('').length <= 600);
});

test('a car or plane points the way it is going', async () => {
  const { guided, headingTurn, hoverer } = await import('../src/components/little/games/blocks/blockLife.js');
  for (const box of [{ cx: 5, cz: 5, wide: 4, deep: 2 }, { cx: 5, cz: 5, wide: 2, deep: 4 }]) for (let t = 4; t < 14; t += 0.9) {
    const move = hoverer(box, 10); for (let s = 0; s < t; s += 0.02) move(0.02, false);
    const a = move(0.01, false), b = move(0.01, false), way = Math.atan2(b.dz - a.dz, b.dx - a.dx), nose = headingTurn(box, Math.cos(way), Math.sin(way));
    assert.ok(Math.abs(Math.atan2(Math.sin(nose - a.turn), Math.cos(nose - a.turn))) < 0.1, `hover ${t}`);
  }
  // Asked to come down, it lands on the very place it left.
  const down = hoverer({ cx: 3, cz: 3, wide: 2, deep: 1 }, 10); for (let s = 0; s < 9; s += 0.02) down(0.02, false);
  let last = null; for (let s = 0; s < 4; s += 0.02) last = down(0.02, true);
  assert.ok(Math.hypot(last.dx, last.dy, last.dz, last.turn) < 0.01);
  // It goes where it is sent, round a wall that is in the way.
  const wall = (x, z) => x > 6 && x < 7 && z > 3 && z < 7, one = guided({ cx: 3, cz: 5, wide: 2, deep: 1 }, 10, { dx: 0, dy: 0, dz: 0, turn: 0 }, { blocked: wall });
  one.to(9, 5); for (let i = 0; i < 500; i += 1) { one.step(0.016, i * 0.016); const { x, z } = one.at(); assert.equal(wall(x, z), false); }
  const { x, z } = one.at(); assert.ok(Math.hypot(x - 9, z - 5) < 0.4, `${x},${z}`);
});
test('arches line up with the blocks beside them, and old builds still load', async () => {
  const { turnFor } = await import('../src/components/little/games/blocks/blockLogic.js'), at = (x, z) => ({ k: 'block', x, y: 0, z, c: 'red', r: 0 });
  assert.equal(turnFor([at(1, 2), at(3, 2)], 'arch', 2, 0, 2, 8), 0); assert.equal(turnFor([at(2, 1), at(2, 3)], 'arch', 2, 0, 2, 8), 1);
  assert.equal(unpack([['jet', 0, 0, 0, 'white', 0], ['prop', 1, 0, 0, 'white', 0], ['dome', 2, 0, 0, 'blue', 0]], 8).length, 3);
});
