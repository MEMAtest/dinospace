import assert from 'node:assert/strict';
import test from 'node:test';
import { bundle, joined, mates, withMates } from '../src/components/little/games/blocks/blockBundles.js';
import { GRID, PIECES } from '../src/components/little/games/blocks/blockCatalog.js';
import { createHand, laying } from '../src/components/little/games/blocks/blockHand.js';
import { canPlace, compare } from '../src/components/little/games/blocks/blockLogic.js';
import { copied, moved, spun } from '../src/components/little/games/blocks/blockPick.js';
import { newSave, readSave, withBlocks, writeSave } from '../src/components/little/games/blocks/blockStore.js';

const BIG = PIECES.filter((p) => p.cells);
const at = (x, y, z) => ({ index: -1, cell: [x, y, z] });
const state = (blocks, piece, more) => ({ blocks, piece, size: 10, colour: 'purple', hand: null, ...more });

test('a bigger piece finds room in every corner of both boards, and never lies over anything', () => {
  for (const size of [GRID.little, GRID.big])
    for (const { id, cells } of BIG)
      for (const [x, z] of [
        [0, 0],
        [size - 1, 0],
        [0, size - 1],
        [size - 1, size - 1],
        [4, 5],
      ]) {
        const list = bundle([], id, [x, 0, z], 'white', size);
        assert.equal(list.length, cells.length, id);
        assert.ok(
          list.some((b) => b.x === x && b.z === z),
          'it is where he points',
        );
        const board = [];
        for (const b of list) assert.ok(canPlace(board, b, size) && board.push(b));
      }
  const wall = Array.from({ length: 10 }, (_, x) => ({ k: 'block', x, y: 0, z: 1, c: 'red', r: 0 }));
  const beam = bundle(wall, 'beam', [0, 0, 0], 'white', 10);
  assert.ok(beam.every((b) => b.z === 0));
});

test('on top of another one it lies just as that one does', () => {
  const low = bundle([], 'square', [4, 0, 4], 'white', 10),
    spots = (list) => list.map((b) => `${b.x},${b.z}`).sort();
  for (const { x, z } of low) assert.deepEqual(spots(bundle(low, 'square', [x, 1, z], 'blue', 10)), spots(low));
});

test('it is turned, painted, moved, copied and taken off as one', () => {
  let board = { blocks: [], tool: 'add', piece: 'beam', colour: 'purple', hand: null, size: 10, picks: [] };
  const hand = createHand({
    now: () => board,
    change: (blocks) => (board = { ...board, blocks }),
    setPicks: () => {},
    sound: () => {},
    touched: () => {},
  });
  const tap = (hit) => ['down', 'up'].forEach((phase) => hand(phase, hit));
  tap(at(3, 0, 3));
  tap(at(3, 0, 6));
  assert.equal(board.blocks.length, 8);
  assert.equal(new Set(board.blocks.map((b) => b.g)).size, 2);
  board = { ...board, tool: 'paint', colour: 'yellow' };
  tap({ index: 1, cell: [0, 1, 0] });
  assert.equal(board.blocks.filter((b) => b.c === 'yellow').length, 4);
  const round = spun(board.blocks, 0, 10);
  assert.equal(new Set(round.slice(0, 4).map((b) => b.z)).size, 4);
  const mine = withMates(board.blocks, [2]);
  assert.deepEqual(mine, mates(board.blocks, 0));
  assert.ok(
    moved(board.blocks, mine, 1, 0, 10)
      .blocks.slice(0, 4)
      .every((b, i) => b.x === board.blocks[i].x + 1),
  );
  const twice = copied(board.blocks, mine, 10);
  assert.equal(new Set(twice.blocks.map((b) => b.g)).size, 3, 'a copy holds on to itself only');
  board = { ...board, tool: 'off' };
  tap({ index: 5, cell: [0, 1, 0] });
  assert.equal(board.blocks.length, 4);
  tap(at(9, 0, 9)); // beside it: nothing happens
  assert.equal(board.blocks.length, 4);
});

test('turned on the spot: after four turns it stands where it stood, and what is on it comes along', () => {
  for (const { id } of BIG) {
    let blocks = bundle([], id, [5, 0, 5], 'white', 12);
    const from = blocks.map((b) => `${b.x},${b.y},${b.z}`);
    const middle = (list, a) => (Math.min(...list.map((b) => b[a])) + Math.max(...list.map((b) => b[a]))) / 2;
    const first = [middle(blocks, 'x'), middle(blocks, 'z')];
    for (let n = 1; n <= 12; n += 1) {
      blocks = spun(blocks, 0, 12);
      assert.ok(Math.abs(middle(blocks, 'x') - first[0]) <= 0.5 && Math.abs(middle(blocks, 'z') - first[1]) <= 0.5, id);
      if (n % 4 === 0)
        assert.deepEqual(
          blocks.map((b) => `${b.x},${b.y},${b.z}`),
          from,
          id,
        );
    }
  }
  const beam = bundle([], 'beam', [5, 0, 5], 'white', 12),
    end = beam[3],
    tower = [1, 2].map((y) => ({ k: 'block', x: end.x, y, z: end.z, c: 'red', r: 0 }));
  const round = spun([...beam, ...tower], 0, 12);
  for (const b of round.slice(4)) assert.deepEqual([b.x, b.z], [round[3].x, round[3].z]);
});

test('no gaps inside it, gaps between two of them, and it is still whole after a night', () => {
  const one = bundle([], 'square', [2, 0, 2], 'white', 10),
    both = [...one, ...bundle(one, 'square', [4, 0, 2], 'white', 10)];
  assert.deepEqual(
    joined(both).map((b) => b.k),
    ['block.5', 'block.4', 'block.1', 'block', 'block.5', 'block.4', 'block.1', 'block'],
  );
  const kept = {},
    storage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) },
    save = newSave();
  writeSave('amari', { ...save, ...withBlocks(save, both) }, storage);
  const [{ blocks }] = Object.values(readSave('amari', 10, storage).items);
  assert.deepEqual(
    blocks.map((b) => b.g),
    both.map((b) => b.g),
  );
});

test('in a picture it counts as the blocks it is made of', () => {
  const target = [0, 1, 2, 3].map((x) => ({ k: 'block', x, y: 0, z: 0, c: 'purple', r: 0 }));
  const built = laying(state([], 'beam'), at(3, 0, 3));
  assert.equal(compare(target, built, 10).done, true);
});
