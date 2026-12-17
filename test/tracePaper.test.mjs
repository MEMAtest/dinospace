import test from 'node:test';
import assert from 'node:assert/strict';
import { paperStrokes, restorePaper } from '../src/data/tracePaper.js';
import {
  advanceTraceSegment,
  makeLetterTraceRun,
  traceToleranceForSize,
  isTraceDotStroke,
} from '../src/data/letterTraceLearning.js';

test('each letter fills a paper axis with its start and finish in reach, including landscape', () => {
  for (const [width, height] of [
    [320, 417],
    [390, 693],
    [820, 1027],
    [1440, 747],
    [844, 273],
  ]) {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz') {
      const strokes = paperStrokes(ch, width, height);
      const margins = strokes.flat().map(({ x, y }) => Math.min(x, width - x, y, height - y));
      assert.ok(Math.min(...margins) >= 31.99 && Math.min(...margins) <= 62.01, ch);
      for (const path of strokes) {
        if (isTraceDotStroke(path)) continue;
        let cursor = 0;
        for (let i = 1; i < path.length; i++) {
          const step = advanceTraceSegment(
            path,
            path[i - 1],
            path[i],
            cursor,
            traceToleranceForSize(width, height, 2),
          );
          assert.ok(step.accepted, ch);
          cursor = step.cursor;
        }
        assert.equal(cursor, path.length - 1, ch);
      }
    }
  }
});

test('standalone stems start at the top, and i and j end with a tap', () => {
  for (const ch of 'BDFHKLPRbhklmnpr') {
    const [stem] = paperStrokes(ch, 390, 693);
    assert.ok(stem[0].y < stem.at(-1).y, ch);
  }
  for (const ch of 'ij') assert.ok(isTraceDotStroke(paperStrokes(ch, 390, 693).at(-1)));
});

function bookmark(level = 0) {
  const seed = 1234,
    recent = ['a', 't'];
  const { rounds } = makeLetterTraceRun({ level, seed, recentLetters: recent });
  const order = rounds.map((row) => row.requested).join('');
  return { level, seed, recent, index: 2, completed: 0, order, wordStep: false };
}

test('resume keeps original order and assistance, rejects stale, locked and damaged bookmarks', () => {
  const saved = { ...bookmark(), assisted: true, keyboard: true, hintCount: 1 };
  const progress = { unlocked: 0, recentByLevel: { 0: ['p'] } };
  const result = restorePaper(saved, progress);
  assert.equal(result.index, 2);
  assert.equal(result.run.rounds[2].requested, saved.order[2]);
  assert.ok(result.assisted && result.keyboard && result.hintCount === 1);
  for (const change of [
    { order: '' },
    { completed: -1 },
    { index: 8 },
    { wordStep: true },
    { recent: [null] },
    { completed: 8 },
    { seed: -1 },
    bookmark(1),
  ]) {
    assert.equal(restorePaper({ ...saved, ...change }, progress), null);
  }
  assert.equal(restorePaper(saved, progress, ['s', 'a']), null);
});

test('resume the word hunt only after tracing every stroke in the third chapter', () => {
  const saved = bookmark(2),
    progress = { unlocked: 2 };
  const count = paperStrokes(saved.order[2], 390, 693).length;
  const ready = { ...saved, wordStep: true, completed: count };
  assert.equal(restorePaper(ready, progress).wordStep, true);
  assert.equal(restorePaper({ ...ready, completed: count - 1 }, progress), null);
  assert.equal(restorePaper({ ...ready, wordStep: false }, progress), null);
});
