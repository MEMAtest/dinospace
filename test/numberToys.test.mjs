import test from 'node:test';
import assert from 'node:assert/strict';
import { slots, surveySize, surveyModel } from '../src/components/games/numberToys.js';
import { createCountTheStarsRun } from '../src/data/countTheStarsBatch3.js';

test('Every quantity fits each separate, joined and bond tray without overlap', () => {
  for (const [w, h] of [
    [4.85, 4.38],
    [10, 5.5],
    [4.85, 2.42],
    [9, 2.65],
  ])
    for (let n = 0; n <= 20; n++) {
      const points = slots(n, w, h);
      assert.equal(points.length, n);
      points.forEach(([x, y, r], i) => {
        assert.ok(Math.abs(x) + r <= w / 2 && Math.abs(y) + r <= h / 2);
        for (const [a, b] of points.slice(i + 1)) assert.ok(Math.hypot(a - x, b - y) >= 2 * r);
      });
    }
});
test('Survey taps match the projected 3D centres, with all toys inside the board', () => {
  for (let chapter = 0; chapter < 3; chapter++)
    for (let seed = 1; seed <= 12; seed++) {
      for (const round of createCountTheStarsRun(chapter, seed).rounds) {
        const radius = surveySize(round.objects);
        const scene = surveyModel(round, [round.objects[0].id]);
        assert.equal(scene.pose(0, true), false);
        assert.equal(scene.group.children.length, round.objects.length);
        scene.group.children.forEach(({ position: p }, i) => {
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) + radius <= 5.0001);
          assert.equal(p.x, (round.objects[i].x - 50) / 10);
          assert.equal(p.y, (50 - round.objects[i].y) / 10);
        });
      }
    }
});

test('Collecting and recounting update the same 3D objects and restore their rings', () => {
  const round = createCountTheStarsRun(2, 928).rounds[0];
  const scene = surveyModel(round);
  const holders = [...scene.group.children];
  const visible = () => holders.filter((holder) => holder.children.at(-1).visible).length;
  const picked = round.objects.slice(0, 3).map((o) => o.id);
  scene.pose(0, true, 1, picked);
  assert.equal(visible(), picked.length);
  scene.pose(0, true, 1, []);
  assert.equal(visible(), 0);
  holders.forEach((holder, i) => assert.equal(scene.group.children[i], holder));
});
