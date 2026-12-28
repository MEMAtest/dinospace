import test from 'node:test';
import assert from 'node:assert/strict';
import { createOneFinger } from '../src/components/shared/oneFinger.js';
import { fromLine, makePull, makeSaw } from '../src/components/little/games/rescue/jobs/jobKit.js';

const at = (pointerId, clientX = 0, clientY = 0) => ({ pointerId, clientX, clientY });

test('a second finger does not end what the first is doing', () => {
  const one = createOneFinger();
  assert.equal(one.down(at(1), 0), true);
  assert.equal(one.move(at(1, 60)), true);
  assert.equal(one.down(at(2, 300), 900), false);
  assert.equal(one.up(at(2, 300)), false);
  assert.equal(one.move(at(1, 90)), true);
  assert.equal(one.any(), true);
  assert.equal(one.up(at(1, 90)), true);
  assert.equal(one.any(), false);
});

test('a thumb that rests on the screen does not stop the other hand', () => {
  const one = createOneFinger();
  one.down(at(1), 0);
  assert.equal(one.down(at(2, 300), 900), true);
  assert.equal(one.move(at(1, 2)), false);
  assert.equal(one.move(at(2, 340)), true);
  assert.equal(one.up(at(2, 340)), true);
});

test('a tap pumps or saws only when it is on the thing; a long stroke counts anywhere', () => {
  let n = 0;
  const near = (x) => x < 50,
    pump = makePull({ way: 'down', far: () => 60, onPull: () => (n += 1), on: near }),
    run = () => Array.from({ length: 40 }, () => pump.tick(0.05));
  pump.down(400, 10, 0);
  pump.up(80);
  run();
  assert.equal(n, 0);
  pump.down(20, 10, 0);
  pump.up(80);
  run();
  assert.equal(n, 1);
  pump.down(400, 10, 0);
  pump.move(400, 90);
  pump.up(300);
  run();
  assert.equal(n, 2);
  const saw = makeSaw({ far: () => 60, onPull: () => (n += 1), on: near });
  saw.down(400, 0);
  saw.up();
  for (let i = 0; i < 40; i += 1) saw.tick(0.05);
  assert.equal(n, 2);
  assert.equal(Math.round(fromLine(5, 10, { x: 0, y: 0 }, { x: 10, y: 0 })), 10);
});
