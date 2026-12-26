import test from 'node:test';
import assert from 'node:assert/strict';
import { rocketModel } from '../src/components/little/games/rocketModel.js';
import { timings } from '../src/components/little/games/rocketWorkshop.js';

test('every rocket part is a finite 3D shape at every stage', () => {
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ strokeText() {}, fillText() {} }) }) };
  try {
    for (const phase of ['build', ...Object.keys(timings), 'landed']) for (let i = 0; i < 5; i += 1) {
      const model = rocketModel(Array(6).fill(i), phase); model.pose(330, false); model.root.updateMatrixWorld();
      model.root.traverse((obj) => assert.ok(obj.matrixWorld.elements.every(Number.isFinite)));
    }
  } finally { if (original === undefined) delete globalThis.document; else globalThis.document = original; }
});
