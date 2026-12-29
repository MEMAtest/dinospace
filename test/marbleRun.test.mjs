import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getGameSoundCue } from '../src/data/gameSounds.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';
import { KINDS, OWN_SIZES, SIZES, bare, carries, cellAt, cellOf, count, facing, kindsFor, laneAt, middle, part, put, same, turns } from '../src/components/little/games/marble/board.js';
import { placeAt, simulate, trail, visited } from '../src/components/little/games/marble/motion.js';
import { GOALS, GOAL_ORDER, THEMES, changes, complete, dice, goalCount, makeWall, marblesFor, ownWall, solved, suggest, surprise } from '../src/components/little/games/marble/walls.js';
import { COUNTS, MARBLE_LINES, PLACE_NAMES, TELL, goalLine, tellTime } from '../src/components/little/games/marble/marbleWords.js';
import { SKINS, SKIN_IDS, newSkin, skinsFor } from '../src/components/little/games/marble/marbleSkinList.js';
import { MARBLES, newRun, readRun, writeRun } from '../src/components/little/games/marble/marbleStore.js';

const memory = () => { const map = new Map(); return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }; };
const scribble = (random, size, kinds, full) => Object.freeze(Array.from({ length: size.cols * size.rows }, () => (random() < full ? part(kinds[Math.floor(random() * kinds.length)], random() < 0.5 ? 1 : -1) : null)));
const crowd = (random) => 0.1 + 0.9 * random();

test('neighbours that lean the same way join into one slope', () => {
  const size = SIZES.big, cell = (r, c) => cellOf(size, r, c);
  let parts = bare(size);
  for (const [c, kind] of [[1, 'ramp'], [2, 'loop'], [3, 'music']]) parts = put(parts, cell(2, c), part(kind, 1));
  parts = put(put(parts, cell(2, 4), part('ramp', -1)), cell(2, 0), part('bell'));
  assert.deepEqual(laneAt(size, parts, cell(2, 2)), { row: 2, dir: 1, first: 1, last: 3, n: 3 });
  assert.deepEqual(laneAt(size, parts, cell(2, 4)), { row: 2, dir: -1, first: 4, last: 4, n: 1 });
  // A new ramp carries on the slope beside it.
  assert.equal(facing(size, put(bare(size), cell(1, 1), part('ramp', -1)), cell(1, 2), 'ramp'), -1);
  assert.equal(facing(size, bare(size), cell(1, 0), 'wheel'), 1);
  assert.equal(facing(size, bare(size), cell(1, 6), 'bouncer'), -1);
  for (let one = 0; one < 42; one += 1) { const { x, y } = middle(size, one); assert.equal(cellAt(size, x + 0.4, y - 0.4), one); }
  assert.equal(cellAt(size, 99, 0), -1);
  assert.ok(same(part('bell', 1), part('bell', -1)) && !same(part('ramp', 1), part('ramp', -1)));
  assert.ok(turns('ramp') && !turns('funnel') && carries(part('music')));
});

test('in any mess of parts the marble comes to an end, and never jumps', () => {
  const random = dice(11);
  let long = 0, falls = 0, cups = 0;
  for (let n = 0; n < 6000; n += 1) {
    const big = n % 3 !== 0, base = n % 7 ? makeWall(n % 60, big) : ownWall(big, 2), wall = { ...base, start: Math.floor(random() * base.size.cols) };
    const parts = scribble(random, wall.size, KINDS, crowd(random)), runs = simulate(wall, parts, 1 + (n % 5));
    for (const run of runs) {
      assert.ok(run.end && run.steps.length < 160, `${n}`);
      assert.ok(run.dur > 1 && run.dur < 90, `${n} ${run.dur}`);
      assert.ok(run.end.type === 'cup' ? wall.cups[run.end.cup].col === run.end.col : wall.cups.every(({ col }) => col !== run.end.col));
      if (run.end.type === 'cup') cups += 1; else falls += 1;
      long = Math.max(long, run.dur);
      for (let i = 0; i < run.steps.length; i += 1) {
        const step = run.steps[i], from = step.at(0), to = step.at(step.dur), next = run.steps[i + 1];
        assert.ok([...from, ...to, step.dur].every(Number.isFinite) && step.dur > 0, `${n}.${i}`);
        if (!next) continue;
        assert.ok(Math.abs(next.from - step.from - step.dur) < 1e-9);
        assert.ok(Math.hypot(...next.at(0).map((v, k) => v - to[k])) < 1e-6, `${n}.${i} jumps`);
      }
      for (const event of run.events) assert.ok(event.t >= 0 && event.t <= run.dur + 1e-9, `${n} ${event.type}`);
    }
    // Every 240th of a second it has moved no further than a falling marble can.
    const [run] = runs;
    let before = placeAt(run, 0);
    for (let t = 1 / 240; n % 5 === 0 && t < run.dur + 0.1; t += 1 / 240) {
      const now = placeAt(run, t), far = Math.hypot(...now.map((v, k) => v - before[k]));
      assert.ok(far < 13 / 240, `${n} at ${t}: ${far * 240}`);
      assert.ok(Math.abs(now[0]) < wall.size.cols / 2 + 0.1 && now[1] < wall.size.rows / 2 + 1.8, `${n} left the wall`);
      before = now;
    }
  }
  assert.ok(cups > 1000 && falls > 1000);
  assert.ok(long < 60, `${long}`);
});

