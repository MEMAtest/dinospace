import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTS,
  STOPS,
  actsOf,
  at,
  newShow,
  planShow,
  readShow,
  repairs,
  run,
  writeShow,
} from '../src/components/games/carnival/carnivalPlan.js';
import { ACT_MAKERS } from '../src/components/games/carnival/acts/index.js';
import { ASK, DONE } from '../src/components/games/carnival/carnivalWords.js';
import { PATTERN_PROGRESS_KEY, earnPatternBadge, readPatternProgress } from '../src/data/patternAdventureProgress.js';
import { commitPlayerReward, readPlayerRewards, rewardClaimToken } from '../src/data/playerRewards.js';

const shows = Array.from({ length: 80 }, (_, i) => i + 1);
const all = (kind, big) => shows.flatMap((n) => planShow(n, big).filter((act) => act.kind === kind));

test('no carnival has the same act twice and every act comes round soon', () => {
  const line = shows.flatMap((n) => {
    assert.equal(new Set(actsOf(n)).size, STOPS);
    return actsOf(n);
  });
  for (const act of ACTS) {
    const seen = line.flatMap((one, i) => (one === act ? [i] : []));
    seen.forEach((n, i) => assert.ok(n - (seen[i - 1] ?? 0) <= 16, act));
  }
});

for (const big of [false, true])
  test(`every act can be worked out and finished (${big ? 'Amari' : 'Askia'})`, () => {
    for (const act of all('line', big)) {
      // He sees the whole pattern once before the first empty place.
      assert.ok(act.gaps[0] >= act.unit.length, JSON.stringify(act));
      assert.equal(new Set(act.gaps).size, act.gaps.length);
      for (const i of act.gaps) assert.ok(act.waiting.includes(at(act.unit, i)), JSON.stringify(act));
      assert.equal(new Set(act.waiting).size, big ? 4 : 2);
      assert.ok(act.long <= 10);
    }
    for (const act of all('drums', big)) assert.ok(act.beat.every((n) => n < act.drums) && new Set(act.beat).size > 1);
    for (const act of all('paint', big)) {
      assert.ok(act.given >= act.unit.length && act.long > act.given + 1, JSON.stringify(act));
      for (const c of act.unit) assert.ok(act.paints.includes(c));
    }
    for (const act of all('tower', big))
      assert.ok(act.need >= 0 && act.need <= 8 && act.steps.every((n) => n > 0 && n <= 9), JSON.stringify(act));
    for (const act of all('dance', big)) {
      assert.ok(act.given >= act.unit.length && act.given <= 8, JSON.stringify(act));
      for (const m of act.unit) assert.ok(act.moves.includes(m));
    }
    for (const act of all('lights', big)) {
      assert.ok(act.wrong.length >= 1);
      // Only one way to mend it.
      const seen = run(act.unit, act.long).map((id, i) => act.wrong.find((one) => one.i === i)?.colour ?? id);
      assert.deepEqual([...repairs(seen, act.wrong.length)], [run(act.unit, act.long).join()]);
      for (const { i, colour } of act.wrong)
        assert.ok(i >= act.unit.length && i < act.long && colour && colour !== at(act.unit, i));
    }
    for (const act of all('stones', big))
      act.grid.forEach((column, i) => {
        assert.equal(column.filter((s) => s === at(act.unit, i)).length, 1);
        assert.equal(new Set(column).size, big ? 3 : 2);
      });
    for (const act of all('own', big)) assert.equal(new Set(act.friends).size, 6);
  });

test('his place is kept for each child, and a damaged save starts a fresh carnival', () => {
  const kept = new Map(),
    store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  const now = { ...newShow(3), stop: 2, there: true, own: { 1: ['cat', 'cat', 'pig'] } };
  writeShow('amari', now, store);
  assert.deepEqual(readShow('amari', store), now);
  assert.deepEqual(readShow('askia', store), newShow());
  writeShow('amari', { ...now, own: { 1: ['cat'], 9: ['cat', 'cat', 'pig'], 2: 'x' } }, store);
  assert.deepEqual(readShow('amari', store).own, {});
  writeShow('amari', { ...now, stop: 12 }, store);
  assert.deepEqual(readShow('amari', store), newShow(3));
  kept.set('amari_carnival_v1', '{oops');
  assert.deepEqual(readShow('amari', store), newShow());
});

test('a carnival earns the old parade badges after the first, third and sixth time', () => {
  const box = new Map(),
    storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  assert.deepEqual(earnPatternBadge('askia', 1, storage), ['colour-courtyard']);
  assert.deepEqual(earnPatternBadge('askia', 2, storage), []);
  assert.deepEqual(earnPatternBadge('askia', 3, storage), ['festival-friends']);
  assert.deepEqual(earnPatternBadge('askia', 6, storage), ['grand-finale']);
  assert.equal(readPatternProgress('askia', storage).completedChapterIds.length, 3);
  assert.equal(readPatternProgress('amari', storage).completedChapterIds.length, 0);
  // What he won in the days of the quiz stays.
  box.set(`${PATTERN_PROGRESS_KEY}:amari`, JSON.stringify({ version: 2, completedChapterIds: ['colour-courtyard', 'festival-friends'] }));
  assert.deepEqual(earnPatternBadge('amari', 1, storage), []);
  assert.equal(readPatternProgress('amari', storage).completedChapterIds.length, 2);
});

test('every act has a maker, a question and a kind word', () => {
  assert.deepEqual(Object.keys(ACT_MAKERS).sort(), [...ACTS].sort());
  for (const act of ACTS) assert.ok(ASK[act] && DONE[act], act);
});

test('stars for a carnival are kept, once for each carnival', () => {
  const box = new Map(),
    storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) },
    give = (n) =>
      commitPlayerReward('askia', readPlayerRewards('askia', storage), 2, 'pattern', storage, {
        rewardToken: rewardClaimToken('pattern', `carnival-${n}`),
      });
  assert.equal(give(1).persisted, true);
  give(1);
  give(2);
  assert.equal(readPlayerRewards('askia', storage).points, 4);
});
