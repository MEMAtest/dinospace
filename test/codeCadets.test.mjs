import assert from 'node:assert/strict';
import test from 'node:test';
import { cardAt, isBox, mendProgram, moveCount, put, putBox, take, times } from '../src/components/games/pip/cadetProgram.js';
import { STOPS, act, begin, culprit, simulate, solve } from '../src/components/games/pip/cadetRun.js';
import { MODES, SET, TOP_LEVEL, makeMission, stageOf } from '../src/components/games/pip/cadetMissions.js';
import { hint } from '../src/components/games/pip/cadetHint.js';
import { charge, finish, keepWork, missionOf, readCadet, writeCadet } from '../src/components/games/pip/cadetSave.js';
import { emptyPip } from '../src/components/games/pip/pipPlan.js';
import { bubbleSpot } from '../src/components/games/pip/cadetBubble.js';
import { createCadetPlay } from '../src/components/games/pip/cadetPlay.js';
import { noseOf } from '../src/components/little/games/blocks/blockLife.js';
import { codable, vehicleIn, READY, standOf } from '../src/components/games/pip/cadetBuilds.js';

const board = (rows, more = {}) => ({
  w: rows[0].length,
  h: rows.length,
  cells: rows.join(''),
  start: 0,
  dir: 1,
  goal: rows.join('').length - 1,
  tunnel: null,
  friend: null,
  gem: null,
  ...more,
});
const cards = (...list) => list.map((c) => ({ c }));
const memory = () => {
  const kept = new Map();
  return { kept, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
};

test('Pip drives, and stops at a rock, a pool or the edge', () => {
  const p = board(['..#', '~..', '...']);
  assert.equal(simulate(p, cards('right', 'down', 'right', 'down')).end, 'home');
  const bump = simulate(p, cards('right', 'right', 'up'));
  assert.deepEqual([bump.end, bump.list.length, bump.list.at(-1).place, bump.state.at], ['rock', 2, [1], 1]);
  assert.equal(simulate(p, cards('down')).end, 'pool');
  assert.equal(simulate(p, cards('up')).end, 'edge');
  assert.equal(simulate(p, cards('right')).end, 'short');
  assert.equal(simulate(p, []).end, 'empty');
  assert.equal(simulate(p, cards('fwd', 'tr', 'fwd', 'fwd', 'tl', 'fwd')).end, 'home');
});
test('a repeat box goes round, and its moves are counted', () => {
  const p = board(['....', '....', '....'], { start: 8, goal: 3 });
  const program = [
    { n: 3, body: ['right'] },
    { n: 2, body: ['up'] },
  ];
  assert.equal(moveCount(program), 5);
  assert.equal(simulate(p, program).end, 'home');
  assert.deepEqual(simulate(p, program).list.at(-1).place, [1, 0]);
});
test('lights, sensor and crystal are needed where they stand', () => {
  const dark = board(['...'], { tunnel: 1 });
  assert.equal(simulate(dark, cards('right', 'right')).end, 'dark');
  assert.equal(simulate(dark, cards('light', 'right', 'right')).end, 'home');
  const lost = board(['...', '...'], { goal: 2, friend: 4 });
  assert.equal(simulate(lost, cards('right', 'right')).end, 'left');
  assert.equal(simulate(lost, cards('right', 'scan', 'right')).end, 'home');
  assert.equal(act(lost, { ...begin(lost), at: 1 }, 'down').how, 'friend');
  const gem = board(['...', '...'], { goal: 2, gem: 3 });
  assert.equal(simulate(gem, cards('right', 'right')).end, 'left');
  assert.equal(simulate(gem, cards('down', 'up', 'right', 'right')).end, 'home');
});
test('the card to change is found, and only that one needs changing', () => {
  const p = board(['..#..', '.....'], { start: 5, goal: 9 });
  const wrong = cards('right', 'up', 'right', 'right', 'right');
  const bad = culprit(p, wrong);
  assert.deepEqual(bad.place, [1]);
  assert.equal(
    simulate(
      p,
      wrong.map((card, i) => (i === 1 ? { c: bad.put } : card)),
    ).end,
    'home',
  );
  const count = [{ n: 5, body: ['right'] }];
  assert.equal(culprit(board(['....#.'], { goal: 3 }), [{ n: 2, body: ['right'] }]).times, 3);
  assert.equal(culprit(board(['....'], { goal: 3 }), count), null);
});
test('cards are put down, replaced, taken away and boxed', () => {
  const more = { slots: 3, cap: 1 };
  let { program } = put([], 'right', more);
  ({ program } = put(program, 'up', more));
  assert.deepEqual(put(program, 'down', { ...more, pick: [0] }).program, cards('down', 'up'));
  const box = putBox(program, 3);
  assert.equal(box.open, 2);
  const filled = put(box.program, 'left', { ...more, open: box.open });
  assert.deepEqual([filled.program[2], filled.open], [{ n: 2, body: ['left'] }, null]);
  assert.equal(put(filled.program, 'up', more), null);
  assert.equal(putBox(filled.program, 3), null);
  assert.equal(times(filled.program, 2, 1)[2].n, 3);
  assert.equal(times(filled.program, 2, -5)[2].n, 1);
  assert.deepEqual(take(filled.program, [2, 0])[2], { n: 2, body: [] });
  assert.equal(take(filled.program, [0]).length, 2);
  assert.equal(cardAt(filled.program, [2, 0]), 'left');
  assert.equal(mendProgram([{ c: 'fly' }], 3), null);
  assert.deepEqual(mendProgram(filled.program, 3), filled.program);
});

test('every mission of every mode can be done, for both boys, at every level', () => {
  for (const little of [false, true])
    for (const mode of MODES)
      for (let stage = little ? 0 : 2; stage <= TOP_LEVEL; stage += 1)
        for (let seed = 1; seed <= 12; seed += 1) {
          const at = `${little ? 'askia' : 'amari'} ${mode} stage ${stage} seed ${seed}`,
            z = makeMission({ mode, stage, seed: seed * 977, little }),
            run = simulate(z.board, z.way);
          assert.equal(run.end, 'home', at);
          assert.ok(z.way.length <= z.slots && z.slots <= 11, `${at} has no room`);
          assert.ok(
            z.way.every((card) => (isBox(card) ? card.body.every((c) => z.commands.includes(c)) : z.commands.includes(card.c))),
            `${at} needs a key he has not got`,
          );
          assert.notEqual(simulate(z.board, z.program).end, 'home', `${at} is done before he begins`);
          if (little) {
            assert.ok(!z.commands.includes('fwd'), `${at} turns`);
            assert.ok(z.board.w * z.board.h <= 16, `${at} is a big board`);
          }
          if (mode === 'repeat') assert.ok(solve(z.board, z.commands).length > z.slots, `${at} needs no repeat`);
          if (mode === 'fix') {
            const bad = simulate(z.board, z.program);
            assert.ok(STOPS.has(bad.end), `${at} ${bad.end}`);
            const found = culprit(z.board, z.program);
            assert.ok(found?.place && (found.put || found.times), `${at} cannot be mended by one change`);
          }
          assert.deepEqual(makeMission({ mode, stage, seed: seed * 977, little }), z, `${at} is not the same twice`);
        }
});
test('missions differ from one time to the next and get harder, Amari starting further on', () => {
  for (const mode of MODES) {
    const many = new Set(
      Array.from({ length: 8 }, (_, i) => JSON.stringify(makeMission({ mode, stage: 3, seed: i + 1, little: false }).board)),
    );
    assert.ok(many.size >= 7, mode);
  }
  assert.ok(stageOf(0, false) > stageOf(0, true));
  assert.ok(stageOf(200, true) <= TOP_LEVEL);
  const long = (stage) => makeMission({ mode: 'plan', stage, seed: 4, little: true }).way.length;
  assert.ok(long(0) < long(9));
});
test('following the pointing hand finishes every mission, and it never changes a card itself', () => {
  for (const little of [false, true])
    for (const mode of MODES)
      for (let seed = 1; seed <= 25; seed += 1) {
        const mission = makeMission({ mode, stage: (seed % (TOP_LEVEL - 2)) + 2, seed: seed * 131, little });
        let program = mission.program,
          pick = null,
          open = null,
          left = 60;
        // Something silly is there already.
        if (mode === 'plan') program = cards(mission.commands.at(-1), mission.commands[0]);
        for (; left && simulate(mission.board, program).end !== 'home'; left -= 1) {
          const was = JSON.stringify(program),
            h = hint(mission, program, { pick, open });
          assert.equal(JSON.stringify(program), was);
          if (h.key === 'delete') {
            program = take(program, h.card);
            pick = open = null;
          } else if (h.key === 'plus' || h.key === 'minus') program = times(program, h.card[0], h.key === 'plus' ? 1 : -1);
          else if (h.key === 'repeat') ({ program, open } = putBox(program, mission.slots));
          else if (h.key && h.key !== 'run') {
            const made = put(program, h.key, { pick, open, slots: mission.slots, cap: mission.cap });
            assert.ok(made, `${mode} ${seed} no room`);
            ({ program, open } = made);
            pick = null;
          } else if (h.card) {
            pick = h.card;
            open =
              isBox(program[h.card[0]]) && h.card.length === 1 && program[h.card[0]].body.length < mission.cap ? h.card[0] : null;
          } else break;
        }
        assert.equal(simulate(mission.board, program).end, 'home', `${little} ${mode} ${seed} ${JSON.stringify(program)}`);
      }
});

test('progress is kept on the tablet, and a programme half made is still there', () => {
  const storage = memory();
  let save = readCadet('amari', storage, () => 0.4);
  save = keepWork(save, 'plan', cards('right'));
  save.build = 'start:rover';
  writeCadet('amari', save, storage);
  assert.deepEqual(readCadet('amari', storage), save);
  assert.deepEqual(missionOf(save, 'plan', false).program, cards('right'));
  const after = finish(save, 'plan', () => 0.5);
  assert.deepEqual([after.done.plan, after.work.plan], [1, null]);
  assert.notEqual(after.seed.plan, save.seed.plan);
  storage.kept.set('amari_code_cadets_v1', '{"v":1,"done":{"plan":-3},"work":{"plan":[{"c":"fly"}]},"build":"<x>"}');
  const mended = readCadet('amari', storage, () => 0.1);
  assert.deepEqual([mended.done.plan, mended.build, missionOf(mended, 'plan', false).program], [0, null, []]);
  assert.equal(SET, 4);
});
test('three missions wake the next machine', () => {
  let pip = emptyPip();
  const list = [0, 1, 2, 3].map(() => {
    const one = charge(pip);
    pip = one.pip;
    return [one.isle, one.total, one.woke];
  });
  assert.deepEqual(list, [
    [0, 1, false],
    [0, 2, false],
    [0, 3, true],
    [1, 1, false],
  ]);
  assert.equal(pip.hat, 1);
});

// ---- the game itself: nothing moves until Run or Step ------------------------------------------------------------
function table(mission, program = []) {
  const seen = { said: [], played: [], wins: 0, wrongs: 0, jobs: [] };
  let ui = null;
  const world = { lay() {}, home() {}, stopped() {}, cheer() {}, ghost() {}, play: (event) => seen.played.push(event.how) };
  const game = createCadetPlay({
    mission,
    program,
    world,
    talk: {
      say: (...a) => seen.said.push(...a.filter(Boolean)),
      soon: (ms, run) => seen.jobs.push(run),
      stop: () => (seen.jobs.length = 0),
    },
    sfx() {},
    show: (next) => (ui = next),
    onWon: () => (seen.wins += 1),
    onWrong: () => (seen.wrongs += 1),
  });
  game.start();
  const settle = () => {
    for (let i = 0; i < 400 && seen.jobs.length; i += 1) seen.jobs.shift()();
  };
  return { game, seen, settle, ui: () => ui };
}
const straight = {
  mode: 'plan',
  little: false,
  board: board(['...', '.#.'], { goal: 2 }),
  way: cards('right', 'right'),
  program: [],
  commands: ['up', 'right', 'down', 'left'],
  slots: 4,
  cap: 1,
  seed: 1,
};

test('putting cards down moves nothing; Run does, and a win is counted once', () => {
  const t = table(straight);
  t.game.press('right');
  t.game.press('right');
  t.settle();
  assert.deepEqual(t.seen.played, []);
  t.game.run();
  t.game.run();
  t.game.step();
  t.game.press('left');
  t.settle();
  assert.deepEqual([t.seen.played, t.seen.wins, t.ui().status, t.ui().program.length], [['drive', 'drive'], 1, 'won', 2]);
});
test('Step does one card each time, and Undo takes the last change back', () => {
  const t = table(straight);
  t.game.press('right');
  t.game.press('down');
  t.game.undo();
  assert.deepEqual(t.ui().program, cards('right'));
  t.game.press('right');
  t.game.step();
  t.game.step(); // still moving: one press, one card
  t.settle();
  assert.equal(t.seen.played.length, 1);
  assert.equal(t.ui().status, 'stepping');
  t.game.step();
  t.settle();
  assert.deepEqual([t.seen.played.length, t.seen.wins], [2, 1]);
});
test('at a rock he stops, the card lights up, and the next arrow changes just that card', () => {
  const t = table(straight);
  for (const c of ['right', 'down', 'right']) t.game.press(c);
  t.game.run();
  t.settle();
  assert.deepEqual(
    [t.ui().status, t.ui().bad, t.ui().pick, t.ui().bubble.text, t.seen.wrongs],
    ['stopped', [1], [1], 'A rock is in the way.', 1],
  );
  t.game.press('right');
  assert.deepEqual([t.ui().program, t.ui().bad, t.ui().status], [cards('right', 'right', 'right'), null, 'edit']);
});
test('an empty programme is asked for a card, and a full one says so', () => {
  const t = table(straight);
  t.game.run();
  assert.equal(t.seen.said.at(-1), 'Put down a card first!');
  for (let i = 0; i < 6; i += 1) t.game.press('left');
  assert.equal(t.ui().program.length, 4);
  assert.equal(t.seen.said.at(-1), 'That is all the cards. Press go, or change one!');
});

test('a build that can go is picked out of the board, without the scenery', () => {
  for (const { id, make } of READY) {
    const found = codable(make())?.blocks;
    assert.ok(found?.length >= 6, id);
    assert.ok(
      found.every((b) => !['tree', 'road'].includes(b.k)),
      id,
    );
  }
  assert.equal(vehicleIn([{ k: 'block', x: 0, y: 0, z: 0, c: 'red', r: 0 }]), null);
  assert.equal(vehicleIn([]), null);
});

test('a build drives nose first, whichever way round he made it', () => {
  const at = (k, x, y, z, r = 0) => ({ k, x, y, z, c: 'red', r });
  const long = (swap) =>
    [0, 1, 2].flatMap((n) => [at('tyre', swap ? 0 : n, 0, swap ? n : 0), at('block', swap ? 0 : n, 1, swap ? n : 0)]);
  assert.equal(noseOf(standOf(long(false))), 0);
  assert.equal(noseOf(standOf(long(true))), Math.PI / 2);
  assert.equal(noseOf(standOf([...long(false), at('cabin', 1, 2, 0, 2)])), Math.PI, 'the way its cabin looks');
  assert.equal(noseOf(standOf([at('car', 4, 0, 4, 3)])), (3 * Math.PI) / 2);
  for (const k of ['tyre', 'tread', 'wheel']) assert.ok(vehicleIn([at(k, 0, 0, 0), at('block', 0, 1, 0)]), k);
});

test('an empty box always waits for its arrow, also after Delete, Undo and coming back later', () => {
  const mission = { ...straight, mode: 'repeat', slots: 1, way: [{ n: 2, body: ['right'] }] };
  const { game, ui } = table(mission);
  game.box();
  game.press('up');
  game.select([0, 0]);
  game.remove();
  game.press('right');
  assert.deepEqual(ui().program, [{ n: 2, body: ['right'] }]);
  game.undo();
  game.press('right');
  assert.deepEqual(ui().program, [{ n: 2, body: ['right'] }]);
  const later = table(mission, [{ n: 2, body: [] }]);
  later.game.press('right');
  assert.deepEqual(later.ui().program, [{ n: 2, body: ['right'] }]);
});

test('in the dark no card is blamed: a hole waits in front of it, and the lights go in there', () => {
  const mission = {
    ...straight,
    mode: 'make',
    board: board(['...'], { goal: 2, tunnel: 1 }),
    commands: [...straight.commands, 'light'],
    way: cards('light', 'right', 'right'),
    slots: 5,
    tasks: { tunnel: true },
  };
  const { game, seen, settle, ui } = table(mission, cards('right', 'right'));
  game.run();
  settle();
  assert.equal(ui().bad, null);
  assert.equal(ui().before, 0);
  assert.equal(hint(mission, ui().program, { before: 0 }).key, 'light');
  game.press('light');
  assert.deepEqual(ui().program, cards('light', 'right', 'right'));
  assert.equal(ui().before, null);
  game.run();
  settle();
  assert.equal(seen.wins, 1);
});

test('the lights and the sensor go in front of a chosen move; an arrow takes its place', () => {
  const made = put(cards('up', 'right'), 'scan', { pick: [1], slots: 4 });
  assert.deepEqual(made.program, cards('up', 'scan', 'right'));
  assert.deepEqual(put(cards('up', 'right'), 'left', { pick: [1], slots: 4 }).program, cards('up', 'left'));
  assert.deepEqual(put(cards('up', 'right'), 'scan', { pick: [1], slots: 2 }).program, cards('up', 'scan'));
});

test('a tunnel can never be driven round with the cards that he has', () => {
  let seen = 0;
  for (const little of [false, true])
    for (let stage = 0; stage <= TOP_LEVEL; stage += 1)
      for (let seed = 1; seed <= 30; seed += 1) {
        const { board: b, commands, slots } = makeMission({ mode: 'make', stage, seed: seed * 17, little });
        if (b.tunnel === null) continue;
        seen += 1;
        const round = solve(
          b,
          commands.filter((c) => c !== 'light'),
        );
        assert.ok(!round || round.length > slots, `${little} ${stage} ${seed}`);
      }
  assert.ok(seen > 300);
});

test('the words hide neither him nor the thing that stopped him', () => {
  const size = { w: 250, h: 52 };
  const at = (x, y) => ({ x0: x - 35, x1: x + 35, y0: y - 80, y1: y + 10 });
  const apart = (a, b) => a.x1 <= b.x0 || a.x0 >= b.x1 || a.y1 <= b.y0 || a.y0 >= b.y1;
  for (const room of [
    { w: 720, h: 520 },
    { w: 780, h: 380 },
  ])
    for (let x = 60; x < room.w - 50; x += 40)
      for (let y = 40; y < room.h - 10; y += 30)
        for (const [dx, dy] of [
          [0, 0],
          [90, 0],
          [-90, 0],
          [0, 75],
          [0, -75],
        ]) {
          const robot = at(x, y),
            thing = at(x + dx, y + dy),
            s = bubbleSpot({ robot, thing, room, size }),
            top = s.at === 'above' ? s.y - 16 - size.h : s.at === 'below' ? s.y : s.y - size.h / 2,
            box = { x0: s.x - 125, x1: s.x + 125, y0: top, y1: top + size.h };
          assert.ok(apart(box, robot), `${JSON.stringify(room)} ${x} ${y} ${dx} ${dy} ${s.at}`);
          assert.ok(box.x0 >= 0 && box.x1 <= room.w && box.y0 >= 0 && box.y1 <= room.h);
        }
});
