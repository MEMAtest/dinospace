import assert from 'node:assert/strict';
import test from 'node:test';
import { partsOf } from '../src/components/little/games/blocks/blockParts.js';
import { PIECES } from '../src/components/little/games/blocks/blockCatalog.js';
import { createHand } from '../src/components/little/games/blocks/blockHand.js';
import { createLife } from '../src/components/little/games/blocks/blockLive.js';
import { canPlace, pick } from '../src/components/little/games/blocks/blockLogic.js';
import { drawnOf } from '../src/components/little/games/blocks/blockLook.js';
import { copied, moved, painted, removed, spun, turned, whole } from '../src/components/little/games/blocks/blockPick.js';
import { centred, STARTS } from '../src/components/little/games/blocks/blockPlans.js';
import { createRides } from '../src/components/little/games/blocks/blockRides.js';
import { SHAPES } from '../src/components/little/games/blocks/blockShapes.js';
import { wires } from '../src/components/little/games/blocks/blockSwitch.js';
import { add, close, facing, formOf, joins, lay } from '../src/components/little/games/blocks/blockTracks.js';

const b = (k, x, y, z, r = 0, c = 'red') => ({ k, x, y, z, c, r });
const line = (k, corners, blocks = []) => {
  let from = null;
  for (const [x, z] of corners) {
    blocks = lay(blocks, b(k, 0, 0, 0), from, [x, 0, z], 12).blocks;
    from = [x, 0, z];
  }
  return blocks;
};
const loop = () => line('track', [[1, 1], [6, 1], [6, 5], [1, 5], [1, 1]]);
const forms = (blocks) => blocks.map((o, i) => formOf(blocks, i).k);
// Runs for a while, checking nothing ever jumps.
const run = (blocks, seconds, options) => {
  const rides = createRides(blocks, options), seen = new Set();
  let last = null, furthest = 0;
  for (let t = 0; t < seconds; t += 0.016) {
    rides.step(0.016);
    const now = new Map(rides.trains.flatMap((train) => train.cars.map((car) => [car.i, [blocks[car.i].x + car.pose.dx, blocks[car.i].y + car.pose.dy, blocks[car.i].z + car.pose.dz]])));
    for (const [i, p] of now) {
      assert.ok(p.every(Number.isFinite));
      seen.add(`${Math.round(p[0])},${Math.round(p[2])}`);
      if (last?.has(i) && t > 0.6) furthest = Math.max(furthest, Math.hypot(...p.map((v, n) => v - last.get(i)[n])));
    }
    last = now;
  }
  assert.ok(furthest < 0.08, `jumped ${furthest}`);
  return { rides, seen };
};

test('every piece can be drawn, in every form', () => {
  for (const kind of [...PIECES.filter((p) => !p.cells).map((p) => p.id), ...['track', 'road'].flatMap((k) => ['bend', 'three', 'cross', 'slope'].map((f) => `${k}.${f}`))]) {
    const parts = partsOf(kind);
    assert.ok(parts.length && (kind === 'block' || parts !== partsOf('block')), kind);
    for (const part of parts) assert.ok(SHAPES[part[0]] && part.slice(1, 7).every(Number.isFinite), kind);
  }
});

test('track bends itself into a loop, and side by side lines stay apart', () => {
  const track = loop();
  assert.equal(track.length, 18);
  assert.equal(forms(track).filter((k) => k === 'track.bend').length, 4);
  assert.ok(track.every((_, i) => joins(track, i).filter((j) => j !== undefined).length === 2));
  const two = line('track', [[1, 3], [6, 3]], line('track', [[1, 2], [6, 2]]));
  assert.ok(forms(two).every((k) => k === 'track'));
  assert.equal(formOf(line('road', [[3, 2], [3, 6]], line('road', [[0, 2], [6, 2]])), 3).k, 'road.three');
  assert.equal(formOf(line('road', [[3, 0], [3, 6]], line('road', [[0, 2], [6, 2]])), 3).k, 'road.cross');
});

