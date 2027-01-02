// Code Cadets and the moving parts: a machine that he built opens the gate on the way.
import assert from 'node:assert/strict';
import test from 'node:test';
import { put } from '../src/components/games/pip/cadetProgram.js';
import { act, begin, holeIn, nextTo, simulate, solve } from '../src/components/games/pip/cadetRun.js';
import { TOP_LEVEL, makeMission } from '../src/components/games/pip/cadetMissions.js';
import { hint } from '../src/components/games/pip/cadetHint.js';
import { READY, buildsFor, codable } from '../src/components/games/pip/cadetBuilds.js';
import { bring, brought, taken } from '../src/components/games/pip/cadetDoor.js';
import { choose, emptyCadet, keepWork, missionOf } from '../src/components/games/pip/cadetSave.js';
import { createMachine } from '../src/components/little/games/blocks/blockMachine.js';
import { newSave, withNew, writeSave } from '../src/components/little/games/blocks/blockStore.js';

const cards = (...list) => list.map((c) => ({ c }));
const ready = (id) => READY.find((one) => one.id === id).make();
// .M.
// s-g*   (he starts bottom left, the machine is above the second square, and the gate is the third)
const board = {
  w: 4,
  h: 2,
  cells: '........',
  start: 4,
  dir: 1,
  goal: 7,
  tunnel: null,
  friend: null,
  gem: null,
  machine: 1,
  gate: 6,
  across: true,
};

test('the gate stays shut until the machine is started from beside it', () => {
  assert.equal(simulate(board, cards('right', 'right', 'right')).end, 'gate');
  assert.equal(simulate(board, cards('work', 'right', 'right', 'right')).end, 'gate', 'too far from the machine');
  assert.equal(simulate(board, cards('right', 'work', 'right', 'right')).end, 'home');
  assert.equal(simulate(board, cards('right', 'up')).end, 'machine');
  const near = { ...begin(board), at: 5 };
  assert.deepEqual([act(board, near, 'work').got, act(board, { ...near, open: true }, 'work').got], ['machine', null]);
});
test('what is missing goes in front of the move beside the machine', () => {
  const run = simulate(board, cards('right', 'right', 'right'));
  assert.equal(holeIn(board, run), 1);
  assert.deepEqual(
    put(cards('right', 'right', 'right'), 'work', { before: 1, slots: 5 }).program,
    cards('right', 'work', 'right', 'right'),
  );
});

const all = (each) => {
  for (const little of [false, true])
    for (let stage = 0; stage <= TOP_LEVEL; stage += 1)
      for (let seed = 1; seed <= 40; seed += 1)
        each(makeMission({ mode: 'make', stage, seed: seed * 17, little, works: true }), `${little} ${stage} ${seed}`);
};
test('every mission with a machine can be done, and only by starting it', () => {
  all((z, at) => {
    const b = z.board;
    assert.equal(simulate(b, z.way).end, 'home', at);
    assert.ok(z.way.length <= z.slots && z.slots <= 11 && z.commands.length <= 6, at);
    const round = solve(b, z.commands.filter((c) => c !== 'work')); // prettier-ignore
    assert.ok(!round || round.length > z.slots, `${at} the gate can be driven round`);
    assert.equal(
      new Set([b.start, b.goal, b.gate, b.machine, b.tunnel ?? -1, b.friend ?? -2]).size,
      6,
      `${at} two things on one square`,
    );
    for (const c of [b.start, b.goal, b.gate, b.machine]) assert.equal(b.cells[c], '.', at);
    assert.ok(
      [0, 1, 2, 3].some((d) => nextTo(b, b.machine, d) >= 0),
      at,
    );
  });
});
test('the pointing hand finishes them, from nothing and when the start was forgotten', () => {
  const follow = (z, from, at) => {
    let program = from,
      pick = null;
    for (let left = 70; left && simulate(z.board, program).end !== 'home'; left -= 1) {
      const h = hint(z, program, { pick });
      if (h.key && h.key !== 'run') {
        const made = put(program, h.key, { pick, slots: z.slots, cap: z.cap });
        assert.ok(made, `${at} no room`);
        ({ program } = made);
        pick = null;
      } else if (h.card) pick = h.card;
      else break;
    }
    assert.equal(simulate(z.board, program).end, 'home', `${at} ${JSON.stringify(program)}`);
    return program;
  };
  all((z, at) => {
    assert.ok(follow(z, [], at).length <= z.way.length, `${at} a detour`);
    follow(z, z.way.filter((card) => card.c !== 'work'), at); // prettier-ignore
  });
});

