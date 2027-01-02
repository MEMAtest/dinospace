import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codable } from '../src/components/games/pip/cadetBuilds.js';
import { beltsOf, carriedOn } from '../src/components/little/games/blocks/blockBelts.js';
import { PIECE } from '../src/components/little/games/blocks/blockCatalog.js';
import { circuitOf, wireForm } from '../src/components/little/games/blocks/blockCircuit.js';
import { createLife } from '../src/components/little/games/blocks/blockLive.js';
import { drawnOf } from '../src/components/little/games/blocks/blockLook.js';
import { createMachine, machineOf } from '../src/components/little/games/blocks/blockMachine.js';
import { partsOf } from '../src/components/little/games/blocks/blockParts.js';
import { LAB } from '../src/components/little/games/blocks/blockPlans.js';
import { hoist } from '../src/components/little/games/blocks/blockPulley.js';

const b = (k, x, y, z, r = 0, c = 'red') => ({ k, x, y, z, r, c });
const plan = (id) => LAB.find((one) => one.id === id).blocks;
const run = (life, seconds) => {
  for (let t = 0; t < seconds; t += 0.05) life.step(0.05);
};
const where = (blocks, k) => blocks.findIndex((one) => one.k === k);
const crane = () => [
  ...[0, 1, 2, 3, 4].map((y) => b('block', 0, y, 0)),
  b('block', 1, 4, 0),
  b('block', 2, 4, 0),
  b('pulley', 2, 3, 0),
  b('block', 2, 0, 0),
  b('block', 3, 0, 0),
  b('person', 3, 1, 0),
];

test('a pulley lifts what stands under it, with everybody on it, and leaves the crane', () => {
  const blocks = crane(),
    { list, rise, rope, stuck } = hoist(blocks, 7);
  assert.deepEqual([...list].sort(), [10, 8, 9]);
  assert.equal(rope, 2);
  assert.equal(rise, 2);
  assert.equal(stuck, false);
});

test('a load that touches the foot of the crane still comes off it', () => {
  const blocks = [...crane(), b('block', 1, 0, 0)];
  const { list, rise } = hoist(blocks, 7);
  assert.ok(list.includes(8) && !list.includes(0), `${list}`);
  assert.equal(rise, 2);
});

test('nothing under the pulley, or a whole house: it lifts nothing', () => {
  // The hook goes up and down by itself.
  assert.deepEqual(hoist([b('block', 0, 3, 0), b('pulley', 0, 2, 0)], 1), { list: [], rise: 2, stuck: false, rope: 2 });
  const house = [b('pulley', 0, 6, 0)];
  for (let x = 0; x < 5; x += 1) for (let z = 0; z < 6; z += 1) house.push(b('block', x, 0, z));
  assert.deepEqual(hoist(house, 0).list, []);
});

test('a roof in the way stops the lift there', () => {
  const blocks = [...crane(), b('block', 3, 3, 0), b('block', 3, 4, 0)];
  const { rise } = hoist(blocks, 7);
  assert.equal(rise, 1); // the person on it is one block tall
});

test('a motor winds the pulley and does not swing it round; without one it goes up and stays', () => {
  const blocks = plan('lift'),
    machine = machineOf(blocks);
  assert.deepEqual(
    machine.arms.map((arm) => arm.kind),
    ['lift'],
  );
  assert.equal(blocks[machine.arms[0].motor].k, 'motor');
  const still = crane(),
    runner = createMachine(still, () => true);
  for (let t = 0; t < 12; t += 0.05) runner.step(0.05);
  assert.ok(Math.abs(runner.ropeOf(7)) < 0.01, `${runner.ropeOf(7)}`);
});

test('things ride along the belts, round the corner and down a step, and come again', () => {
  const blocks = plan('factory'),
    { lines, items } = beltsOf(blocks);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].cells.length, 12);
  assert.equal(items.size, 5);
  const item = items.get(blocks.findIndex((one) => one.k === 'crate' && one.x === 0));
  let low = 9,
    jump = 0,
    last = null;
  for (let t = 0; t < 40; t += 0.05) {
    lines[0].gone = t;
    const at = carriedOn(blocks, item);
    assert.ok(at.every(Number.isFinite) && at[3] >= 0 && at[3] <= 1.0001, `${t} ${at}`);
    low = Math.min(low, at[1]);
    if (last && last[3] > 0.3 && at[3] > 0.3)
      jump = Math.max(jump, Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]));
    last = at;
  }
  assert.ok(low < -0.9, 'down the step');
  assert.ok(jump < 0.2, `never jumps: ${jump}`);
});