test('a line that stops one square short is joined up', () => {
  const track = line('track', [[1, 1], [6, 1], [6, 5], [1, 5], [1, 2]]), end = track.findIndex((o) => o.x === 1 && o.z === 2);
  assert.ok(close(track, end).every((_, i, all) => joins(all, i).filter((j) => j !== undefined).length === 2));
  const onward = line('track', [[4, 2], [6, 2]], line('track', [[1, 2], [3, 2]]));
  assert.ok(joins(onward, 2)[0] !== undefined, 'a new line carries on from the old one');
});

test('tapped one at a time, track still joins up, and climbs onto a block', () => {
  let blocks = [b('block', 3, 0, 0), b('block', 4, 0, 0)];
  for (const [x, y] of [[1, 0], [2, 0], [3, 1], [4, 1], [5, 0]]) blocks = add(blocks, b('track', x, y, 0), 12);
  assert.deepEqual(forms(blocks).slice(2), ['track', 'track.slope', 'track', 'track', 'track.slope']);
  const { seen } = run([...blocks, b('engine', 1, 0, 0)], 12);
  assert.equal(seen.size, 5);
});

test('a train stands on its track, and nothing else can', () => {
  const track = loop();
  assert.ok(canPlace(track, b('engine', 2, 0, 1), 12));
  assert.ok(canPlace(track, b('tunnel', 2, 0, 1), 12));
  assert.equal(canPlace(track, b('block', 2, 0, 1), 12), false);
  assert.equal(facing(track, b('engine', 6, 0, 3)) % 2, 1);
  const hit = pick(track, [2.5, 5, 1.5], [0, -1, 0], 12);
  assert.deepEqual(hit.cell, [2, 0, 1]);
});

test('a whole train goes round with its load, and turns back where the track ends', () => {
  const blocks = [...loop(), b('engine', 4, 0, 1), b('wagon', 3, 0, 1), b('coach', 2, 0, 1), b('block', 3, 1, 1), b('dog', 3, 2, 1)];
  const { rides, seen } = run(blocks, 20);
  assert.equal(rides.trains.length, 1);
  assert.deepEqual(rides.trains[0].cars.map((car) => car.list.length), [1, 3, 1]);
  assert.equal(seen.size, 18);
  const short = run([...line('track', [[0, 0], [5, 0]]), b('engine', 3, 0, 0), b('coach', 2, 0, 0)], 20);
  assert.equal(short.seen.size, 6);
});

test('a train picks up a wagon it finds, load and all', () => {
  const blocks = [...loop(), b('engine', 4, 0, 1), b('wagon', 6, 0, 4, 3), b('gift', 6, 1, 4)];
  let clanks = 0;
  const { rides, seen } = run(blocks, 25, { onCouple: () => { clanks += 1; } });
  assert.equal(clanks, 1);
  assert.deepEqual(rides.trains[0].cars.map((car) => car.list.length), [2, 1]);
  assert.equal(seen.size, 18);
});

test('cars and boats keep to their roads and water, and never through each other', () => {
  const road = line('road', [[3, 2], [3, 6]], line('road', [[0, 2], [6, 2]]));
  const { rides } = run([...road, b('car', 1, 0, 2), b('bus', 5, 0, 2, 2)], 40);
  const [one, two] = rides.trains.map((t) => t.cars[0].pose);
  assert.ok(Math.hypot(1 + one.dx - 5 - two.dx, one.dz - two.dz) > 0.5);
  const lake = Array.from({ length: 20 }, (_, i) => b('water', i % 5, 0, Math.floor(i / 5)));
  const { seen } = run([...lake, b('boat', 2, 0, 2)], 40);
  assert.ok(seen.size > 6 && [...seen].every((c) => { const [x, z] = c.split(',').map(Number); return x < 5 && z < 4; }));
});

test('a red light holds the train until it is pressed again', () => {
  const blocks = [...line('track', [[0, 0], [9, 0]]), b('engine', 1, 0, 0), b('signal', 4, 0, 1), b('switch', 5, 0, 1)];
  const life = createLife(blocks, 12), at = () => life.actors.get(10).pose.dx, go = (s) => { for (let t = 0; t < s; t += 0.02) life.step(0.02); };
  assert.deepEqual(wires(blocks).get(12), [11]);
  life.press(12);
  go(6);
  assert.ok(Math.abs(at() - 2) < 0.05, `${at()}`);
  life.press(12);
  go(1.5);
  assert.ok(at() > 4);
});

