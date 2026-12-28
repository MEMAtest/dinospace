import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARS,
  ITEMS,
  LIMIT,
  emptyDraw,
  finishDraw,
  mendDraw,
  nextUp,
  orderFor,
  pageItems,
  readDraw,
  writeDraw,
} from '../src/components/games/drawdrive/drawPlan.js';
import { advance, layOut, makeTrip, reached, sample, smoothLine } from '../src/components/games/drawdrive/drawPath.js';
import { DRAW_LINES } from '../src/components/games/drawdrive/drawWords.js';
import { tileFor } from '../src/data/journeys.js';
import { commitPlayerReward, rewardClaimToken } from '../src/data/playerRewards.js';

const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), map };
};

test('there are roads, shapes, every letter big and small, every number and both names', () => {
  const ids = ITEMS.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const one of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') assert.ok(ids.includes(one), one);
  for (const one of ['road', 'circle', 'triangle', 'word-amari', 'word-askia']) assert.ok(ids.includes(one), one);
  for (const item of ITEMS) assert.ok(DRAW_LINES.includes(item.line), item.id);
});

test('every road can be built by following it, and then driven from one end to the other', () => {
  for (const item of ITEMS) {
    const strokes = layOut(item.strokes, 60);
    for (const stroke of strokes) {
      const points = sample(stroke, 0.5);
      let cursor = 0;
      for (const finger of points) cursor = advance(points, cursor, finger, 5, 0.5);
      assert.ok(reached(points, cursor, 5, 0.5), `${item.id} ${cursor}/${points.length}`);
    }
    const trip = makeTrip(strokes);
    let last = trip.spot(0);
    for (let s = 0; s <= trip.long; s += 0.4) {
      const now = trip.spot(s);
      assert.ok([now.x, now.y, now.z].every(Number.isFinite), item.id);
      // The car never leaps from one place to another.
      assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < 1, `${item.id} at ${s}`);
      last = now;
    }
    const end = strokes.at(-1).at(-1),
      over = trip.spot(trip.long + 5);
    assert.ok(Math.hypot(over.x - end[0], over.z - end[1]) < 0.01, item.id);
  }
});

test('a finger away from the road, or at the far side of a loop, builds nothing', () => {
  const [circle] = layOut(ITEMS.find(({ id }) => id === 'circle').strokes, 60),
    points = sample(circle, 0.5);
  assert.equal(advance(points, 0, [0, 0], 5, 0.5), 0);
  assert.equal(advance(points, 0, points[Math.floor(points.length / 2)], 5, 0.5), 0);
  assert.equal(advance(points, 60, points[20], 4, 0.5), 60, 'going back keeps the place');
});

test('both begin with a plain road, and everything comes round once before anything comes twice', () => {
  for (const [who, little] of [
    ['amari', false],
    ['askia', true],
  ]) {
    const order = orderFor(who, little);
    assert.equal(order[0], 'road');
    assert.equal(new Set(order).size, order.length);
    assert.ok(order.includes(`word-${who}`) && !order.includes(who === 'amari' ? 'word-askia' : 'word-amari'));
    let save = emptyDraw();
    const seen = [];
    for (let i = 0; i < order.length; i += 1) {
      const id = nextUp(save, who, little);
      seen.push(id);
      save = finishDraw(save, id);
    }
    assert.deepEqual([...seen].sort(), [...order].sort(), who);
  }
  assert.deepEqual(
    pageItems('word', 'askia', true).map(({ id }) => id),
    ['word-askia'],
  );
});

test('a road of his own keeps its place in the order, and wobbles are rounded', () => {
  const save = finishDraw({ ...emptyDraw(), at: 'heart' }, 'own');
  assert.equal(save.at, 'heart');
  assert.deepEqual([save.trips, save.done], [1, {}]);
  const line = smoothLine([
    [0, 0],
    [0.1, 0],
    [2, 2],
    [4, -2],
    [6, 2],
    [8, 0],
  ]);
  assert.deepEqual(
    [line[0], line.at(-1)],
    [
      [0, 0],
      [8, 0],
    ],
  );
  assert.ok(line.every(([, z]) => Math.abs(z) < 1.5));
});

test('what he traced in Big Tracing comes with him, and that save is never touched', () => {
  const storage = memory(),
    old = '{"v":1,"at":"S","done":{"A":2,"circle":1,"nope":4}}';
  storage.setItem('askia_bigtrace_v1', old);
  const save = readDraw('askia', storage);
  assert.deepEqual(save.done, { circle: 1, A: 2 });
  writeDraw('askia', finishDraw(save, 'S'), storage);
  assert.equal(readDraw('askia', storage).done.S, 1);
  assert.equal(storage.getItem('askia_bigtrace_v1'), old);
  assert.deepEqual(readDraw('amari', storage), emptyDraw());
});

test('a damaged save never breaks the game', () => {
  const storage = memory();
  for (const bad of ['', 'x', '[]', '{"v":9}', 'null']) {
    storage.setItem('amari_draw_drive_v1', bad);
    assert.deepEqual(readDraw('amari', storage), emptyDraw());
  }
  const mended = mendDraw({
    v: 1,
    at: '??',
    done: { a: -1, b: 2, zz: 3 },
    car: 'boat',
    trips: 'x',
    own: [
      [[0, 0]],
      [
        [0, 0],
        [1, 'y'],
      ],
      [
        [0, 0],
        [3, 3],
      ],
    ],
  });
  assert.deepEqual(mended, {
    ...emptyDraw(),
    done: { b: 2 },
    own: [
      [
        [0, 0],
        [3, 3],
      ],
    ],
  });
  assert.equal(
    mendDraw({
      ...emptyDraw(),
      own: Array(30).fill([
        [0, 0],
        [3, 3],
      ]),
    }).own.length,
    LIMIT,
  );
  assert.ok(CARS.includes(mended.car));
});

test('the three old tracing games lead here, and a drive is paid for once', () => {
  for (const id of ['trace', 'jet', 'bigtrace']) assert.equal(tileFor(id), 'bigtrace');
  const storage = memory(),
    token = rewardClaimToken('bigtrace', 'road-2'),
    first = commitPlayerReward('amari', {}, 1, 'bigtrace', storage, { rewardToken: token });
  assert.equal(first.persisted, true);
  assert.equal(first.gamesPlayed.bigtrace, 1);
});

test('what he has begun, and a very long road of his own, are there when he comes back', () => {
  const storage = memory(),
    long = Array.from({ length: 800 }, (_, i) => [Math.sin(i / 20) * 20, Math.cos(i / 20) * 20]);
  writeDraw('askia', { ...emptyDraw(), now: { id: 'K', lines: 1 }, own: Array(12).fill(long) }, storage);
  const save = readDraw('askia', storage);
  assert.deepEqual(save.now, { id: 'K', lines: 1 });
  assert.equal(save.own.length, 12);
  assert.equal(save.own[0].length, 800);
  assert.equal(finishDraw(save, 'K').now, null);
  assert.equal(mendDraw({ ...emptyDraw(), now: { id: 'nothing', lines: 3 } }).now, null);
  assert.equal(
    mendDraw({ ...emptyDraw(), now: { id: 'K', lines: 99 } }).now.lines,
    ITEMS.find(({ id }) => id === 'K').strokes.length,
  );
});
