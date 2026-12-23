import assert from 'node:assert/strict';
import test from 'node:test';
import { LANDS, at, finish, reach, validPath } from '../src/components/little/games/train/track.js';
import { MAX_BRANCHES, ahead, carriagesOn, extend, network, placeOn, pull, settle, shortestLap, startRoute, stationsAfter, stopsOn, suggestBranch, trim, turnOf, validBranch, validBranches } from '../src/components/little/games/train/network.js';

const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const loops = (land, random, runs) => Array.from({ length: runs }, (_, run) => {
  let track = { path: [], closed: false };
  for (let i = 0; i < run % 9; i += 1) track = reach(land, track.path, Math.floor(random() * 48)) ?? track;
  return (track.closed ? track : finish(land, track.path)).path;
});

test('eight different lands, each with its own loop', () => {
  assert.equal(new Set(LANDS.map(({ id }) => id)).size, 8);
  for (const land of LANDS) { assert.ok(validPath(land, land.guide, true), land.id); assert.ok(!land.blocked.some((cell) => land.guide.includes(cell))); }
});

test('the Junction button finds two good ways on every land without shortening the train', () => {
  for (const land of LANDS) for (const big of [false, true]) {
    const track = { path: [...land.guide], branches: [] }, before = carriagesOn(track, land, big);
    for (let i = 0; i < MAX_BRANCHES; i += 1) {
      const branch = suggestBranch(land, track, before);
      if (!branch && i) break;
      assert.ok(branch && validBranch(land, track.path, track.branches, branch), `${land.id} ${i}`);
      track.branches.push(branch);
    }
    assert.ok(validBranches(land, track.path, track.branches));
    assert.equal(carriagesOn(track, land, big), before, land.id);
    const stops = stopsOn(network(track, land), big ? 3 : 2);
    assert.ok(stops.some(({ id }) => id[0] === 'b'), `${land.id} has a station on the new way`);
    assert.equal(new Set(stops.map(({ id }) => id)).size, stops.length);
    assert.ok(stops.length <= 5);
  }
});

test('a finger can pull a second way off the loop, and letting go finishes it', () => {
  const land = LANDS[0], track = { path: [...land.guide], branches: [] };
  let draft = [at(1, 3)];
  draft = pull(land, track, draft, at(2, 3)).draft;
  assert.deepEqual(pull(land, track, draft, at(1, 3)).draft, [at(1, 3)]);
  draft = pull(land, track, draft, at(3, 3)).draft;
  const done = pull(land, track, draft, at(4, 3));
  assert.ok(done.done && validBranch(land, track.path, [], done.draft));
  assert.ok(validBranch(land, track.path, [], settle(land, track, draft)));
  assert.equal(settle(land, track, [at(1, 3)]), null);
  assert.equal(pull(land, track, [at(1, 3)], at(1, 5)), null);
});

test('the train rolls smoothly whichever way the points are thrown', () => {
  const random = dice(5);
  for (const land of LANDS) for (const path of [[...land.guide], ...loops(land, random, 25)]) {
    const track = { path, branches: [] };
    for (let i = 0; i < 2; i += 1) { const branch = suggestBranch(land, track, 3); if (branch) track.branches.push(branch); }
    const net = network(track, land), cars = carriagesOn(track, land, true), tail = cars * 1.44;
    const start = startRoute(net, stopsOn(net, 3)[0].piece, 4, tail), { route } = start;
    let { s } = start, last = placeOn(route, s);
    const on = net.points.map(() => false), seen = new Set();
    assert.ok(route.parts[0].start <= s - tail - 0.36);
    while (s < 700) {
      for (let k = 0; k < on.length; k += 1) if (random() < 0.05) on[k] = !on[k];
      s += 0.15;
      extend(route, net, on, s + 0.45); trim(route, s - tail - 1);
      const here = placeOn(route, s), tailEnd = placeOn(route, s - tail - 0.36);
      assert.ok(Math.hypot(here.x - last.x, here.z - last.z, here.y - last.y) < 0.2, land.id);
      assert.ok(Number.isFinite(tailEnd.x));
      assert.ok(route.parts[0].start <= s - tail - 0.36);
      last = here; seen.add(route.parts.at(-1).id);
    }
    for (const { k } of net.points) assert.ok(seen.has(`a${k}`), 'every way gets used');
    assert.ok(shortestLap(net) > tail);
  }
});

test('the arrows tell the truth about which station comes next', () => {
  for (const land of LANDS) {
    const track = { path: [...land.guide], branches: [suggestBranch(land, { path: land.guide, branches: [] }, 3)] };
    const net = network(track, land), stops = stopsOn(net, 3);
    const extra = stops.find(({ id }) => id[0] === 'b').index;
    assert.ok(stationsAfter(net, stops, [true], 0, true).includes(extra));
    assert.ok(!stationsAfter(net, stops, [false], 0, false).includes(extra));
    assert.deepEqual([...stationsAfter(net, stops, [false], 0, false)].sort(), [0, 1, 2]);
    assert.notEqual(turnOf(net.pieces.get('a0')), turnOf(net.pieces.get(`m${net.points[0].from}`)));
    const { route } = startRoute(net, stops[0].piece, 3, 5);
    const met = [...ahead(route, net, [true], route.end + 60)].map(({ id }) => id);
    assert.ok(met.includes('a0') && !met.slice(route.parts.length).includes(`m${net.points[0].from}`));
  }
});
