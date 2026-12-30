import assert from 'node:assert/strict';
import test from 'node:test';
import { bestFit } from '../src/components/home/cardFit.js';

const SCREENS = [
  [762, 860],
  [1240, 330],
  [1200, 520],
  [350, 430],
  [700, 200],
  [1180, 280],
];

test('home cards are never stretched, and always fit across', () => {
  for (const [width, height] of SCREENS)
    for (let count = 1; count <= 12; count += 1) {
      const fit = bestFit({ count, width, height, gap: 14 });
      const shape = fit.width / fit.height;
      assert.ok(shape >= 0.8 && shape <= 1.32, `${count} cards in ${width}x${height}: ${shape.toFixed(2)}`);
      assert.ok(fit.width * fit.columns + 14 * (fit.columns - 1) <= width + 1, `${count} cards are too wide for ${width}`);
      assert.ok(fit.columns * fit.rows >= count);
    }
});

test('an upright tablet gets rows of big cards, not one row of strips', () => {
  assert.equal(bestFit({ count: 4, width: 762, height: 700, gap: 14 }).columns, 2);
  assert.equal(bestFit({ count: 4, width: 1240, height: 300, gap: 14 }).columns, 4);
});
