import assert from 'node:assert/strict';
import test from 'node:test';
import { PIECE } from '../src/components/little/games/blocks/blockCatalog.js';
import * as kits from '../src/components/little/games/blocks/blockKitPlans.js';
import { drawnOf, shadeUnder } from '../src/components/little/games/blocks/blockLook.js';
import { MISSIONS } from '../src/components/little/games/blocks/blockMissions.js';
import { STARTS } from '../src/components/little/games/blocks/blockPlans.js';

// A road that bends is drawn as `road.bend`, which is no piece of its own. Everything that is drawn must have a shade or none.
test('whatever is drawn, bends and crossings too, knows its shade', () => {
  const builds = [...MISSIONS.map((m) => m.scene), ...STARTS.map((s) => s.make()), kits.castle(), kits.globe()],
    shapes = new Set();
  for (const flat of Object.values(PIECE).filter((one) => one.flat))
    for (const cells of [
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [1, 1],
      ],
      [
        [1, 0],
        [1, 1],
        [1, 2],
        [0, 1],
        [2, 1],
      ],
    ])
      // prettier-ignore
      builds.push(cells.map(([x, z]) => ({ k: flat.id, x, y: 0, z, c: 'grey', r: 0, l: 15 })));
  for (const blocks of builds)
    for (const alive of [false, true])
      drawnOf(blocks, alive).forEach((b, i) => {
        if (b.k.includes('.')) shapes.add(b.k);
        const wide = shadeUnder(b),
          kind = PIECE[blocks[i].k];
        assert.ok(Number.isFinite(wide));
        assert.equal(wide > 0, b.y === 0 && !kind.flat, b.k);
      });
  assert.ok(shapes.size >= 6, `only ${[...shapes]}`);
});