test('a machine stays where it is, a vehicle drives, and a plain wall is neither', () => {
  for (const id of ['windmill', 'drawbridge']) {
    const found = codable(ready(`start:${id}`));
    assert.deepEqual([found.still, found.works], [true, true], id);
  }
  assert.ok(
    codable(ready('start:drawbridge')).blocks.some((b) => b.k === 'water'),
    'the water comes along',
  );
  assert.deepEqual([codable(ready('start:rover')).still, codable(ready('start:rover')).works], [false, false]);
  const b = (k, x, y, r = 0) => ({ k, x, y, z: 0, c: 'red', r });
  const crane = codable([
    b('tyre', 0, 0),
    b('block', 1, 0),
    b('tyre', 2, 0),
    b('hinge', 2, 1),
    b('block', 3, 1),
    b('block', 4, 1),
  ]);
  assert.deepEqual([crane.still, crane.works], [false, true]);
  assert.equal(codable([b('block', 0, 0), b('block', 0, 1)]), null);
  assert.equal(codable([b('motor', 0, 0), b('block', 0, 1)]), null, 'a motor with nothing to turn');
});
test('a machine is back where it was when the board is set again', () => {
  const blocks = ready('start:drawbridge'),
    machine = createMachine(blocks, () => true);
  for (let i = 0; i < 60; i += 1) machine.step(1 / 30);
  assert.ok(machine.arms[0].angle > 0.3);
  machine.rest();
  assert.equal(machine.arms[0].angle, 0);
});
test('a creation that he brings along is on the chooser, however old it is', () => {
  const kept = new Map(),
    storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  let save = { ...newSave(), world: 'meadow' };
  for (let n = 1; n <= 9; n += 1) {
    const more = n % 2 ? [] : [{ k: 'lamp', x: 0, y: n, z: 0, c: 'yellow', r: 0 }];
    save = {
      ...save,
      ...withNew(
        save,
        [...ready(n % 2 ? 'start:rover' : 'start:windmill').map((b) => ({ ...b, x: b.x + 1, z: b.z + 1 })), ...more],
        n * 1000,
      ),
    };
  }
  writeSave('amari', save, storage);
  const first = `b${(1000).toString(36)}`;
  assert.ok(!buildsFor('amari', true, { storage }).some((one) => one.id === first));
  const list = buildsFor('amari', true, { storage, want: first });
  assert.ok(list.some((one) => one.id === first));
  assert.ok(list.some((one) => one.id === 'start:rover'));
  assert.ok(list.length <= 12);
  bring(first);
  assert.equal(brought(), first);
  taken();
  assert.equal(brought(), null);
});
test('another creation starts with an empty programme', () => {
  const save = keepWork({ ...emptyCadet(() => 0.3), build: 'start:rover' }, 'make', cards('right'));
  assert.deepEqual(missionOf(save, 'make', true, false).program, cards('right'));
  assert.deepEqual(missionOf(choose(save, 'start:windmill'), 'make', true, true).program, []);
  assert.equal(choose(save, 'start:rover'), save);
});
test('a programme never keeps a card that its mission has no button for', () => {
  const save = keepWork({ ...emptyCadet(() => 0.3), build: 'start:rover' }, 'make', cards('work', 'right'));
  assert.deepEqual(missionOf(save, 'make', true, false).program, []);
  assert.deepEqual(missionOf(save, 'make', true, true).program, cards('work', 'right'));
});
