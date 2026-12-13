import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Scene } from 'three';
import { buildTerrain, square } from '../src/rehearsal/pipTerrain.js';
import { ROUTES, WORLDS } from '../src/rehearsal/pipAdventure.js';

for (const [index, route] of ROUTES.entries()) {
  const world = Math.floor(index / 3);
  test(
    WORLDS[world].title + ' mission ' + (index + 1) + ' builds solid terrain and releases GPU resources',
    () => {
      const scene = new Scene();
      const terrain = buildTerrain(scene, world, route);
      const resources = new Set();
      const cells = new Set();
      const transform = new Matrix4();
      scene.traverse((node) => {
        if (!node.isMesh) return;
        assert.ok(node.isInstancedMesh);
        for (const resource of [node, node.geometry, node.material]) {
          if (resources.has(resource)) continue;
          resources.add(resource);
          resource.addEventListener('dispose', () => resources.delete(resource));
        }
        for (let i = 0; i < node.count; i++) {
          node.getMatrixAt(i, transform);
          assert.ok(transform.determinant() > 0);
          if (node.geometry.type !== 'RoundedBoxGeometry') continue;
          const [x, y, z] = transform.elements.slice(12);
          if (Math.abs(y + transform.elements[5] / 2) < 0.001)
            cells.add([x, z].map((n) => n.toFixed(3)).join(','));
        }
      });
      assert.equal(cells.size, 25);
      for (let n = 0; n < 25; n++)
        assert.ok(
          cells.has(
            square(n)
              .map((v) => v.toFixed(3))
              .join(','),
          ),
        );
      assert.ok(terrain.goal.children.length);
      assert.equal(!!terrain.pickup.children.length, route.item != null);
      assert.equal(!!terrain.gate.children.length, route.gate != null);
      terrain.dispose();
      assert.equal(resources.size, 0);
    },
  );
}
