import test from 'node:test';
import assert from 'node:assert/strict';
import { LITTLE, STICKER, littleIn, littlePlan } from '../src/components/games/worldquest/littlePlan.js';
import { bellAt, finishLittle, newLittle, nextLittle, readLittle, validLittle, writeLittle } from '../src/components/games/worldquest/littleStore.js';
import { LITTLE_LANDS, LITTLE_LINES, LITTLE_TALK } from '../src/components/games/worldquest/littleWords.js';
import { BIG, SMALL } from '../src/components/games/worldquest/questKinds.js';
import { PLACES, PLACE_IDS, scatter, seaFloor } from '../src/components/games/worldquest/questPlan.js';
import { MODELS } from '../src/components/games/worldquest/questModels.js';

const ids = Object.keys(LITTLE), every = (run) => { for (const id of ids) for (let visit = 0; visit < 6; visit += 1) run(littlePlan(id, visit), `${id} ${visit}`); };

test('three small missions in every place, each with two or three steps', () => {
  PLACE_IDS.forEach((place) => { assert.equal(littleIn(place).length, 3, place); assert.ok(LITTLE_LANDS[place]); });
  for (const { id, steps } of Object.values(LITTLE)) {
    const talk = LITTLE_TALK[id]; assert.ok(steps.length >= 2 && steps.length <= 3, id); assert.equal(talk.steps.length, steps.length, id); assert.equal(talk.done.length, steps.length, id); assert.equal(talk.facts.length, 1);
    steps.forEach((step, i) => { assert.ok(talk.steps[i], id); assert.equal(talk.done[i] === null, step.do === 'tap', `${id} ${i}`); assert.ok(['find', 'rub', 'lead', 'pick', 'gather', 'tap', 'pump'].includes(step.do), `${step.do} is too hard`); });
  }
  assert.deepEqual(Object.keys(LITTLE_TALK).sort(), [...ids].sort()); assert.equal(new Set(Object.values(STICKER)).size, ids.length);
});

test('nothing can be answered wrongly, and he never counts past three', () => every((made, name) => made.steps.forEach((step) => {
  if (step.do === 'pick') assert.deepEqual(step.options, [step.right], name);
  if (step.do === 'tap') assert.ok(step.n === 2 || step.n === 3, name);
  if (step.do === 'gather') assert.deepEqual([step.what.length, step.leave], [3, []], name);
  if (step.do === 'pump') assert.equal(step.n, 3, name);
  if (step.do === 'rub') assert.ok(step.n <= 9, name);
  assert.ok(!step.tracks && made.time !== 'night');
})));

test('everything is inside its place, close by, and has a model', () => every((made, name) => {
  const { half: [w, h], start } = PLACES[made.place], has = (id) => assert.ok(id === 'family' || MODELS.includes(id), `${name}: no model for ${id}`);
  const inside = ([x, y]) => { assert.ok(Math.abs(x) <= w - 3, name); if (made.place === 'ocean') assert.ok(y < 0 && y >= seaFloor(x) + 0.9, `${name} ${y} ${seaFloor(x)}`); else assert.ok(Math.abs(y) <= h - 2, name); };
  has(STICKER[made.id]);
  for (const step of made.steps) {
    if (step.do === 'find') { inside(step.at); if (step === made.steps[0]) assert.ok(Math.hypot(step.at[0] - start[0], step.at[1] - start[1]) < 25, name); }
    if (step.do === 'lead') inside(step.to);
    if (step.do === 'gather') scatter(made.place, 3, step.near, made.seed).forEach(inside);
    for (const id of [step.who, step.right, step.becomes, step.family === 'anemone' ? null : step.family, ...(step.what ?? [])]) if (id) has(id);
  }
}));

test('he goes round the world, and helps everybody once before anybody twice', () => {
  let save = newLittle(); const seen = [];
  for (let i = 0; i < ids.length; i += 1) { const place = bellAt(save), id = nextLittle(save, place); assert.notEqual(place, save.last && LITTLE[save.last].place); seen.push(id); save = finishLittle(save, id); assert.ok(validLittle(save)); }
  assert.equal(new Set(seen).size, 21); assert.equal(save.visits, 21);
});

test('his stickers come back, a broken save starts again, and his brother’s save is not touched', () => {
  const box = new Map(), storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }, save = finishLittle(newLittle(), 'sloth');
  assert.ok(writeLittle('askia', save, storage)); assert.deepEqual(readLittle('askia', storage), save); assert.deepEqual([...box.keys()], ['askia_little_quest_v1']);
  for (const bad of ['{', 'null', '[]', JSON.stringify({ ...save, done: { nope: 1 } }), JSON.stringify({ ...save, done: null }), JSON.stringify({ ...save, visits: -1 }), JSON.stringify({ ...save, extra: 1 })]) { box.set('askia_little_quest_v1', bad); assert.deepEqual(readLittle('askia', storage), newLittle()); }
  assert.equal(writeLittle('askia', save, { setItem() { throw Error('full'); } }), false);
});

test('both ways to play offer the same things', () => {
  assert.deepEqual(Object.keys(BIG).sort(), Object.keys(SMALL).sort());
  for (const kind of [BIG, SMALL]) for (const id of Object.keys(kind.missions)) { assert.ok(kind.arrive(id)); assert.ok(kind.hero(id)); assert.ok(kind.lines.includes(kind.arrive(id))); }
  assert.notEqual(BIG.token('turtle', 1), SMALL.token('turtle', 1));
});

test('every line is a few easy words', () => LITTLE_LINES.forEach((line) => { assert.ok(line.split(/\s+/).length <= 9, line); assert.ok(line.split(/[.!?]\s/).every((part) => part.split(/\s+/).length <= 8), line); }));
