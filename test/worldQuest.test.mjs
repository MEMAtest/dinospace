import test from 'node:test';
import assert from 'node:assert/strict';
import { FINDS, KEEP, MISSIONS, PLACES, PLACE_IDS, QUESTIONS, homeOf, missionsIn, plan, scatter, seaFloor, skeleton } from '../src/components/games/worldquest/questPlan.js';
import { alarmAt, doneIn, finishMission, newQuest, nextIn, readQuest, reviewFor, validQuest, writeQuest } from '../src/components/games/worldquest/questStore.js';
import { ASK, LANDS, MEET, PHOTO, PICTURE, PLACE_WORDS, QUEST_LINES, SEAS, TALK, WORD } from '../src/components/games/worldquest/questWords.js';

const every = (run) => { for (const id of Object.keys(MISSIONS)) for (const level of [0, 1, 2]) for (let visit = 0; visit < 8; visit += 1) run(plan(id, { level, visit }), `${id} ${level} ${visit}`); };

test('ten places with five missions each, and every step has its words', () => {
  assert.equal(PLACE_IDS.length, 10);
  for (const place of PLACE_IDS) assert.equal(missionsIn(place).length, 5);
  for (const { id, steps, place, sea } of Object.values(MISSIONS)) {
    const talk = TALK[id];
    assert.equal(talk.steps.length, steps.length, id); assert.equal(talk.done.length, steps.length, id); assert.equal(talk.facts.length, 3, id);
    steps.forEach((step, i) => assert.equal(Boolean(talk.steps[i]), step.do !== 'ask', `${id} ${i}`));
    assert.equal(steps.at(-1).do, 'ask'); assert.equal(place === 'ocean', Boolean(SEAS[sea]), id);
  }
});

test('every question belongs to one mission, and its right answer is one of its pictures', () => {
  assert.deepEqual(Object.keys(QUESTIONS).sort(), Object.keys(ASK).sort());
  for (const [q, options] of Object.entries(QUESTIONS)) { assert.ok(homeOf(q)); assert.equal(new Set(options).size, 3, q); options.forEach((id) => assert.ok(WORD[id], id)); }
});

test('every plan can be done, on every level and visit', () => every((made, name) => {
  const { half: [w, h] } = PLACES[made.place];
  const inside = ([x, y], who) => { assert.ok(Math.abs(x) <= w - 3, `${name} ${who} x`); if (made.place === 'ocean') assert.ok(y < 0 && y >= seaFloor(x) - 0.01, `${name} ${who} depth ${y} floor ${seaFloor(x)}`); else assert.ok(Math.abs(y) <= h - 2, `${name} ${who} y`); };
  for (const step of made.steps) {
    if (step.at && step.do === 'find') { inside(step.at, step.who); step.others.forEach(({ who, at }) => { inside(at, who); assert.ok(MEET[who], who); assert.ok(Math.hypot(at[0] - step.at[0], at[1] - step.at[1]) > 6, `${name} ${who} stands on ${step.who}`); }); }
    if (step.do === 'lead') inside(step.to, 'home');
    if (step.do === 'photo') step.spots.forEach(({ who, at }) => { inside(at, who); assert.ok(PHOTO[who]); });
    if (step.right) { assert.ok(step.options.includes(step.right), name); assert.equal(new Set(step.options).size, step.options.length, name); assert.ok(step.options.length >= 2); step.options.forEach((id) => assert.ok(WORD[id] && (id.startsWith('use') ? PICTURE[id] : true), id)); }
    if (step.do === 'fit') step.shapes.forEach((shape) => assert.ok(step.options.includes(shape)));
    if (step.do === 'count') assert.ok(step.options.includes(step.n));
    if (step.do === 'order') { assert.notDeepEqual(step.options, step.items, `${name} is already in order`); assert.deepEqual([...step.options].sort(), [...step.items].sort()); }
    if (step.do === 'gather') { const spots = scatter(made.place, step.what.length + step.leave.length, step.near ?? 12, made.seed); assert.equal(spots.length, step.what.length + step.leave.length); spots.forEach((at) => inside(at, 'thing')); }
  }
}));

test('he is asked again about what he missed, somewhere else', () => {
  let save = finishMission(newQuest(), 'turtle', { wrong: 1, answers: [{ q: 'air', ok: false }] });
  assert.deepEqual(save.missed, ['air']); assert.equal(reviewFor(save, 'turtle'), null); assert.equal(reviewFor(save, 'elephant'), 'air');
  const made = plan('elephant', { review: 'air' }); assert.deepEqual([made.steps.at(-1).q, made.steps.at(-1).again], ['air', true]);
  save = finishMission(save, 'elephant', { answers: [{ q: 'trunk', ok: true }, { q: 'air', ok: true }] });
  assert.deepEqual(save.missed, []); assert.deepEqual(save.right, { trunk: 1, air: 1 });
});

test('it gets harder after two easy missions and easier after two hard ones', () => {
  let save = newQuest(); const go = (id, how) => { save = finishMission(save, id, how); assert.ok(validQuest(save)); };
  go('turtle'); assert.equal(save.level.ocean, 0); go('whale'); assert.equal(save.level.ocean, 1); go('crab'); go('deep'); go('reef'); go('turtle'); assert.equal(save.level.ocean, 2);
  go('whale', { wrong: 7 }); assert.equal(save.level.ocean, 2); go('crab', { helped: true }); assert.equal(save.level.ocean, 1); assert.equal(save.level.savanna, 0);
});

