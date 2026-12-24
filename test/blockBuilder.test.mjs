import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  CHALLENGES, GRID_BIG, GRID_LITTLE, PIECE_TABS, PIECES, pieceCells, stepBlocks,
} from '../src/components/little/games/blocks/blockCatalog.js';
import {
  canPlace, challengeStepState, creationAbilities, morphPlacedBlock, newBlocksSave, paintBlock,
  placeBlock, readBlocks, removeBlock, rotatePlacedBlock, writeBlocks,
} from '../src/components/little/games/blocks/blockStore.js';
import { TELL, tellTime } from '../src/components/little/games/blocks/blockWords.js';

const memory = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};

test('piece footprints rotate cleanly and stay inside grid bounds', () => {
  assert.equal(pieceCells('cube', 0).length, 1);
  assert.equal(pieceCells('beam4', 0).length, 4);
  assert.deepEqual(pieceCells('beam4', 1), [[0, 0, 0], [0, 0, 1], [0, 0, 2], [0, 0, 3]]);
  assert.equal(pieceCells('brick4', 0).length, 4);
  assert.equal(pieceCells('door', 0).length, 2);
});

test('placing, stacking, painting, erasing and collision checks work cleanly', () => {
  let blocks = [];
  blocks = placeBlock(blocks, { id: 'b1', kind: 'brick2', x: 2, y: 0, z: 2, colour: 'red', rot: 0 }, GRID_BIG);
  assert.equal(blocks.length, 1);
  // Overlapping cell is rejected
  assert.equal(canPlace(blocks, { kind: 'cube', x: 3, y: 0, z: 2, colour: 'blue', rot: 0 }, GRID_BIG), false);
  // Stacking on top works
  blocks = placeBlock(blocks, { id: 'b2', kind: 'cube', x: 3, y: 1, z: 2, colour: 'blue', rot: 0 }, GRID_BIG);
  assert.equal(blocks.length, 2);
  // Painting updates colour
  blocks = paintBlock(blocks, 'b2', 'yellow');
  assert.equal(blocks.find((b) => b.id === 'b2').colour, 'yellow');
  // Out of bounds rejected
  assert.equal(canPlace(blocks, { kind: 'beam4', x: 10, y: 0, z: 0, colour: 'cream', rot: 0 }, GRID_BIG), false);
  // Erasing removes cleanly
  blocks = removeBlock(blocks, 'b1');
  assert.equal(blocks.length, 1);
  // Placed block can be rotated and morphed in place!
  blocks = rotatePlacedBlock(blocks, 'b2', GRID_BIG);
  assert.equal(blocks.find((b) => b.id === 'b2').rot, 1);
  blocks = morphPlacedBlock(blocks, 'b2', 'slope', GRID_BIG);
  assert.equal(blocks.find((b) => b.id === 'b2').kind, 'slope');
});

test('every Build Challenge fits both Askia (10x10) and Amari (12x12) boards and completes step by step', () => {
  for (const grid of [GRID_LITTLE, GRID_BIG]) {
    for (const ch of CHALLENGES) {
      let blocks = [];
      for (let i = 0; i < ch.steps.length; i += 1) {
        const ghosts = stepBlocks(ch.id, i, grid);
        assert.ok(ghosts.length > 0, `${ch.id} step ${i}`);
        for (const g of ghosts) {
          const next = placeBlock(blocks, { kind: g.kind, x: g.x, y: g.y, z: g.z, colour: g.colour, rot: g.rot }, grid);
          assert.ok(next, `cannot place ${ch.id} step ${i} ${g.kind} at ${g.x},${g.y},${g.z} on grid ${grid}`);
          blocks = next;
        }
        const st = challengeStepState(blocks, ch.id, i, grid);
        assert.equal(st.stepDone, true, `${ch.id} step ${i} done`);
      }
      const finalState = challengeStepState(blocks, ch.id, ch.steps.length - 1, grid);
      assert.equal(finalState.allDone, true, `${ch.id} complete on grid ${grid}`);
    }
  }
});

test('Test mode detects wheels, flying parts, doors, lights and friends', () => {
  const ab = creationAbilities([
    { kind: 'wheel' },
    { kind: 'propeller' },
    { kind: 'door' },
    { kind: 'lamp' },
    { kind: 'astro' },
  ]);
  assert.deepEqual(ab, { hasWheels: true, hasFly: true, hasDoors: true, hasLights: true, hasFriends: true });
});

test('saved creations stay separate for Amari and Askia and recover from damaged storage', () => {
  const storage = memory();
  const save = newBlocksSave();
  save.slots[0].blocks = [{ id: 'x1', kind: 'cube', x: 4, y: 0, z: 4, colour: 'red', rot: 0 }];
  save.doneChallenges.bridge = true;
  assert.ok(writeBlocks('amari', save, storage));
  assert.deepEqual(readBlocks('amari', storage), save);
  assert.deepEqual(readBlocks('askia', storage), newBlocksSave());
  storage.setItem('amari_blocks_v1', '{broken');
  assert.deepEqual(readBlocks('amari', storage), newBlocksSave());
});

test('every Build Lab button with data-tell has a short word and spoken explanation', () => {
  const src = readFileSync(new URL('../src/components/little/games/blocks/BlockBuilder.jsx', import.meta.url), 'utf8');
  const ids = [...src.matchAll(/data-tell="([a-z]+)"/g)].map(([, id]) => id);
  assert.ok(ids.length >= 10);
  for (const id of [...ids, ...PIECE_TABS.map((t) => t.id)]) {
    assert.ok(TELL[id]?.word && TELL[id]?.line, id);
    assert.ok(tellTime(TELL[id].line) < 8000, id);
  }
  assert.ok(PIECES.length >= 15);
});