test('a button works what it touches, or else the nearest thing', () => {
  const blocks = [b('door', 0, 0, 0), b('block', 1, 0, 0), b('switch', 2, 0, 0), b('lamp', 5, 0, 5), b('lamp', 9, 0, 9), b('switch', 5, 0, 7), b('door', 11, 0, 0)];
  const links = wires(blocks);
  assert.deepEqual([links.get(2), links.get(5)], [[0], [3]]);
  const life = createLife(blocks, 12);
  for (let i = 0; i < 80; i += 1) life.step(0.02);
  assert.ok(life.motion(0).door < 0.1 && life.motion(6).door > 1.2, 'a door with a button waits for it');
  life.press(2);
  for (let i = 0; i < 80; i += 1) life.step(0.02);
  assert.ok(life.motion(0).door > 1.2);
});

test('a rocket with a button waits for it', () => {
  const life = createLife([b('jet', 3, 0, 3), b('block', 3, 1, 3), b('switch', 4, 0, 3)], 12), go = (s) => { for (let t = 0; t < s; t += 0.02) life.step(0.02); };
  go(4);
  assert.equal(life.actors.get(0).pose.dy, 0);
  life.press(2);
  go(4);
  assert.ok(life.actors.get(0).pose.dy > 2);
  assert.equal(life.actors.get(2), undefined, 'the button stays behind');
});

test('picked blocks move, turn, copy, paint and go together', () => {
  const house = [b('block', 1, 0, 1), b('block', 1, 1, 1), b('roof', 1, 2, 1, 0, 'blue'), b('block', 5, 0, 5)], three = [0, 1, 2];
  assert.deepEqual(moved(house, three, 2, 1, 12).blocks.slice(0, 3).map((o) => [o.x, o.y, o.z]), [[3, 0, 2], [3, 1, 2], [3, 2, 2]]);
  assert.deepEqual(moved(house, three, 4, 4, 12).blocks[0].y, 1, 'on top of what is there');
  assert.equal(moved(house, three, -2, 0, 12), null);
  assert.equal(turned(house, three, 12).blocks[2].r, 1);
  const twin = copied(house, three, 12);
  assert.equal(twin.blocks.length, 7);
  assert.deepEqual(twin.picks, [4, 5, 6]);
  assert.ok(painted(house, three, 'green').blocks.slice(0, 3).every((o) => o.c === 'green'));
  assert.equal(removed(house, three).blocks.length, 1);
  assert.deepEqual(whole(house, [0]).sort(), three);
  let railway = { blocks: loop(), picks: loop().map((_, i) => i) };
  const before = forms(railway.blocks);
  for (let i = 0; i < 4; i += 1) railway = turned(railway.blocks, railway.picks, 12);
  assert.deepEqual(forms(railway.blocks), before);
});

test('copied track is never left hanging in the air', () => {
  const big = line('track', [[0, 0], [11, 0], [11, 11], [0, 11], [0, 0]]), all = big.map((_, i) => i);
  assert.equal(copied(big, all, 12), null);
  assert.equal(moved(big, all, 1, 0, 12), null);
  assert.ok(copied(loop(), loop().map((_, i) => i), 12).blocks.every((o) => o.y === 0));
});

