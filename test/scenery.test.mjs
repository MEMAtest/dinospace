// The worlds round the games: landmarks, painted land and rivers. Nothing may stand in his way.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Group } from 'three';
import { LANDMARKS } from '../src/components/shared/scenery/landmarks.js';
import { farFrom, river, smoothWay } from '../src/components/shared/scenery/landPaint.js';
import { questKit } from '../src/components/games/worldquest/questKit.js';
import { PLACES } from '../src/components/games/town/townPlaces.js';
import { LOOP, makeRoad } from '../src/components/games/wildpark/parkModels.js';
import { RIVER, countryAt } from '../src/components/games/wildpark/parkWild.js';
import { placesFor } from '../src/components/games/drawdrive/drawGround.js';
import { ITEMS, LANDS } from '../src/components/games/drawdrive/drawPlan.js';
import { boxOf, clearOf, layOut } from '../src/components/games/drawdrive/drawPath.js';

test('every landmark can be built, stands on the ground and is light enough for a Fire tablet', () => {
  for (const [id, build] of Object.entries(LANDMARKS))
    for (const seed of [0, 1, 2, 3]) {
      const g = new Group();
      build(questKit({ low: true }), g, seed);
      const box = new Box3().setFromObject(g);
      let corners = 0;
      g.traverse((m) => {
        if (!m.isMesh) return;
        const { index, attributes } = m.geometry;
        corners += (index ?? attributes.position).count;
        assert.ok(
          attributes.position.array.every((v) => Number.isFinite(v)),
          id,
        );
      });
      assert.ok(corners > 0 && corners / 3 < 9000, `${id} has ${corners / 3} triangles`);
      assert.ok(id === 'balloon' || (box.min.y > -3.2 && box.min.y < 0.35), `${id} stands at ${box.min.y}`);
      assert.ok(box.max.y > 0.4 && box.max.y < 40, `${id} is ${box.max.y} high`);
    }
});

test('a river is a flat ribbon without gaps', () => {
  const way = smoothWay([
      [0, 0],
      [10, 5],
      [20, 0],
    ]),
    { geometry } = river(way, [1, 2]);
  assert.ok(way.length > 10);
  assert.ok([...geometry.attributes.position.array].every(Number.isFinite));
  assert.ok(geometry.index.array.every((i) => i < geometry.attributes.position.count));
  assert.equal(farFrom([[3, 4]], 0, 0), 5);
});

test('nothing big stands on the town or in its river', () => {
  assert.deepEqual(Object.keys(PLACES).sort(), ['beach', 'blossom', 'meadow', 'snow']);
  for (const [look, place] of Object.entries(PLACES)) {
    for (const [id, x, z] of [...place.marks, ...(place.boats ?? [])]) {
      assert.ok(id in LANDMARKS, id);
      assert.ok(Math.hypot(x, z) > 28 || (look === 'blossom' && id === 'lantern'), `${look}: ${id} is too near`);
      if (!['bridge', 'balloon'].includes(id))
        for (const [way, wide] of place.rivers)
          assert.ok(farFrom(way, x, z) > wide / 2 + 0.5, `${look}: ${id} stands in the water`);
    }
    for (const [way] of place.rivers) assert.ok(farFrom(way, 0, 0) > 26, `${look}: the river runs through the town`);
  }
});

test('the park road and its homes stay clear of the river and of the wild country', () => {
  const road = makeRoad();
  for (let i = 0; i < 120; i += 1) {
    const p = road.spot((i / 120) * road.long, LOOP.out + 6);
    assert.ok(farFrom(RIVER, p.x, p.z) > 5, `the river comes too near at ${Math.round(p.x)}, ${Math.round(p.z)}`);
  }
  assert.equal(countryAt(...RIVER[20]), 'river');
  assert.deepEqual(new Set([countryAt(80, 0), countryAt(-90, 0), countryAt(-20, -50)]), new Set(['savanna', 'jungle', 'meadow']));
});

test('no pond, field or lava lies under a road he draws', () => {
  for (const land of LANDS)
    for (const one of ITEMS.filter(({ strokes }) => strokes?.length)) {
      const lines = layOut(one.strokes, 42),
        places = placesFor(land, lines, boxOf(lines), 7);
      assert.ok(places.length >= 6, `${land} ${one.id} is bare`);
      for (const [x, z, w] of places) assert.ok(clearOf(lines, x, z) > w + 3, `${land} ${one.id}`);
    }
});
