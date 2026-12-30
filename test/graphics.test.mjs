import assert from 'node:assert/strict';
import test from 'node:test';
import { calmSharpness, isLightDevice, shadowSize, sharpness } from '../src/components/shared/graphics.js';

test('Fire tablets start light; phones, iPads and laptops do not', () => {
  const fire = 'Mozilla/5.0 (Linux; Android 11; KFTRWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/122.3.1 like Chrome/122.0.6261.119 Safari/537.36';
  assert.equal(isLightDevice({ userAgent: fire, hardwareConcurrency: 8 }), true);
  assert.equal(isLightDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 9; KFMAWI Build/PS7) Chrome/108.0 Safari/537.36' }), true);
  assert.equal(isLightDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0 Mobile Safari/537.36', deviceMemory: 8, hardwareConcurrency: 9 }), false);
  assert.equal(isLightDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 12; SM-T220) Chrome/120.0 Safari/537.36', deviceMemory: 3, hardwareConcurrency: 8 }), true);
  assert.equal(isLightDevice({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1', hardwareConcurrency: 4 }), false);
});

test('a light picture starts at one dot for one dot, and gets sharper when the tablet has shown that it can', () => {
  assert.deepEqual([sharpness(2, 3, false), sharpness(1.6, 1.33, false), sharpness(2, 1.33, true), sharpness(2, 1, true)], [2, 1.33, 1, 1]);
  assert.deepEqual([sharpness(1.75, 1.5, true, 1.25), sharpness(1.75, 1.5, true, null), sharpness(1.75, 1.2, true, 1.5)], [1.25, 1, 1.2]);
  assert.deepEqual([calmSharpness(1.5, true), calmSharpness(2, true), calmSharpness(3, false)], [1.5, 1.5, 2]); // board games and the shop
  assert.deepEqual([shadowSize(2048, true), shadowSize(2048, false)], [1024, 2048]);
});
