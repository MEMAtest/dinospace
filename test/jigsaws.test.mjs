import assert from 'node:assert/strict';
import test from 'node:test';
import { SIZES, STARS, edgeSigns, isEdge, layoutFor, piecePath, sideOf, snaps, homeOf, trayOrder, trayPieces } from '../src/components/little/games/jigsaw/jigsawShape.js';
import { finishPuzzle, marksFor, newSave, oldDone, openPuzzle, readSave, saveKey, updatePuzzle, writeSave } from '../src/components/little/games/jigsaw/jigsawStore.js';
import { PICTURES, nextPicture } from '../src/components/little/games/jigsaw/pictures.js';
import { JIGSAW_LINES } from '../src/components/little/games/jigsaw/jigsawWords.js';
import { PUZZLE_POP_CHAPTERS } from '../src/data/puzzlePopBatch2.js';
import { commitPlayerReward, rewardClaimToken } from '../src/data/playerRewards.js';

const memory = (seed = {}) => { const data = new Map(Object.entries(seed)); return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) }; };

test('pieces depend only on the picture and size, and neighbours interlock', () => {
  assert.deepEqual(edgeSigns('river-valley', 100), edgeSigns('river-valley', 100));
  assert.notDeepEqual(edgeSigns('river-valley', 100), edgeSigns('moon-camp', 100));
  const signs = edgeSigns('moon-camp', 4);
  // The join under piece 0 is the same curve as the one over piece 2.
  const knob = (path, dy) => (path.match(/-?[\d.]+ -?[\d.]+/g) || []).map((p) => { const [x, y] = p.split(' ').map(Number); return `${x} ${+(y + dy).toFixed(2)}`; });
  const lower = new Set(knob(piecePath(2, 4, 100, 75, signs), 75));
  const shared = knob(piecePath(0, 4, 100, 75, signs), 0).filter((p) => { const y = Number(p.split(' ')[1]); return y > 55 && y < 95; });
  assert.ok(shared.length >= 4 && shared.every((p) => lower.has(p)), shared.join(','));
});

test('every size has a complete shuffled tray, and edges come first when asked', () => {
  for (const count of SIZES) {
    const order = trayOrder(7, count);
    assert.equal(new Set(order).size, count);
    assert.notDeepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(STARS[count] >= 1 && STARS[count] <= 12);
  }
  const edgesOnly = trayPieces(3, 25, [], true);
  assert.equal(edgesOnly.length, 16);
  assert.ok(edgesOnly.every((i) => isEdge(i, 25)));
  assert.equal(trayPieces(3, 25, edgesOnly, true).length, 9);
});

test('pieces snap to their own place only, more generously when there are few', () => {
  for (const count of SIZES) {
    const n = sideOf(count), w = 600 / n, h = 450 / n, home = homeOf(1, count, w, h);
    assert.ok(snaps(1, { x: home.x + 10, y: home.y - 10 }, count, w, h));
    assert.ok(!snaps(1, homeOf(0, count, w, h), count, w, h));
  }
});

test('the board and tray fit every screen without overlapping', () => {
  for (const [w, h] of [[1024, 600], [1280, 800], [600, 1024], [800, 1280], [390, 844]]) for (const count of SIZES) {
    const { board, tray, bar, cell, perPage } = layoutFor(w, h, count);
    for (const box of [board, tray, bar]) assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= w && box.y + box.h <= h, `${w}x${h} ${count}`);
    assert.ok(board.x + board.w <= tray.x || board.y + board.h <= tray.y);
    assert.ok(cell.w >= 56 && cell.h >= 44, `${w}x${h} ${count} cell ${cell.w}x${cell.h}`);
    assert.ok(perPage >= Math.min(4, count), `${w}x${h} ${count} shows ${perPage}`);
  }
});

test('puzzles are saved per child, picture and size, and damage is contained', () => {
  const storage = memory();
  let save = openPuzzle(readSave('askia', false, storage), 'moon-camp', 4, 11);
  assert.equal(save.size, 4);
  save = updatePuzzle(save, 'moon-camp:4', { placed: [2] });
  save = openPuzzle(save, 'moon-camp', 100, 12);
  save = updatePuzzle(save, 'moon-camp:100', { placed: [5, 99], edges: true });
  writeSave('askia', save, storage);
  assert.deepEqual(readSave('askia', false, storage), save);
  assert.deepEqual(readSave('amari', true, storage), newSave(true));
  assert.equal(openPuzzle(save, 'moon-camp', 4, 999).progress['moon-camp:4'].seed, 11, 'reopening resumes');
  assert.deepEqual(marksFor(save, {}, 'moon-camp'), { done: [], going: [4, 100] });

  const done = finishPuzzle(save, 'moon-camp:4');
  assert.deepEqual([done.done['moon-camp'], done.current, Object.keys(done.progress)], [[4], null, ['moon-camp:100']]);

  storage.setItem(saveKey('askia'), JSON.stringify({ ...save, progress: { ...save.progress, 'moon-camp:4': { seed: 1, placed: [9], edges: false } } }));
  assert.deepEqual(Object.keys(readSave('askia', false, storage).progress), ['moon-camp:100']);
  storage.setItem(saveKey('askia'), 'oops');
  assert.deepEqual(readSave('askia', false, storage), newSave(false));
});

test('old Puzzle Pop finishes become shelf marks without touching the old save', () => {
  const raw = JSON.stringify({ version: 1, children: { amari: { completedSceneIds: ['moon-camp', 'hero-city'] } } });
  const storage = memory({ amari_puzzle_pop_batch2_v1: raw });
  assert.deepEqual(oldDone('amari', PUZZLE_POP_CHAPTERS, storage), { 'moon-camp': [9], 'hero-city': [16] });
  assert.deepEqual(oldDone('askia', PUZZLE_POP_CHAPTERS, storage), {});
  assert.equal(storage.data.get('amari_puzzle_pop_batch2_v1'), raw);
});

test('there are 22 pictures and each finished attempt pays once', () => {
  assert.equal(PICTURES.length, 22);
  assert.equal(new Set(PICTURES.map((p) => p.id)).size, 22);
  const all = PICTURES.map((p) => p.id), seen = new Set(Array.from({ length: 600 }, () => nextPicture(all[3]).id));
  assert.equal(seen.size, 21, 'any other picture may be next, but never the same one');
  assert.ok(!seen.has(all[3]));
  assert.equal(nextPicture(all[0], (id) => id !== all[9]).id, all[9], 'one he has not finished comes first');
  assert.notEqual(nextPicture(all[0], () => true).id, all[0]);
  const storage = memory(), token = rewardClaimToken('jigsaws', 'moon-camp-100-12');
  const first = commitPlayerReward('amari', {}, 6, 'jigsaws', storage, { rewardToken: token });
  assert.deepEqual([first.persisted, first.points, first.gamesPlayed.jigsaws], [true, 6, 1]);
  assert.equal(commitPlayerReward('amari', first, 6, 'jigsaws', storage, { rewardToken: token }).points, 6);
});

test('new spoken lines stay few and short', () => {
  assert.ok(JIGSAW_LINES.length <= 12);
  assert.ok(JIGSAW_LINES.every((line) => line.length <= 45), JIGSAW_LINES.join('|'));
});
