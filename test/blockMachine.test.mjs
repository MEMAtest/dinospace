import test from 'node:test';
import assert from 'node:assert/strict';
import { carriedBy, createMachine, halfTooth, machineOf, OPEN } from '../src/components/little/games/blocks/blockMachine.js';
import { createLife } from '../src/components/little/games/blocks/blockLive.js';
import { LAB } from '../src/components/little/games/blocks/blockPlans.js';

const at = (k, x, y, z, r = 0) => ({ k, x, y, z, c: 'red', r });
const plan = (id) => LAB.find((one) => one.id === id).blocks;
const names = (blocks, list) => list.map((i) => blocks[i].k).sort();

test('a drawbridge lifts its deck and leaves the far tower standing', () => {
  const blocks = plan('drawbridge'),
    { arms } = machineOf(blocks);
  assert.equal(arms.length, 1);
  assert.deepEqual(names(blocks, arms[0].list), ['block', 'block', 'block']);
  assert.ok(arms[0].list.every((i) => blocks[i].x >= 3 && blocks[i].x <= 5));
  assert.ok(arms[0].motor !== undefined, 'the motor beside the hinge works it');
});

test('hinges side by side lift one deck, and what stands on it goes along', () => {
  const blocks = [
    ...[0, 1].flatMap((z) => [at('block', 0, 0, z), at('hinge', 0, 1, z), at('block', 1, 1, z), at('block', 2, 1, z)]),
    at('flag', 2, 2, 0),
  ];
  const { arms } = machineOf(blocks);
  assert.equal(arms.length, 1);
  assert.equal(arms[0].hinges.length, 2);
  assert.equal(arms[0].list.length, 5);
});

test('a hinge works in all four directions', () => {
  for (const [r, dx, dz] of [
    [0, 1, 0],
    [1, 0, 1],
    [2, -1, 0],
    [3, 0, -1],
  ]) {
    const blocks = [at('block', 5, 0, 5), at('hinge', 5, 1, 5, r), at('block', 5 + dx, 1, 5 + dz)];
    const machine = createMachine(blocks, () => true);
    assert.deepEqual(machine.arms[0].list, [2], `r ${r}`);
    for (let n = 0; n < 90; n += 1) machine.step(1 / 30);
    assert.ok(Math.abs(machine.arms[0].angle - OPEN) < 1e-6);
    const end = carriedBy(machine.arms[0], [5.5 + dx * 1.5, 1.5, 5.5 + dz * 1.5]);
    assert.ok(end[1] > 2.5, 'its end goes up');
    assert.ok((end[0] - 5.5) * dx + (end[2] - 5.5) * dz > 0, 'and stays in front');
  }
});

test('nothing in front of a hinge: nothing moves; a tower only rocks, and a house not at all', () => {
  assert.equal(machineOf([at('block', 0, 0, 0), at('hinge', 0, 1, 0)]).arms.length, 0);
  const tower = [at('hinge', 0, 0, 0), ...[0, 1, 2].map((y) => at('block', 1, y, 0))],
    machine = createMachine(tower, () => true);
  let most = 0;
  for (let n = 0; n < 120; n += 1) {
    machine.step(1 / 30);
    most = Math.max(most, machine.arms[0].angle);
  }
  assert.ok(most > 0.05 && most < 0.1);
  const house = [0, 1].flatMap((z) => [1, 2].flatMap((x) => [0, 1, 2].map((y) => at('block', x, y, z))));
  assert.equal(machineOf([at('hinge', 0, 0, 0), ...house]).arms.length, 0);
});

test('two hinges that look at each other lift half each, like Tower Bridge', () => {
  for (const y of [0, 1]) {
    const posts = y ? [at('block', 0, 0, 0), at('block', 5, 0, 0)] : [],
      deck = [1, 2, 3, 4].map((x) => at('block', x, y, 0)),
      blocks = [...posts, at('hinge', 0, y, 0), at('hinge', 5, y, 0, 2), ...deck, at('person', 2, y + 1, 0)],
      { arms, on } = machineOf(blocks);
    assert.equal(arms.length, 2);
    for (const arm of arms) assert.ok(arm.list.every((i) => Math.abs(blocks[i].x - arm.x) <= 2));
    assert.ok(on.every((list) => list.length <= 1));
    assert.equal(arms.flatMap((arm) => arm.list).length, 5);
  }
});

test('a hinge on the deck of another one is carried along', () => {
  const blocks = [at('block', 0, 0, 0), at('hinge', 0, 1, 0), at('block', 1, 1, 0), at('hinge', 2, 1, 0), at('block', 3, 1, 0)],
    { arms, on } = machineOf(blocks);
  assert.deepEqual(
    arms.map((arm) => arm.list.length),
    [1, 3],
  );
  assert.equal(on[4].length, 2);
});

