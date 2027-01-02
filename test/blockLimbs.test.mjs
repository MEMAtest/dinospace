// Robots and dinosaurs that he builds from pieces: they walk, fly and can be programmed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Quaternion, Vector3 } from 'three';
import { codable, READY } from '../src/components/games/pip/cadetBuilds.js';
import { PIECE, SHELVES } from '../src/components/little/games/blocks/blockCatalog.js';
import { extent, frontOf } from '../src/components/little/games/blocks/blockLife.js';
import { limbPart, STRIDE } from '../src/components/little/games/blocks/blockLimbs.js';
import { createLife } from '../src/components/little/games/blocks/blockLive.js';
import { groups } from '../src/components/little/games/blocks/blockLogic.js';
import { kindOf, namesFor } from '../src/components/little/games/blocks/blockNames.js';
import { partsOf } from '../src/components/little/games/blocks/blockParts.js';
import { LAB } from '../src/components/little/games/blocks/blockPlans.js';
import { SHAPES } from '../src/components/little/games/blocks/blockShapes.js';

const triangles = (name) => {
  const geo = SHAPES[name](false);
  return (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
};
const plan = (id) => LAB.find((one) => one.id === id).blocks;
const run = (life, seconds) => {
  for (let t = 0; t < seconds; t += 0.05) life.step(0.05);
};
const turned = (blocks, q) =>
  blocks.map((b) => {
    let { x, z } = b;
    for (let i = 0; i < q; i += 1) [x, z] = [-z, x];
    return { ...b, x: x + 5, z: z + 5, r: (b.r + q) % 4 };
  });

test('legs carry what stands on them, and wings lift it', () => {
  for (const id of ['mybot', 'mydino', 'mylongneck'])
    assert.deepEqual(
      groups(plan(id)).map((g) => g.act),
      ['drive'],
      id,
    );
  assert.deepEqual(
    groups(plan('myflyer')).map((g) => g.act),
    ['hover'],
  );
});

test('a robot with two arms still walks the way it looks, whichever way round he built it', () => {
  for (const id of ['mybot', 'mydino', 'mylongneck'])
    for (let q = 0; q < 4; q += 1) {
      const blocks = turned(plan(id), q),
        box = extent(
          blocks,
          blocks.map((_, i) => i),
        );
      assert.equal(frontOf(blocks, box), q, `${id} ${q}`);
    }
});

test('it walks about the board, its legs stride and everything stays in place', () => {
  const blocks = turned(plan('mybot'), 0).map((b) => ({ ...b, x: b.x - 1, z: b.z - 1 })),
    life = createLife(blocks, 12, {});
  run(life, 6);
  const leg = life.motion(0),
    arm = life.motion(2);
  assert.ok(Math.hypot(leg.pose.dx, leg.pose.dz) > 0.5, 'it has gone somewhere');
  assert.ok(Number.isFinite(leg.roll) && leg.roll === arm.roll);
  assert.ok(leg.stride >= 0 && leg.stride <= 1);
});

test('after one square of Code Cadets both feet are under it again', () => {
  for (const how of ['step0', 'step1']) {
    const at = { position: new Vector3(0, 0.1, 0.2), turn: new Quaternion(), scale: new Vector3(1, 1, 1) };
    limbPart(how, at, { roll: -8, stride: 1 }, 0, { x: 0, z: 0 });
    assert.ok(Math.abs(at.position.x) < 1e-9, how);
    limbPart(how, at, { roll: -Math.PI / 2 / STRIDE, stride: 1 }, 0, { x: 0, z: 0 });
    assert.ok(Math.abs(at.position.x) > 0.2, 'half way it is out in front or behind');
  }
});

test('a picture of it stands still, and every limb moves without falling to bits', () => {
  for (const k of ['rhead', 'rarm', 'rclaw', 'rleg', 'dhead', 'dleg', 'dtail', 'dwing'])
    partsOf(k).forEach((part, i) => {
      const [, x, y, z, , , , , how] = part;
      if (!how) return;
      for (const m of [undefined, { time: 0.3 }, { time: 2, roll: 3, stride: 0.5, pop: 0.4 }, { time: 9, stride: 0 }]) {
        const at = { position: new Vector3(x, y, z), turn: new Quaternion(), scale: new Vector3(1, 1, 1) };
        if (!limbPart(how, at, m, i, { x: 1, z: 2 })) return;
        assert.ok(at.position.toArray().every(Number.isFinite), `${k} ${how}`);
        assert.ok(at.position.distanceTo(new Vector3(x, y, z)) < 2.2, `${k} ${how}`);
        if (!m) assert.ok(at.position.distanceTo(new Vector3(x, y, z)) < 1e-9, `${k} ${how} stands still`);
      }
    });
});

test('they have names of their own, a box of their own, and can be programmed', () => {
  assert.equal(kindOf(plan('mybot')), 'creature');
  assert.ok(namesFor({ blocks: plan('mybot'), world: 'meadow' }).some((name) => name.endsWith('Robot')));
  assert.equal(kindOf(plan('mydino')), 'creature');
  assert.ok(SHELVES.some((one) => one.id === 'robots'));
  for (const id of ['mybot', 'mydino', 'mylongneck', 'myflyer']) {
    const made = codable(plan(id));
    assert.equal(made.still, false, id);
    assert.equal(made.blocks.length, plan(id).length, id);
  }
  assert.ok(READY.some((one) => one.id === 'start:robot') && READY.some((one) => one.id === 'start:dino'));
  for (const b of LAB.flatMap((one) => one.blocks)) assert.ok(PIECE[b.k], b.k);
});

test('without a head it still walks the way its legs point, and a head decides when they differ', () => {
  const at = (k, x, y, z, r = 0) => ({ k, x, y, z, r, c: 'red' });
  const way = (blocks) =>
    frontOf(
      blocks,
      extent(
        blocks,
        blocks.map((_, i) => i),
      ),
    );
  for (let r = 0; r < 4; r += 1) {
    assert.equal(way([at('rleg', 1, 0, 1, r), at('block', 1, 1, 1), at('rarm', 1, 1, 0, r), at('rarm', 1, 1, 2, r)]), r);
    assert.equal(way([at('dleg', 1, 0, 1, r), at('dbody', 1, 1, 1, r), at('dplate', 1, 2, 1, r)]), r);
    assert.equal(way([at('rleg', 1, 0, 1), at('rbody', 1, 1, 1), at('rarm', 1, 1, 0), at('rhead', 1, 2, 1, r)]), r);
  }
});

test('no piece is heavier to draw than the big wheel', () => {
  const count = (k) => partsOf(k).reduce((sum, [shape]) => sum + triangles(shape), 0);
  for (const { id, shelf } of Object.values(PIECE).filter((p) => p.limb || ['robots', 'power'].includes(p.shelf)))
    assert.ok(count(id) <= count('tyre'), `${id} ${shelf} ${count(id)}`);
});