test('the marble does what each part promises', () => {
  const wall = { ...makeWall(0, true), start: 3, cups: [], stars: [] }, { size } = wall, go = (list) => simulate(wall, list.reduce((all, [r, c, kind, dir]) => put(all, cellOf(size, r, c), part(kind, dir)), bare(size)), 1)[0];
  assert.equal(go([]).end.col, 3);
  assert.equal(go([[2, 3, 'ramp', 1]]).end.col, 3);
  assert.equal(go([[2, 3, 'ramp', 1], [2, 4, 'ramp', 1], [2, 5, 'ramp', 1]]).end.col, 5);
  assert.equal(go([[2, 3, 'wheel', -1]]).end.col, 2);
  assert.equal(go([[2, 3, 'bouncer', 1]]).end.col, 5);
  assert.equal(go([[2, 3, 'bell'], [4, 3, 'funnel']]).events.filter(({ type }) => ['bell', 'swirl'].includes(type)).length, 2);
  assert.equal(go([[2, 3, 'loop', 1], [2, 4, 'loop', 1]]).events.filter(({ type }) => type === 'loop').length, 2);
  // Two bouncers facing each other get tired of it.
  const catching = go([[2, 3, 'bouncer', 1], [2, 5, 'bouncer', -1]]);
  assert.equal(catching.events.filter(({ type }) => type === 'bounce').length, 5);
  assert.equal(catching.end.type, 'floor');
  // A balloon lifts it two rows and lets it go beside it. Two of them facing each other get tired of it.
  const lifted = go([[3, 3, 'balloon', 1]]);
  assert.equal(lifted.end.col, 4);
  assert.ok(lifted.dur > go([]).dur + 1.5);
  assert.equal(go([[3, 3, 'balloon', 1], [4, 4, 'balloon', -1]]).end.type, 'floor');
  // A cannon shoots as far as there is room, and a rocket track is quicker than a ramp.
  assert.equal(go([[2, 3, 'cannon', 1]]).end.col, 6);
  assert.equal(go([[2, 3, 'cannon', -1]]).end.col, 0);
  const slope = (kind) => go([[2, 3, kind, 1], [2, 4, 'ramp', 1], [2, 5, 'ramp', 1], [2, 6, 'ramp', 1]]);
  assert.ok(slope('boost').dur < slope('ramp').dur - 0.2);
  assert.equal(slope('tunnel').events.filter(({ type }) => type === 'tunnel').length, 1);
  assert.equal(slope('tunnel').dur, slope('ramp').dur);
  // The splitter takes turns.
  const ends = simulate(wall, put(bare(size), cellOf(size, 1, 3), part('splitter', 1)), 4).map((run) => run.end.col);
  assert.deepEqual(ends, [4, 2, 4, 2]);
  // Music plays left to right or right to left, once for each square.
  const tune = go([[1, 3, 'music', -1], [1, 2, 'music', -1]]).events.filter(({ type }) => type === 'tune');
  assert.deepEqual(tune.map(({ col }) => col), [3, 2]);
});

test('three hundred walls can all be solved, and are not solved already', () => {
  const seen = new Set();
  for (const big of [true, false]) for (let n = 0; n < 150; n += 1) {
    const wall = makeWall(n, big), empty = bare(wall.size);
    assert.ok(solved(wall, wall.guide), `${n}`);
    assert.ok(!solved(wall, empty), `${n}`);
    assert.ok(wall.guide.every((one) => !one || kindsFor(big).includes(one.kind)));
    assert.ok(wall.cups.length >= 1 && new Set(wall.cups.map(({ col }) => col)).size === wall.cups.length);
    assert.ok(wall.start > 0 && wall.start < wall.size.cols - 1);
    if (!big) assert.ok(count(wall.guide) <= 10);
    // Tapping the glowing square again and again is never over at once.
    if (n % 5 === 0) { let parts = empty, taps = 0; while (!solved(wall, parts)) { const next = suggest(wall, parts); parts = put(parts, next.cell, next.part); taps += 1; } assert.ok(taps >= 4 && taps <= 19, `${n} ${taps}`); }
    seen.add(`${wall.goal.id}${wall.theme}`);
    assert.equal(makeWall(n, big), wall);
  }
  for (const id of GOAL_ORDER) assert.ok(GOALS[id] && THEMES.some((theme) => seen.has(`${id}${theme}`)));
  assert.ok(THEMES.length >= 4);
});

