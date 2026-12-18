import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { spot, trayShape, trayTop, toggleSnack, feedingPose } from '../src/components/games/monsterFeast.js';

test('Toys and touch targets fit below the monster, including an incomplete row', () => {
  for (let n = 1; n <= 10; n++) {
    const { rows, cols } = trayShape(n);
    const coords = Array.from({ length: n }, (_, i) => spot(i, n));
    for (const [i, p] of coords.entries()) {
      assert.ok(p.x >= 0.5 / cols - 1e-6 && p.x <= 1 - 0.5 / cols + 1e-6);
      assert.ok(p.y >= trayTop && p.y <= 1 - (0.5 * (1 - trayTop)) / rows + 1e-6);
      assert.ok(
        !coords
          .slice(0, i)
          .some((q) => Math.abs(q.x - p.x) < 0.999 / cols && Math.abs(q.y - p.y) < (0.999 * (1 - trayTop)) / rows),
      );
    }
  }
});

test('Removing an earlier toy preserves the order of later ones', () => {
  const old = [8, 3, 0];
  const rest = toggleSnack(old, 3);
  assert.deepEqual(rest, [8, 0]);
  assert.deepEqual(toggleSnack(rest, 3), [8, 0, 3]);
  assert.deepEqual(old, [8, 3, 0]);
});

test('A toy follows the hand, flies away on release and stays gone on a still frame', () => {
  const make = () => new Group();
  const scene = {
    w: 10,
    h: 12,
    items: [make(), make()],
    buddy: make(),
    arms: [make(), make()],
    face: make(),
    eyes: [make(), make()],
  };
  const drag = { index: 1, x: 0.4, y: 0.2 };
  feedingPose(scene, { marked: [], drag }, 0);
  assert.ok(Math.abs(scene.items[1].position.x + 1) < 1e-6);
  const result = { marked: [1], flight: { index: 1, from: drag } };
  assert.equal(feedingPose(scene, result, 0.5), true);
  assert.equal(scene.items[1].visible, true);
  assert.equal(feedingPose(scene, result, 1), false);
  assert.equal(scene.items[1].visible, false);
  assert.equal(scene.items[0].visible, true);
  feedingPose(scene, { marked: [] }, 1);
  assert.equal(scene.items[1].visible, true);
});