test('a button works the whole bridge and not only the nearest hinge; a motor beside it is worked too', () => {
  const posts = [0, 1].flatMap((z) => [at('block', 0, 0, z), at('hinge', 0, 1, z), at('block', 1, 1, z), at('block', 2, 1, z)]);
  for (const more of [[], [at('motor', 0, 1, 2)]]) {
    const blocks = [...posts, ...more, at('switch', 0, 0, 6)],
      life = createLife(blocks, 12),
      press = blocks.length - 1,
      open = () => life.motion(2).arms[0].angle;
    for (let n = 0; n < 90; n += 1) life.step(1 / 30);
    assert.equal(open(), 0, 'it waits');
    life.press(press);
    for (let n = 0; n < 60; n += 1) life.step(1 / 30);
    assert.ok(open() > 1, 'it opens');
    life.press(press);
    const was = open();
    for (let n = 0; n < 200; n += 1) life.step(1 / 30);
    assert.ok(more.length ? Math.abs(open() - was) < 0.3 : open() < 0.01, 'it stops, or shuts');
  }
});

test('the wall behind gears stays still, and a touch on any gear stops the motor', () => {
  const wall = [0, 1, 2, 3].flatMap((z) => [0, 1, 2].map((y) => at('block', 0, y, z))),
    blocks = [
      ...wall,
      at('motor', 1, 2, 0, 1),
      at('motor', 1, 1, 0, 0),
      at('gear', 2, 1, 0),
      at('gear', 2, 1, 1),
      at('gear', 1, 1, 1),
    ],
    { arms, turns } = machineOf(blocks);
  assert.equal(arms.length, 0);
  assert.ok(turns.has(blocks.length - 2));
  const life = createLife(blocks, 12);
  assert.equal(blocks[life.handle(blocks.length - 2)].k, 'motor');
});

test('what is lifted stays in the picture', () => {
  const { reach } = machineOf(plan('drawbridge')),
    top = Math.max(...plan('drawbridge').map((b) => b.y));
  assert.ok(reach().length === 3 && Math.max(...reach().map((b) => b.y)) > top - 1);
});

test('gears next to each other turn opposite ways, an axle and a propeller the same way', () => {
  const blocks = plan('gearbox'),
    { turns } = machineOf(blocks),
    way = (k, z) => turns.get(blocks.findIndex((b) => b.k === k && b.x === 4 - z))?.[1];
  assert.deepEqual([0, 1, 2, 3].map((z) => way('gear', z)), [1, -1, 1, -1]); // prettier-ignore
  assert.equal(way('fan', 3), way('gear', 3));
  const teeth = blocks.filter((b) => b.k === 'gear').map(halfTooth);
  assert.deepEqual(teeth, [false, true, false, true], 'the teeth fit into each other');
});

test('a motor turns the sails of a windmill, and only rocks them when they would hit the ground', () => {
  const blocks = plan('windmill'),
    { arms } = machineOf(blocks);
  assert.equal(arms.length, 1);
  assert.equal(arms[0].kind, 'spin');
  assert.equal(arms[0].list.length, 9);
  assert.equal(arms[0].stuck, false);
  const low = blocks.map((b) => ({ ...b, y: b.y - 3 })).filter((b) => b.y >= 0);
  assert.equal(machineOf(low).arms[0].stuck, true);
});

test('motors start with Go, unless a button works them; a touch stops them', () => {
  const blocks = plan('windmill'),
    size = 12,
    turn = (life) => life.motion(blocks.findIndex((b) => b.y === 6)).arms[0].angle,
    life = createLife(blocks, size);
  assert.ok(life.acts.includes('machine'));
  for (let n = 0; n < 60; n += 1) life.step(1 / 30);
  const before = turn(life);
  assert.ok(before > 0.5);
  life.press(blocks.findIndex((b) => b.y === 6)); // he touches a sail
  for (let n = 0; n < 120; n += 1) life.step(1 / 30);
  const stopped = turn(life);
  for (let n = 0; n < 30; n += 1) life.step(1 / 30);
  assert.ok(Math.abs(turn(life) - stopped) < 0.01);

  const withButton = [...blocks, at('switch', 1, 1, 1)],
    wired = createLife(withButton, size);
  for (let n = 0; n < 60; n += 1) wired.step(1 / 30);
  assert.equal(turn(wired), 0, 'it waits for the button');
  wired.press(withButton.length - 1);
  for (let n = 0; n < 60; n += 1) wired.step(1 / 30);
  assert.ok(turn(wired) > 0.5);
});