test('his own wall takes anything, and the wand fills it with something that works', () => {
  for (const big of [true, false]) for (let n = 0; n < 60; n += 1) {
    const wall = ownWall(big, 1 + (n % (big ? 6 : 4))), after = surprise(wall, n, kindsFor(big)), [run] = simulate(wall, after);
    assert.ok(count(after) > 5 && after.every((one) => !one || kindsFor(big).includes(one.kind)), `${n}`);
    assert.ok(run.end && new Set(after.filter(Boolean).map(({ kind }) => kind)).size > 2, `${n}`);
    assert.equal(suggest(wall, after) === null || goalCount(wall, run.events) === 0, true);
  }
});

test('every marble can be won, one at a time', () => {
  assert.equal(skinsFor(0).length, 3);
  assert.equal(skinsFor(999).length, SKINS.length);
  assert.equal(SKIN_IDS.filter((id, i) => i > 2 && newSkin(SKINS[i].need) === id).length, SKINS.length - 3);
  assert.equal(newSkin(0), null);
});

test('the wand always builds a run that works, whatever is there', () => {
  const random = dice(5);
  let kept = 0, had = 0;
  for (let n = 0; n < 2400; n += 1) {
    const big = n % 2 === 0, wall = makeWall(n % 84, big), parts = scribble(random, wall.size, kindsFor(big), n % 7 ? crowd(random) * 0.6 : 1);
    const done = complete(wall, parts);
    assert.ok(solved(wall, done), `${n} ${wall.goal.id}`);
    assert.ok(goalCount(wall, simulate(wall, done, marblesFor(wall, 1)).flatMap((run) => run.events)) === wall.goal.need);
    assert.equal(complete(wall, done), done);
    had += count(parts); kept += parts.filter((one, cell) => one && same(one, done[cell])).length;
    const next = suggest(wall, parts);
    if (solved(wall, parts)) assert.equal(next, null); else assert.ok(next.cell >= 0 && !same(next.part, parts[next.cell]));
  }
  // Most of what the child built is still there.
  assert.ok(kept / had > 0.6, `${kept / had}`);
});

test('following the glowing square always reaches the goal', () => {
  const random = dice(77);
  for (let n = 0; n < 160; n += 1) {
    const big = n % 4 === 0, wall = makeWall(n % 50, big);
    let parts = scribble(random, wall.size, kindsFor(big), n % 3 ? 0.12 : 0), turn = 0;
    for (; turn < 80; turn += 1) { const next = suggest(wall, parts); if (!next) break; parts = put(parts, next.cell, next.part); }
    assert.ok(solved(wall, parts), `${n} after ${turn}`);
  }
});

test('the dotted line follows the marble, and changes come in its order', () => {
  const wall = makeWall(1, false), [run] = simulate(wall, wall.guide), dots = trail(wall.size, run);
  assert.ok(dots.length > 20 && dots.every((dot) => dot.every(Number.isFinite)));
  const list = changes(wall, bare(wall.size), wall.guide), order = visited(wall.size, run);
  assert.equal(list.length, count(wall.guide));
  assert.deepEqual(list.map(({ cell }) => order.indexOf(cell)), list.map(({ cell }) => order.indexOf(cell)).sort((a, b) => a - b));
});