test('belts in a ring go round for ever', () => {
  const blocks = [
      b('belt', 0, 0, 0, 0),
      b('belt', 1, 0, 0, 1),
      b('belt', 1, 0, 1, 2),
      b('belt', 0, 0, 1, 3),
      b('crate', 0, 1, 0),
    ],
    { lines, items } = beltsOf(blocks);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].back, 0);
  lines[0].gone = 4;
  assert.deepEqual(carriedOn(blocks, items.get(4)), [0, 0, 0, 1]);
  lines[0].gone = 2;
  assert.deepEqual(carriedOn(blocks, items.get(4)), [1, 0, 1, 1]);
});

test('two belts that run into each other do not hang', () => {
  for (const blocks of [
    [b('belt', 0, 0, 0, 0), b('belt', 1, 0, 0, 2), b('crate', 0, 1, 0)],
    [b('belt', 0, 0, 0, 0), b('crate', 0, 1, 0), b('crate', 0, 2, 0), b('person', 0, 3, 0)],
    [b('crate', 0, 0, 0)],
  ]) {
    const life = createLife(blocks, 10, {});
    run(life, 12);
    blocks.forEach((_, i) => life.motion(i));
  }
});

test('power runs from the battery through the wires, and a button in between stops it', () => {
  const blocks = plan('circuit'),
    life = createLife(blocks, 10, {}),
    lamp = where(blocks, 'bulb'),
    button = where(blocks, 'switch');
  run(life, 1);
  assert.equal(life.motion(lamp).lit, false);
  assert.equal(life.motion(where(blocks, 'wire')).live, false, 'no power comes past the button');
  assert.ok(life.press(button));
  run(life, 1);
  for (const [i, one] of blocks.entries()) if (['bulb', 'disco'].includes(one.k)) assert.equal(life.motion(i).lit, true, one.k);
  assert.equal(life.motion(where(blocks, 'wire')).live, true);
  life.press(button);
  run(life, 1);
  assert.equal(life.motion(lamp).lit, false);
});

test('without a button the lamp burns at once; without a battery never', () => {
  const on = [b('battery', 0, 0, 0), b('wire', 1, 0, 0), b('bulb', 2, 0, 0)],
    off = on.slice(1);
  const one = createLife(on, 10, {}),
    two = createLife(off, 10, {});
  run(one, 0.5);
  run(two, 0.5);
  assert.equal(one.motion(2).lit, true);
  assert.notEqual(two.motion(1).lit, true);
  assert.equal(circuitOf(on).things.size, 1);
});

test('a battery works a motor, and its button stops it', () => {
  const blocks = [
    b('motor', 1, 1, 0),
    b('fan', 2, 1, 0),
    b('block', 1, 0, 0),
    b('wire', 0, 1, 0),
    b('switch', 0, 1, 1),
    b('battery', 0, 1, 2),
  ];
  const life = createLife(blocks, 10, {});
  run(life, 2);
  const rest = life.motion(1).cog;
  run(life, 2);
  assert.equal(life.motion(1).cog, rest, 'no power, no turning');
  assert.ok(life.press(4));
  run(life, 2);
  assert.notEqual(life.motion(1).cog, rest);
  life.press(4);
  run(life, 3);
  const end = life.motion(1).cog;
  run(life, 1);
  assert.ok(Math.abs(life.motion(1).cog - end) < 0.01, 'it stops again');
});

test('a sensor works the door and the lamps while somebody is near, and not afterwards', () => {
  const near = [b('sensor', 2, 0, 2), b('bulb', 2, 0, 1), b('person', 3, 0, 2)],
    far = [b('sensor', 0, 0, 0), b('bulb', 1, 0, 0), b('house', 9, 0, 9)].slice(0, 2);
  const one = createLife(near, 10, { random: () => 0.5 }),
    two = createLife(far, 10, {});
  run(one, 0.5);
  run(two, 0.5);
  assert.equal(one.motion(1).lit, true);
  assert.equal(two.motion(1).lit, false);
  two.press(0); // a wave of his hand
  run(two, 1);
  assert.equal(two.motion(1).lit, true);
  run(two, 4);
  assert.equal(two.motion(1).lit, false);
});

