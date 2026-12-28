import test from 'node:test';
import assert from 'node:assert/strict';
import { HOMES, KINDS, kindsOf, planStreet } from '../src/components/little/games/rescueStreetPlan.js';
import { JOBS } from '../src/components/little/games/rescue/jobs/index.js';
import { canFill, makePull, makeSaw } from '../src/components/little/games/rescue/jobs/jobKit.js';

const streets = Array.from({ length: 60 }, (_, i) => i + 1);

test('no street has the same rescue twice, and every kind comes round again soon', () => {
  const seen = streets.flatMap((street) => {
    const kinds = kindsOf(street);
    assert.equal(new Set(kinds).size, HOMES, `street ${street}: ${kinds}`);
    return kinds;
  });
  for (const kind of KINDS) {
    const at = seen.flatMap((one, i) => (one === kind ? [i] : []));
    at.forEach((n, i) => assert.ok(n - (at[i - 1] ?? 0) <= 16, `${kind} stays away too long`));
  }
  assert.deepEqual(Object.keys(JOBS).toSorted(), KINDS.filter((kind) => !['fire', 'ladder'].includes(kind)).toSorted());
});

test('every rescue can be finished', () => {
  for (const big of [true, false])
    for (const home of streets.flatMap((street) => planStreet(street, big))) {
      if (home.kind === 'flood') assert.equal(home.deep % home.by, 0);
      if (home.kind === 'stuck') assert.ok(home.pulls >= 3 && home.pulls <= 8);
      if (home.kind === 'jump') assert.equal(new Set(home.jumpers.map(({ slot }) => slot)).size, home.jumpers.length);
      if (home.kind === 'torch') assert.equal(new Set(home.lost.map(({ place }) => place)).size, home.lost.length);
      if (home.kind === 'jump' || home.kind === 'torch') assert.equal((home.jumpers ?? home.lost)[0].id, home.pet.id);
      if (home.kind === 'tree') {
        assert.equal(new Set(home.cuts).size, home.cuts.length);
        assert.ok(home.cuts.length && home.cuts.every((n) => n >= 1 && n < home.long));
      }
      if (home.kind === 'bridge' && big) {
        const pairs = home.boards.flatMap((a, i) => home.boards.slice(i + 1).filter((b) => a + b === home.gap));
        assert.equal(pairs.length, 1, `${home.boards} for ${home.gap}`);
        assert.ok(canFill(home.gap, home.boards));
      }
      if (home.kind === 'bridge' && !big) assert.equal(new Set(home.shapes).size, home.shapes.length);
    }
});

test('a pump counts one push at a time, and a short tap makes a whole push', () => {
  let n = 0;
  const pull = makePull({ way: 'down', far: () => 100, onPull: () => (n += 1) });
  pull.down(0, 0, 0);
  pull.move(0, 60);
  assert.equal(n, 0);
  pull.move(0, 120);
  pull.move(0, 160);
  assert.equal(n, 1);
  pull.move(0, 20);
  pull.move(0, 130);
  assert.equal(n, 2);
  pull.up(900);
  for (let i = 0; i < 40; i += 1) pull.tick(0.03);
  assert.equal(n, 2);
  pull.down(5, 5, 2000);
  pull.up(2100);
  for (let i = 0; i < 40; i += 1) pull.tick(0.03);
  assert.equal(n, 3);
});

test('a saw counts to and fro, not one long push', () => {
  let n = 0;
  const saw = makeSaw({ far: () => 50, onPull: () => (n += 1) });
  saw.down(0);
  for (const x of [20, 60, 120, 200]) saw.move(x);
  assert.equal(n, 1);
  saw.move(140);
  assert.equal(n, 2);
  saw.move(200);
  assert.equal(n, 3);
});
