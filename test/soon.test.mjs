import assert from 'node:assert/strict';
import test from 'node:test';
import { oneSoon } from '../src/data/soon.js';
import { finishMission, newQuest, nextIn } from '../src/components/games/worldquest/questStore.js';
import { missionsIn, PLACE_IDS } from '../src/components/games/worldquest/questPlan.js';
import { MISSIONS, islandsFor, missionsOf } from '../src/components/games/chess/chessPlan.js';
import { makeWall } from '../src/components/little/games/marble/walls.js';
import { readRun } from '../src/components/little/games/marble/marbleStore.js';
import { newLog, nextPlace, MAP } from '../src/components/games/space/spacePlan.js';

test('one of the next few, and the same one every time he looks', () => {
  assert.equal(oneSoon([1, 2, 3], 0), 1);
  assert.equal(oneSoon([], 4), undefined);
  const seen = new Set();
  for (let turn = 1; turn < 60; turn += 1) {
    const one = oneSoon([1, 2, 3, 4, 5], turn);
    assert.equal(oneSoon([1, 2, 3, 4, 5], turn), one);
    seen.add(one);
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3]);
});
test('World Map: every mission comes, the first is the first, and none twice running', () => {
  for (const place of PLACE_IDS) {
    const all = missionsIn(place).map(({ id }) => id),
      order = [];
    let save = newQuest();
    for (let n = 0; n < all.length * 3; n += 1) {
      const id = nextIn(save, place);
      order.push(id);
      save = finishMission(save, id);
    }
    assert.equal(order[0], all[0]);
    assert.equal(new Set(order.slice(0, all.length)).size, all.length, place);
    if (all.length > 1)
      order.slice(all.length).forEach((id, i) => assert.notEqual(id, order[all.length + i - 1], `${place}: twice running`));
  }
});
test('Space: the Moon first, then every planet once', () => {
  const log = newLog(),
    order = [];
  while (order.length < MAP.length) {
    const id = nextPlace(log);
    order.push(id);
    log.done[id] = 1;
    log.trips += 1;
  }
  assert.equal(order[0], 'moon');
  assert.equal(new Set(order).size, MAP.length);
});
test('Chess: the same five missions, in another order, and the easy one of a kind first', () => {
  const orders = new Set();
  for (const id of islandsFor(false).filter((one) => one !== 'castle'))
    for (let luck = 0; luck < 60; luck += 1) {
      const plain = missionsOf(id),
        mixed = missionsOf(id, luck),
        words = (list) => list.map(({ kind, hard }) => kind + hard);
      assert.equal(mixed.length, MISSIONS);
      assert.deepEqual(words(mixed).sort(), words(plain).sort());
      assert.deepEqual([mixed[0], mixed[4]], [plain[0], plain[4]]);
      for (const kind of new Set(mixed.map((one) => one.kind))) {
        const hard = mixed.slice(1, 4).filter((one) => one.kind === kind).map((one) => one.hard); // prettier-ignore
        assert.deepEqual(hard, [...hard].sort());
      }
      if (id === 'rook') orders.add(words(mixed).join());
    }
  assert.equal(orders.size, 6);
});
test('Marble Run: another wall for everybody, and an old wall stays as it was', () => {
  for (const big of [true, false]) {
    const walls = new Set();
    for (let luck = 0; luck < 30; luck += 1) walls.add(JSON.stringify(makeWall(5, big, luck).guide));
    assert.ok(walls.size > 27);
  }
  const old = {
      version: 2,
      wall: 7,
      theme: null,
      parts: [],
      marbles: 1,
      won: false,
      skin: 'swirl',
      own: false,
      start: 2,
      other: [],
    },
    read = (value) => readRun('amari', true, { getItem: () => JSON.stringify(value) });
  assert.equal(read(old).luck, 0);
  assert.equal(read({ ...old, luck: 44 }).luck, 44);
  assert.equal(read({ ...old, luck: 'x' }).luck, 0);
});
