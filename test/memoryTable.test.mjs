import test from 'node:test';
import assert from 'node:assert/strict';
import { MEMORY_LEVELS } from '../src/data/index.js';
import { completeMemoryRun } from '../src/data/memoryMatchProgress.js';
import { memoryCardIllustration } from '../src/data/memoryMatchContent.js';
import { bestColumns, boardMoves, playLevel, readTable, saveTable, sizesFor, winner } from '../src/components/games/memory/memoryTable.js';

const store = () => { const values = new Map(); return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)) }; };

test('Every table size deals that many different pictures, all with art', () => {
  for (const theme of MEMORY_LEVELS) for (const size of sizesFor(false)) for (let seed = 1; seed < 8; seed++) {
    const level = playLevel(theme, size, seed);
    assert.equal(level.id, theme.id);
    assert.equal(new Set(level.emojis).size, size);
    assert.ok(level.emojis.every((emoji) => memoryCardIllustration(emoji, theme.id)), `${theme.id} ${size}`);
    assert.deepEqual(playLevel(theme, size, seed).emojis, level.emojis, 'the same seed deals the same board');
  }
  assert.equal(playLevel(MEMORY_LEVELS[0], 4, 9), MEMORY_LEVELS[0], 'the theme’s own size keeps the old board');
});

test('A small or big table still earns the theme’s sticker', () => {
  assert.equal(boardMoves(2, 2, 18), 18);
  assert.equal(boardMoves(7, 4, 4), 7);
  assert.equal(boardMoves(5, 4, 8), 10);
  for (const [moves, pairs] of [[2, 2], [30, 12], [3, 3]]) {
    const result = completeMemoryRun('amari', MEMORY_LEVELS, 0, 0, 'forest', boardMoves(moves, pairs, 4), store());
    assert.equal(result.persisted, true);
  }
});

test('Cards fill the table without scrolling, and the table setting is per child', () => {
  for (const [width, height] of [[1260, 700], [1000, 500], [580, 900], [370, 700]]) for (const count of [4, 8, 16, 24, 36]) {
    const { columns, size } = bestColumns(count, width, height);
    assert.ok(columns * size + (columns - 1) * 8 <= width);
    assert.ok(Math.ceil(count / columns) * (size + 8) - 8 <= height);
    assert.ok(size >= 56, `${count} cards at ${width}x${height}: ${size}`);
  }
  const storage = store();
  saveTable('amari', { size: 12, two: true }, storage);
  assert.deepEqual(readTable('amari', false, storage), { size: 12, two: true });
  assert.deepEqual(readTable('askia', true, storage), { size: null, two: false });
  saveTable('askia', { size: 12 }, storage);
  assert.equal(readTable('askia', true, storage).size, null, 'too many pairs for Askia');
  assert.equal(winner({ amari: 2, askia: 3 }), 'askia');
  assert.equal(winner({ amari: 2, askia: 2 }), null);
});