test('new missions come first, and the alarm moves round the world', () => {
  let save = newQuest(); const seen = [];
  for (let i = 0; i < 50; i += 1) { const place = alarmAt(save), id = nextIn(save, place); assert.notEqual(place, save.last && MISSIONS[save.last].place); seen.push(id); save = finishMission(save, id, { answers: [{ q: MISSIONS[id].steps.at(-1).q, ok: true }] }); }
  assert.equal(new Set(seen).size, 50); PLACE_IDS.forEach((place) => assert.equal(doneIn(save, place), 5));
  assert.ok(reviewFor(save, 'turtle'));
});

test('a save comes back whole, and a broken one starts again', () => {
  const box = new Map(), storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }, save = finishMission(newQuest(), 'lamp', { answers: [{ q: 'brush', ok: true }] });
  writeQuest('amari', save, storage); assert.deepEqual(readQuest('amari', storage), save); assert.deepEqual(readQuest('askia', storage), newQuest());
  for (const bad of ['{', 'null', '[]', JSON.stringify({ ...save, done: { nope: 1 } }), JSON.stringify({ ...save, level: { ...save.level, ocean: 9 } }), JSON.stringify({ ...save, extra: 1 }), JSON.stringify({ ...save, missed: ['air', 'air'] })]) { box.set('amari_world_quest_v1', bad); assert.deepEqual(readQuest('amari', storage), newQuest()); }
  assert.doesNotThrow(() => writeQuest('amari', save, { setItem() { throw Error('full'); } }));
});

test('a save from when there were three places keeps every stamp', () => {
  const box = new Map(), storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  const old = { version: 1, done: { turtle: 3, toy: 1 }, level: { ocean: 2, savanna: 1, egypt: 0 }, streak: { ocean: 1, savanna: -1, egypt: 0 }, right: { air: 2 }, missed: ['past'], visits: 4, last: 'toy' };
  box.set('amari_world_quest_v1', JSON.stringify(old)); const now = readQuest('amari', storage);
  assert.deepEqual(now, { ...old, level: { ...old.level, antarctica: 0, rainforest: 0, uk: 0, japan: 0, australia: 0, china: 0, arctic: 0 }, streak: { ...old.streak, antarctica: 0, rainforest: 0, uk: 0, japan: 0, australia: 0, china: 0, arctic: 0 } }); assert.ok(validQuest(now));
  assert.equal(alarmAt(now), 'savanna'); assert.ok(validQuest(finishMission(now, 'chick', {})));
  for (const bad of [{ ...old, level: { ocean: 2, moon: 1 } }, { ...old, level: null }, { ...old, streak: [] }]) { box.set('amari_world_quest_v1', JSON.stringify(bad)); assert.ok(validQuest(readQuest('amari', storage))); }
});

test('every place is named, and every mission has something to show and to keep', () => {
  for (const place of PLACE_IDS) { assert.ok(PLACE_WORDS[place]); assert.equal(place !== 'ocean', Boolean(LANDS[place])); }
  for (const id of Object.keys(MISSIONS)) { assert.equal(FINDS[id].length, 3); assert.ok(WORD[KEEP[id]], id); }
  assert.equal(new Set(Object.values(KEEP)).size, Object.keys(MISSIONS).length);
});

test('the dinosaur starts with only the bones he does not have to find', () => {
  assert.deepEqual([skeleton([]), skeleton(['bskull', 'bleg', 'btail', 'brib']), skeleton(['bskull'])], ['bones15', 'bones0', 'bones14']);
  for (const level of [0, 1, 2]) { const { steps } = plan('dino', { level }), fit = steps.find((step) => step.do === 'fit'); assert.equal(fit.shapes.length, level + 2); assert.equal(fit.model, skeleton(fit.shapes)); assert.equal(steps.find((step) => step.do === 'rub').model, fit.model); }
});

test('everything on screen has a model', async () => {
  const { MODELS } = await import('../src/components/games/worldquest/questModels.js'), has = (id) => assert.ok(MODELS.includes(PICTURE[id] ?? id) || id.startsWith('print-') || id === 'family', `no model for ${id}`);
  Object.values(PLACES).forEach(({ ride }) => has(ride)); Object.values(KEEP).forEach(has); Object.values(FINDS).flat().forEach(has); Object.values(QUESTIONS).flat().forEach(has); Object.keys(MEET).forEach(has); Object.keys(PHOTO).forEach(has);
  every((made) => made.steps.forEach((step) => { for (const id of [step.model ?? step.who, step.becomes, step.bath, step.whole, step.right, step.family === 'anemone' ? null : step.family, ...(step.options ?? []), ...(step.what ?? []), ...(step.items ?? [])].flat()) if (typeof id === 'string') has(id); }));
});

test('nothing said is long', () => QUEST_LINES.forEach((line) => assert.ok(line.split(/\s+/).length <= 15, line)));