test('a saved run survives, and a damaged one becomes a fresh game', () => {
  const storage = memory(), save = { ...newRun(true), wall: 12, theme: 'space', parts: makeWall(12, true).guide, marbles: 3, won: true, skin: 'earth', other: surprise(ownWall(true, 2), 4, KINDS) };
  assert.ok(writeRun('amari', save, storage));
  assert.deepEqual(readRun('amari', true, storage), save);
  assert.deepEqual(readRun('askia', false, storage), newRun(false));
  const raw = storage.getItem('amari_marble_v1');
  // Askia's smaller wall can never open a part he does not have.
  storage.setItem('askia_marble_v1', JSON.stringify({ version: 2, wall: 3, parts: [[2, KINDS.indexOf('splitter'), 1]], other: [] }));
  assert.deepEqual(readRun('askia', false, storage), { ...newRun(false), wall: 3 });
  // His own wall comes back as it was, with the puzzle waiting behind it.
  const mine = { ...save, own: true, won: false, start: 5, parts: save.other, other: save.parts };
  writeRun('amari', mine, storage);
  assert.deepEqual(readRun('amari', true, storage), mine);
  // From before the walls were made again he keeps his place, and nothing else that no longer fits.
  storage.setItem('amari_marble_v1', JSON.stringify({ version: 1, wall: 9, theme: 'snow', marbles: 5, won: true, parts: [[1, 0, 1]] }));
  assert.deepEqual(readRun('amari', true, storage), { ...newRun(true), wall: 9, theme: 'snow', marbles: 5 });
  for (const broken of ['{oops', 'null', '3', '[]', '{}', JSON.stringify({ ...JSON.parse(raw), version: 3 }), JSON.stringify({ ...JSON.parse(raw), wall: -1 }), JSON.stringify({ ...JSON.parse(raw), wall: 1.5 }),
    ]) {
    storage.setItem('amari_marble_v1', broken);
    assert.deepEqual(readRun('amari', true, storage), newRun(true), broken);
  }
  for (const parts of [[[0, 0]], [[99, 0, 1]], [[0, 0, 1], [0, 1, 1]], [[1, 44, 1]], [[1, 1, 7]], ['x'], 'parts', null]) for (const where of ['parts', 'other']) {
    storage.setItem('amari_marble_v1', JSON.stringify({ ...JSON.parse(raw), [where]: parts }));
    assert.deepEqual(readRun('amari', true, storage), { ...newRun(true), wall: 12, theme: 'space', marbles: 3 });
  }
  storage.setItem('amari_marble_v1', JSON.stringify({ ...JSON.parse(raw), marbles: 400, theme: 'mars', won: 'yes', skin: 'mud', start: 99 }));
  assert.deepEqual(readRun('amari', true, storage), { ...save, marbles: 1, theme: null, won: false, skin: 'swirl', start: 2 });
  // Any saved text, however torn, opens as something that can be played.
  const random = dice(3);
  for (let n = 0; n < 1500; n += 1) {
    const at = Math.floor(random() * raw.length), torn = raw.slice(0, at) + (random() < 0.5 ? '' : String.fromCharCode(33 + Math.floor(random() * 90))) + raw.slice(at + 1 + Math.floor(random() * 5));
    storage.setItem('amari_marble_v1', torn);
    const got = readRun('amari', true, storage);
    assert.equal(got.parts.length, got.own ? 56 : 42);
    assert.ok(simulate(got.own ? ownWall(true, got.start) : makeWall(got.wall, true), got.parts, got.marbles).every((run) => run.end));
  }
  assert.equal(writeRun('amari', save, { setItem() { throw new Error('full'); } }), false);
  assert.deepEqual(readRun('amari', true, { getItem() { throw new Error('blocked'); } }), newRun(true));
});

test('every button has a name, a spoken reason, a voice and a sound', () => {
  const screen = readFileSync(new URL('../src/components/little/games/marble/MarbleRun.jsx', import.meta.url), 'utf8');
  const used = [...screen.matchAll(/(?:data-tell|[^-]tell)="([a-z]+)"/g)].map(([, id]) => id);
  for (const [, a, b] of screen.matchAll(/tell=\{save\.own \? '([a-z]+)' : '([a-z]+)'\}/g)) used.push(a, b);
  assert.ok(new Set(used).size >= 14, used.join());
  for (const id of [...used, ...KINDS]) {
    assert.ok(TELL[id]?.word.length <= 8 && TELL[id].line, id);
    assert.ok(tellTime(TELL[id].line) < 8000, id);
  }
  // Every wall has something to say, and every line is in the list to record.
  for (const big of [true, false]) for (let n = 0; n < 40; n += 1) for (const amari of [true, false]) assert.ok(MARBLE_LINES.includes(goalLine(makeWall(n, big), amari)), `${n}`);
  assert.ok(THEMES.every((theme) => PLACE_NAMES[theme]) && MARBLES.every((n) => COUNTS[n]));
  assert.ok(MARBLE_LINES.every((line) => line.length > 4 && SPOKEN_LINES.includes(line)));
  assert.equal(new Set(MARBLE_LINES).size, MARBLE_LINES.length);
  const cues = [...screen.matchAll(/(?:playSfx\?\.\(|: )'([a-z]+)'/gi)].map(([, name]) => name).filter((name) => getGameSoundCue(name));
  assert.ok(['tock', 'plop', 'boing', 'whee', 'swirl', 'whirr', 'tunnel', 'rise', 'boom', 'launch'].every((name) => cues.includes(name)));
  for (let i = 0; i < 8; i += 1) assert.ok(getGameSoundCue(`bell${i}`));
  for (let col = 0; col < OWN_SIZES.big.cols; col += 1) for (const way of ['Up', 'Down']) {
    // One square of music is over before the marble reaches the next.
    const { notes } = getGameSoundCue(`tune${way}${col}`);
    assert.ok(notes.length === 3 && Math.max(...notes.map(({ start, duration }) => start + duration + 0.09)) < 1 / 2.1);
  }
});
