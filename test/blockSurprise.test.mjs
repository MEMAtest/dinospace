import assert from 'node:assert/strict';
import test from 'node:test';
import { GRID, PIECE } from '../src/components/little/games/blocks/blockCatalog.js';
import { createLife } from '../src/components/little/games/blocks/blockLive.js';
import { compare, place } from '../src/components/little/games/blocks/blockLogic.js';
import { centred } from '../src/components/little/games/blocks/blockPlans.js';
import { SURPRISES, surpriseOf, surprises } from '../src/components/little/games/blocks/blockSurprise.js';

const ACTS = { car: 'drive', rocket: 'fly', robot: 'walk', plane: 'hover', train: 'ride' };
for (const big of [false, true]) {
  test(`every surprise can be built, and does what it should (${big ? 'Amari' : 'Askia'})`, () => {
    const size = big ? GRID.big : GRID.little;
    for (const kind of SURPRISES) {
      const seen = new Set();
      for (let n = 1; n <= 250; n += 1) {
        const id = `s-${kind}-${(n * 7919).toString(36)}`,
          { blocks } = surpriseOf(id, big),
          target = centred(blocks, size);
        let built = [];
        for (const b of target) {
          assert.ok(PIECE[b.k], `${id}: ${b.k}`);
          const next = place(built, b, size);
          assert.ok(next, `${id}: ${JSON.stringify(b)} does not fit`);
          // Nothing is ever asked for in the air, with nothing under it or beside it.
          const held = b.y === 0 || built.some((o) => Math.abs(o.x - b.x) + Math.abs(o.z - b.z) <= 1 && o.y <= b.y && o.y + (PIECE[o.k].tall ?? 1) >= b.y); // prettier-ignore
          assert.ok(held, `${id}: ${JSON.stringify(b)} hangs in the air`);
          built = next;
        }
        assert.ok(compare(target, built, size).done, id);
        assert.ok(blocks.length >= 4 && blocks.length <= (big ? 42 : 22), `${id}: ${blocks.length} blocks`);
        const acts = n > 60 ? [] : createLife(built, size).groups.map((g) => g.act);
        if (ACTS[kind] && n <= 60) assert.ok(acts.includes(ACTS[kind]), `${id}: ${acts}`);
        assert.deepEqual(surpriseOf(id, big).blocks, blocks, 'the same number gives the same build');
        seen.add(JSON.stringify(blocks));
      }
      assert.ok(seen.size > 200, `${kind}: only ${seen.size} different ones`);
    }
  });
}
test('three at a time are all different kinds, and not the last one', () => {
  for (let n = 0; n < 50; n += 1) {
    const kinds = surprises(3, true, { not: 'car' }).map((s) => s.kind);
    assert.equal(new Set(kinds).size, 3);
    assert.ok(!kinds.includes('car'));
  }
  assert.equal(surpriseOf('tower', true), null);
  assert.equal(surpriseOf('s-nothing-1', true), null);
});