test('a car with no road drives about, and a still house dances', () => {
  const wheels = [[2, 3], [2, 4], [5, 3], [5, 4]].map(([x, z]) => b('wheel', x, 0, z)), body = [2, 3, 4, 5].flatMap((x) => [3, 4].map((z) => b('block', x, 1, z)));
  const cars = [...[0, 1, 2, 3].map((r) => [b('car', 4, 0, 4, r), b('duck', 4, 1, 4), b('tree', 6, 0, 6)]), [...line('road', [[2, 2]]), b('bus', 2, 0, 2)], [...wheels, ...body, b('block', 3, 0, 3), b('block', 4, 0, 4)]];
  for (const blocks of cars) {
    const life = createLife(blocks, 10), [car] = life.vehicles(), went = [];
    let facing = 0, moving = 0;
    for (let t = 0; t < 25; t += 0.02) {
      const x = car.pose.dx, z = car.pose.dz;
      life.step(0.02);
      const go = Math.hypot(car.pose.dx - x, car.pose.dz - z);
      if (go < 0.02) continue;
      moving += 1;
      const way = Math.atan2(car.pose.dz - z, car.pose.dx - x) - life.seat(car).angle;
      if (Math.cos(way) > 0.8) facing += 1;
      went.push(Math.hypot(car.pose.dx, car.pose.dz));
      const at = [car.box.cx + car.pose.dx, car.box.cz + car.pose.dz];
      assert.ok(at.every((v) => v > 0.4 && v < 9.6), `stays on the board ${at}`);
    }
    assert.ok(Math.max(...went) > 1.5 && facing / moving > 0.8, `drives nose first ${facing}/${moving}`);
  }
  assert.deepEqual(createLife([b('block', 1, 0, 1)], 10).acts, ['dance']);
  assert.equal(createLife([b('water', 1, 0, 1), b('boat', 1, 0, 1)], 10).vehicles().length, 0, 'nowhere to go');
});

test('turning a train on its track turns it right round', () => {
  const blocks = [...line('track', [[0, 0], [5, 0]]), b('engine', 2, 0, 0)];
  assert.equal(spun(blocks, 6, 12)[6].r, 2);
  assert.equal(spun([b('chair', 2, 0, 2)], 0, 12)[0].r, 1);
});

test('one finger draws a line, and two fingers never leave a stray piece', () => {
  const state = { blocks: [], picks: [], size: 12, tool: 'add', piece: 'track', colour: 'red' }, undos = [];
  const hand = createHand({ now: () => state, change: (next, { same } = {}) => { if (!same) undos.push(state.blocks); state.blocks = next; }, setPicks: (p) => { state.picks = p; }, sound() {}, touched() {} });
  const send = (phase, x, z) => { const ray = { origin: [x + 0.5, 9, z + 0.5], dir: [0, -1, 0] }; return hand(phase, pick(state.blocks, ray.origin, ray.dir, 12), ray); };
  send('down', 1, 1);
  send('cancel', 1, 1);
  assert.equal(state.blocks.length, 0);
  send('down', 1, 1);
  send('move', 4, 1);
  send('move', 4, 3);
  send('up', 4, 3);
  assert.equal(state.blocks.length, 6);
  assert.equal(undos.length, 1, 'one line is one undo');
  const over = [b('block', 5, 0, 8), b('block', 6, 0, 8)], flat = state.blocks;
  state.blocks = over;
  send('down', 3, 8);
  for (const x of [4, 5, 6, 7, 8]) send('move', x, 8);
  send('up', 8, 8);
  assert.deepEqual(state.blocks.slice(2).map((o) => o.y), [0, 0, 1, 1, 0, 0], 'track climbs over blocks');
  state.blocks = flat;
  state.tool = 'pick';
  send('down', 1, 1);
  send('move', 2, 1);
  send('move', 3, 1);
  send('up', 3, 1);
  assert.deepEqual(state.picks, [0, 1, 2]);
  send('down', 2, 1);
  send('move', 2, 5);
  send('up', 2, 5);
  assert.deepEqual(state.blocks.slice(0, 3).map((o) => o.z), [5, 5, 5]);
});

test('loads sit on their wagon, and every ready-made can be brought to life', () => {
  const [, dog] = drawnOf([b('wagon', 1, 0, 1), b('dog', 1, 1, 1)]);
  assert.ok(Math.abs(1 - dog.sink - 0.42) < 0.001 && dog.size < 1);
  for (const { id, make } of STARTS) {
    const blocks = centred(make(), 10), life = createLife(blocks, 10);
    for (let i = 0; i < 300; i += 1) life.step(0.03);
    for (const g of life.groups) assert.ok(Object.values(g.pose).every((v) => typeof v === 'boolean' || v === undefined || Number.isFinite(v)), id);
    if (['railway', 'town', 'harbour'].includes(id)) assert.ok(life.vehicles().length && life.acts.includes('ride'), id);
  }
});