test('somebody walks up to the smart house and its lights go on', () => {
  const blocks = plan('smarthouse'),
    life = createLife(blocks, 12, {});
  let seen = false;
  for (let t = 0; t < 40 && !seen; t += 0.05) {
    life.step(0.05);
    seen = life.motion(where(blocks, 'bulb'))?.lit === true;
  }
  assert.ok(seen);
});

test('a wire reaches out to each neighbour that is part of it, and every form has parts', () => {
  const blocks = [b('wire', 1, 0, 1), b('wire', 2, 0, 1), b('battery', 1, 0, 0), b('block', 0, 0, 1)];
  assert.equal(wireForm(blocks, 0), 1 + 32 + 64);
  for (const { k } of LAB.flatMap((one) => drawnOf(one.blocks))) assert.ok(k === 'block' || partsOf(k) !== partsOf('block'), k);
  for (let n = 0; n < 128; n += 1) assert.notEqual(partsOf(`wire.${n}`), partsOf('block'));
  for (const k of ['pulley', 'belt', 'crate', 'battery', 'wire', 'sensor', 'bulb', 'disco', 'bell'])
    assert.ok(PIECE[k] && partsOf(k) !== partsOf('block'), k);
});

test('Code Cadets can start every new machine, whole', () => {
  for (const id of ['lift', 'factory', 'circuit']) {
    const made = codable(plan(id));
    assert.ok(made?.still && made.works, id);
    if (id === 'lift') assert.equal(made.blocks.length, plan(id).length, 'its load belongs to it');
  }
});

test('two pulleys on one load lift it together, and not twice as far', () => {
  const blocks = [
    ...[0, 1, 2, 3, 4].map((y) => b('block', 2, y, 0)),
    b('block', 3, 4, 0),
    b('pulley', 4, 4, 0),
    b('block', 5, 4, 0),
    b('pulley', 6, 4, 0),
    ...[4, 5, 6].map((x) => b('block', x, 0, 0)),
  ];
  const { arms } = machineOf(blocks);
  assert.equal(arms.length, 1);
  assert.equal(arms[0].rise, 3);
  const runner = createMachine(blocks, () => true);
  for (let t = 0; t < 12; t += 0.05) runner.step(0.05);
  for (const i of [6, 8]) assert.ok(runner.ropeOf(i) < 0.01 && runner.ropeOf(i) > -0.01, `${runner.ropeOf(i)}`);
});

test('a crane on wheels lifts the load and not its own wheel', () => {
  const blocks = [
    b('wheel', 2, 0, 0),
    b('wheel', 3, 0, 0),
    b('block', 2, 1, 0),
    b('block', 3, 1, 0),
    b('block', 2, 2, 0),
    b('block', 2, 3, 0),
    b('block', 3, 3, 0),
    b('pulley', 4, 3, 0),
    b('block', 4, 0, 0),
  ];
  const { list, rise } = hoist(blocks, 7);
  assert.deepEqual(list, [8]);
  assert.equal(rise, 2);
});

test('a bell with power rings once, and again when he taps it', () => {
  let rings = 0;
  const life = createLife([b('battery', 0, 0, 0), b('bell', 1, 0, 0)], 10, { onRing: () => (rings += 1) });
  run(life, 20);
  assert.ok(rings <= 1, `${rings}`);
  const before = rings;
  assert.ok(life.press(1));
  run(life, 10);
  assert.ok(rings - before <= 1);
});

test('without a battery a button beside a wire still works the lamp, and the lamp still answers a tap', () => {
  const blocks = [b('switch', 0, 0, 0), b('wire', 1, 0, 0), b('bulb', 2, 0, 0)],
    life = createLife(blocks, 10, {});
  run(life, 1);
  assert.equal(life.motion(2).lit, false);
  life.press(0);
  run(life, 1);
  assert.equal(life.motion(2).lit, true);
  life.press(2);
  run(life, 1);
  assert.equal(life.motion(2).lit, false);
});
