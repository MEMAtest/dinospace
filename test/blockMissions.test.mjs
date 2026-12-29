import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GRID,
  kitOf,
  PIECE,
  PIECES,
  SHELVES,
  shelvesIn,
  WORLD,
  WORLDS,
} from '../src/components/little/games/blocks/blockCatalog.js';
import { eagerFor, happens, isLive } from '../src/components/little/games/blocks/blockGoals.js';
import { KIT_PIECES, KITS } from '../src/components/little/games/blocks/blockKits.js';
import { createLife } from '../src/components/little/games/blocks/blockLive.js';
import { landing } from '../src/components/little/games/blocks/blockHand.js';
import { groups, pick, place } from '../src/components/little/games/blocks/blockLogic.js';
import { keepsScene, laidOut, MISSIONS, pictureOf, standing } from '../src/components/little/games/blocks/blockMissions.js';
import { partsOf } from '../src/components/little/games/blocks/blockParts.js';
import { SHAPES } from '../src/components/little/games/blocks/blockShapes.js';
import { STARTS } from '../src/components/little/games/blocks/blockPlans.js';
import { createWays } from '../src/components/little/games/blocks/blockWays.js';
import { MISSION_LINES } from '../src/components/little/games/blocks/blockWords.js';

const b = (k, x, y, z, c = 'red', r = 0) => ({ k, x, y, z, c, r });
const dice = (seed) => {
  let s = seed * 7919;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const build = (list, size) => list.reduce((all, one) => place(all, one, size) ?? assert.fail(JSON.stringify(one)), []);
function plays(mission, list, size, seed, seconds) {
  const life = createLife(list, size, { random: dice(seed), eager: eagerFor(mission.goal, list) });
  let pressed = false;
  for (let t = 0; t < seconds; t += 0.03) {
    life.step(0.03);
    if (happens(mission.goal, list, life)) return true;
    // He presses the button, or the cannon, himself.
    if (mission.goal.do === 'pop' && t > 1 && !pressed) {
      pressed = true;
      const i = list.findIndex((o) => o.k === 'switch' || o.k === 'cannon');
      if (i >= 0) life.press(i);
    }
  }
  return false;
}

test('every mission can be done, on both boards, and never does itself', () => {
  for (const size of [GRID.little, GRID.big]) {
    for (const one of MISSIONS) {
      const mission = laidOut(one, size),
        name = `${one.id} on ${size}`;
      const scene = build(mission.scene, size),
        all = build([...mission.scene, ...mission.plan], size);
      const before = standing(mission, scene, size),
        after = standing(mission, all, size);
      assert.equal(before.done, false, name);
      assert.equal(before.missing.length, mission.plan.length, name);
      assert.equal(after.missing.length, 0, name);
      if (isLive(mission.goal)) {
        assert.equal(after.done, false, `${name} has to come alive first`);
        for (const seed of [1, 2, 3]) assert.ok(plays(mission, all, size, seed, 30), `${name}, dice ${seed}`);
        assert.equal(plays(mission, scene, size, 1, 15), false, `${name} did itself`);
      } else assert.equal(after.done, true, name);
      assert.ok(keepsScene(mission, all) && !keepsScene(mission, all.slice(1)), name);
    }
  }
});

test('missions can be done another way', () => {
  const find = (id) =>
    laidOut(
      MISSIONS.find((m) => m.id === id),
      10,
    );
  const king = find('king');
  const fences = king.plan.map((o) => ({ ...o, k: 'fence' }));
  assert.ok(standing(king, build([...king.scene, ...fences], 10), 10).done, 'a fence keeps a dragon out too');
  assert.equal(
    standing(king, build([...king.scene, ...fences.filter((_, i) => i !== 1)], 10), 10).done,
    false,
    'not with a hole in it',
  );
  assert.ok(standing(king, build([...king.scene, ...fences.slice(1)], 10), 10).done, 'nobody fits through a corner');
  const boat = find('boat');
  assert.ok(plays(boat, build([...boat.scene, b('boat', 4, 0, 3)], 10), 10, 1, 30), 'a boat from the shelf');
  assert.ok(plays(boat, build([...boat.scene, b('hull', 4, 0, 3), b('hull', 5, 0, 3)], 10), 10, 1, 30), 'or two bricks');
  const fly = find('fly');
  assert.ok(plays(fly, build([...fly.scene, b('ufo', 4, 0, 4)], 10), 10, 1, 10));
  const light = find('light');
  assert.ok(
    standing(light, build([...light.scene, b('block', 5, 0, 1), b('beacon', 5, 1, 1)], 10), 10).done,
    'a lighthouse on a brick',
  );
  const five = find('gifts');
  const some = [[1, 0], [2, 0], [3, 0]].map(([x, z]) => b('gift', x, 0, z)); // prettier-ignore
  assert.deepEqual(standing(five, build([...five.scene, ...some], 10), 10).found, 3);
});

test('each mission is spoken, has a picture and opens a box of bricks', () => {
  assert.equal(new Set(MISSIONS.map((m) => m.id)).size, MISSIONS.length);
  assert.deepEqual(Object.keys(MISSION_LINES).sort(), MISSIONS.map((m) => m.id).sort());
  for (const m of MISSIONS) {
    assert.ok(m.say.length <= 50 && WORLD[m.world] && SHELVES.some((s) => s.id === m.shelf), m.id);
    assert.ok(pictureOf(m).length > 1, m.id);
  }
});

test('the boxes: every brick can be drawn, and its box comes first in its own place', () => {
  for (const piece of KIT_PIECES) {
    const parts = partsOf(piece.id);
    assert.ok(piece.id === 'block' || parts !== partsOf('block'), piece.id);
    for (const part of parts) {
      assert.ok(SHAPES[part[0]], `${piece.id}: ${part[0]}`);
      assert.ok(part.slice(1, 7).every(Number.isFinite) && part.slice(4, 7).every((v) => v > 0), piece.id);
    }
  }
  assert.equal(new Set(PIECES.map((p) => p.id)).size, PIECES.length);
  for (const kit of KITS) {
    assert.equal(kitOf(kit.world), kit.id);
    assert.equal(shelvesIn(kit.world)[0].id, kit.id);
    assert.ok(
      STARTS.some((s) => s.world === kit.world),
      `${kit.id} has something ready-made`,
    );
  }
  for (const { id } of WORLDS) assert.equal(shelvesIn(id).length, SHELVES.length);
});

test('what stands on a turner goes round, and nothing else does', () => {
  const list = [
    b('spin', 4, 0, 4),
    b('block', 4, 1, 4),
    b('block', 5, 1, 4),
    b('panda', 5, 2, 4),
    b('block', 4, 0, 6),
    b('block', 5, 0, 6),
  ];
  const found = groups(list);
  const round = found.find((g) => g.act === 'turn');
  assert.deepEqual([...round.list].sort(), [1, 2, 3]);
  assert.equal(found.find((g) => g.list.includes(4)).act, 'stay');
  // On something that drives, it all goes along.
  const cart = [b('wheel', 3, 0, 4), b('block', 4, 0, 4), b('spin', 4, 1, 4), b('block', 4, 2, 4)];
  const [one, ...rest] = groups(cart);
  assert.deepEqual([one.act, [...one.list].sort(), rest.length], ['drive', [0, 1, 2, 3], 0]);
  const life = createLife(list, 10, { random: dice(1) });
  for (let t = 0; t < 3; t += 0.03) life.step(0.03);
  assert.ok(life.motion(1).pose.turn > 0.5);
  assert.equal(life.motion(4)?.pose, undefined);
});

test('a dragon cannot open a gate, but a knight can', () => {
  const wall = Array.from({ length: 10 }, (_, x) => b(x === 4 ? 'gate' : 'battle', x, 0, 5));
  const ways = createWays(wall, 10);
  assert.ok(ways.from(4, 8).cost(4, 2) > 0);
  assert.equal(ways.from(4, 8, false, new Set(), true).cost(4, 2), undefined);
  assert.ok(PIECE.dragon.wild && PIECE.trex.wild && !PIECE.knight.wild);
});

test('a cannon, a chest, an egg and a volcano do something for a moment when pressed', () => {
  const list = ['cannon', 'chest', 'egg', 'volcano'].map((k, i) => b(k, i * 2, 0, 0));
  list.push(b('switch', 7, 0, 0));
  const life = createLife(list, 10, { random: dice(1) });
  const run = (s) => {
    for (let t = 0; t < s; t += 0.03) life.step(0.03);
  };
  run(0.3);
  for (const i of [0, 1, 2]) {
    assert.equal(life.motion(i).pop, undefined);
    life.press(i);
  }
  assert.deepEqual(life.press(4).list, [3], 'a button works the volcano beside it');
  run(1);
  for (const i of [0, 1, 2, 3]) assert.ok(life.motion(i).pop > 0.9);
  run(4);
  for (const i of [0, 1, 2, 3]) assert.equal(life.motion(i).pop, undefined);
});

test('pointing into a hole of the globe mends it, and never builds inside', () => {
  const mission = laidOut(
    MISSIONS.find((m) => m.id === 'world'),
    12,
  );
  const spots = mission.goal.cells;
  let blocks = build(mission.scene, 12);
  // Looking down at it from the front, always at the middle of the hole.
  const middle = [0, 1, 2].map((i) => spots.reduce((sum, at) => sum + at[i] + 0.5, 0) / spots.length);
  const origin = [middle[0] + 8, middle[1] + 9, middle[2] + 14];
  const dir = middle.map((v, i) => v - origin[i]);
  for (let n = 0; n < spots.length; n += 1) {
    const gaps = spots.filter(([x, y, z]) => !blocks.some((o) => o.x === x && o.y === y && o.z === z));
    const aim = gaps[Math.floor(gaps.length / 2)];
    const to = n % 2 ? dir : aim.map((v, i) => v + 0.5 - origin[i]);
    const hit = pick(blocks, origin, to, 12);
    const b = landing({ blocks, size: 12, piece: 'block', colour: 'pink', gaps }, hit, { origin, dir: to });
    assert.ok(gaps.some((at) => at.join() === [b.x, b.y, b.z].join()) || n % 2, JSON.stringify(b));
    if (gaps.some((at) => at.join() === [b.x, b.y, b.z].join())) blocks = [...blocks, b];
  }
  assert.ok(standing(mission, blocks, 12).found >= 5);
});

test('the bulb: a tap near what it shows puts it exactly there', () => {
  const blocks = [b('block', 5, 0, 5), b('block', 6, 0, 5)];
  const shown = b('block', 5, 1, 5, 'blue', 0);
  const origin = [9, 9, 14];
  const line = { origin, dir: [5.5 - 9, 1.1 - 9, 6.1 - 14] };
  const state = { blocks, size: 12, piece: 'block', colour: 'blue' };
  assert.deepEqual(landing({ ...state, shown }, pick(blocks, origin, line.dir, 12), line), shown);
  assert.notDeepEqual(landing({ ...state, shown, piece: 'roof' }, pick(blocks, origin, line.dir, 12), line), shown);
});

test('the bulb finds what is in the way, but lets him do it in his own way', () => {
  const find = (id) =>
    laidOut(
      MISSIONS.find((m) => m.id === id),
      12,
    );
  for (const id of ['cannon', 'rocket']) {
    const m = find(id);
    const spot = m.plan.find((o) => o.k === (id === 'cannon' ? 'cannon' : 'jet'));
    const blocks = build([...m.scene, b('block', spot.x, spot.y, spot.z)], 12);
    assert.deepEqual(standing(m, blocks, 12).extra, [blocks.length - 1], id);
  }
  const king = find('king');
  const own = build([...king.scene, { ...king.plan[0], k: 'fence' }], 12);
  assert.deepEqual(standing(king, own, 12).extra, []);
  const pirate = find('pirate');
  const pier = build([...pirate.scene, ...pirate.plan, b('hull', 4, 0, 6)], 12);
  assert.deepEqual([standing(pirate, pier, 12).extra, standing(pirate, pier, 12).spare], [[], [pier.length - 1]]);
  for (const m of MISSIONS.map((one) => laidOut(one, 12))) {
    const all = standing(m, build([...m.scene, ...m.plan], 12), 12);
    assert.deepEqual([all.extra, all.spare], [[], []], m.id);
  }
});
