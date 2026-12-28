import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ROUNDS,
  SINGERS,
  TOP,
  TRICKS,
  WHO,
  endOf,
  newShow,
  planTrick,
  readShow,
  saveShow,
  trickDone,
  trickOf,
} from '../src/components/games/memory/show/showPlan.js';
import { SHOW_LINES, SHOW_SAY, TRICK_PIC, thatIs, thereIs, whereIs } from '../src/components/games/memory/show/showWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';
import { commitPlayerReward, rewardClaimToken } from '../src/data/playerRewards.js';

const box = () => {
  const kept = new Map();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, String(v)) };
};
const every = (kind, look) => {
  for (const little of [true, false])
    for (let level = 0; level <= TOP; level += 1)
      for (let seed = 1; seed <= 400; seed += 1) {
        const plan = planTrick(kind, { little, level, seed });
        assert.equal(plan.rounds.length, ROUNDS);
        plan.rounds.forEach((round, r) => look(round, { little, level, r, seed }));
      }
};
const different = (list) => assert.equal(new Set(list).size, list.length, list.join());

test('the four tricks take turns, and never the same one twice running', () => {
  for (let n = 0; n < 400; n += 1) assert.notEqual(trickOf(n), trickOf(n + 1));
  for (let n = 0; n < 400; n += 4) different([0, 1, 2, 3].map((i) => trickOf(n + i)));
  TRICKS.forEach((kind) => assert.ok(TRICK_PIC[kind], kind));
});

test('cups: whoever is asked for is under one of them, and has really moved', () => {
  const at = { little: new Set(), big: new Set() };
  every('cups', ({ many, hidden, swaps, ask }, { little }) => {
    different(hidden.map((one) => one.at));
    different(hidden.map((one) => one.id));
    hidden.forEach((one) => assert.ok(one.at >= 0 && one.at < many && WHO.includes(one.id)));
    swaps.forEach(([a, b]) => assert.ok(a !== b && Math.max(a, b) < many && Math.min(a, b) >= 0));
    for (let i = 1; i < swaps.length; i += 1) assert.notDeepEqual([...swaps[i]].sort(), [...swaps[i - 1]].sort());
    const from = hidden.find((one) => one.id === ask).at;
    assert.ok(swaps[0].includes(from));
    at[little ? 'little' : 'big'].add(endOf({ swaps }, from));
  });
  assert.equal(at.little.size, 3);
  assert.equal(at.big.size, 4);
});

test('gone: exactly one is missing, and only that one of the choices was ever there', () => {
  every('gone', ({ all, gone, left, choices }) => {
    different(all);
    different(choices);
    assert.ok(choices.includes(gone) && choices.length >= 2);
    assert.deepEqual(
      choices.filter((id) => all.includes(id)),
      [gone],
    );
    assert.equal(left.length, all.length);
    assert.deepEqual(left.filter(Boolean).sort(), all.filter((id) => id !== gone).sort());
  });
});

test('song: every round is one note longer, and begins like the one before', () => {
  every('song', ({ many, notes }, { little, r }) => {
    assert.ok(many <= SINGERS.length);
    notes.forEach((n, i) => {
      assert.ok(n >= 0 && n < many);
      if (little && i) assert.notEqual(n, notes[i - 1]);
    });
    assert.ok(notes.length >= r + 1);
  });
  const { rounds } = planTrick('song', { little: false, level: 1, seed: 5 });
  assert.deepEqual(rounds[1].notes.slice(0, -1), rounds[0].notes);
});

test('doors: everybody has one door, and is asked for once at most', () => {
  every('doors', ({ who, asks }) => {
    different(who);
    different(asks);
    assert.ok(asks.length < who.length && asks.every((id) => who.includes(id)));
  });
});

test('two easy tricks make it harder, two hard ones easier, and it stays inside', () => {
  let show = newShow();
  show = trickDone(show, 0);
  assert.equal(show.level, 0);
  show = trickDone(show, 1);
  assert.equal(show.level, 1);
  for (let i = 0; i < 9; i += 1) show = trickDone(show, 0);
  assert.equal(show.level, TOP);
  for (let i = 0; i < 9; i += 1) show = trickDone(show, 9);
  assert.equal(show.level, 0);
  assert.equal(show.n, 20);
  assert.equal(show.turn, 'cards');
});

test('the show is kept, each boy his own, and nonsense is not', () => {
  const store = box(),
    mine = { n: 7, level: 2, streak: 1, turn: 'trick' };
  assert.ok(saveShow('amari', mine, store));
  assert.deepEqual(readShow('amari', store), mine);
  assert.deepEqual(readShow('askia', store), newShow());
  for (const bad of ['', 'null', '[]', '{"n":-1,"level":9,"streak":4,"turn":"x"}', '{"n":1.5}']) {
    assert.deepEqual(readShow('amari', { getItem: () => bad }), newShow(), bad);
  }
  assert.deepEqual(readShow('amari', null), newShow());
});

test('the star for a trick can be saved, and only once', () => {
  const store = box(),
    rewardToken = rewardClaimToken('memory', 'show-3'),
    first = commitPlayerReward('amari', undefined, 1, 'memory', store, { rewardToken });
  assert.equal(first.persisted, true);
  assert.equal(first.points, 1);
  assert.equal(commitPlayerReward('amari', first, 1, 'memory', store, { rewardToken }).points, 1);
});

test('all that is said has a voice', () => {
  const lines = [...Object.values(SHOW_SAY), ...WHO.flatMap((id) => [whereIs(id), thereIs(id), thatIs(id)])];
  lines.forEach((line) => {
    assert.ok(SHOW_LINES.includes(line), line);
    assert.ok(SPOKEN_LINES.includes(line), line);
  });
});
