// The pop-up books: every page can be reached, finished and left; and what he found is never lost.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { questKit } from '../src/components/games/worldquest/questKit.js';
import { needAnimals } from '../src/components/games/worldquest/animals.js';
import { buildPop, sizeUp } from '../src/components/games/popup/popModels.js';
import { SETS } from '../src/components/games/popup/popSets.js';
import { D, SKY, W } from '../src/components/games/popup/popPaint.js';
import {
  TALES,
  bookOf,
  endsOf,
  foundMouse,
  lastChoice,
  mendShelf,
  mendWay,
  micePages,
  moodOf,
  mouseOf,
  newJob,
  newShelf,
  nextOf,
  press,
  readShelf,
  rubOn,
  targetsOf,
  visit,
  writeShelf,
} from '../src/components/games/popup/popPlan.js';
import { COUNT, POP_LINES } from '../src/components/games/popup/popWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const everyPage = TALES.flatMap((tale) => Object.entries(tale.pages).map(([id, page]) => [tale, id, page]));

await needAnimals();
test('every page can be reached, and every way through a book comes to an end', () => {
  for (const tale of TALES) {
    const seen = new Set();
    const go = (id, way) => {
      assert.ok(tale.pages[id], `${tale.id} has no page ${id}`);
      assert.ok(!way.includes(id), `${tale.id} goes round in circles at ${id}`);
      seen.add(id);
      const page = tale.pages[id],
        next = nextOf(page);
      assert.equal([page.next, page.ask, page.end].filter(Boolean).length, 1, `${tale.id} ${id}`);
      next.forEach((one) => go(one, [...way, id]));
    };
    go(tale.first, []);
    assert.equal(seen.size, Object.keys(tale.pages).length, `${tale.id} has pages nobody can reach`);
    assert.equal(endsOf(tale).length, 3);
    assert.ok(micePages(tale).length >= 3);
  }
});

test('a page only uses what is there, and everything stands on the paper', () => {
  for (const [tale, id, page] of everyPage) {
    const name = `${tale.id} ${id}`,
      keys = new Set([...Object.keys(page.cast ?? {}), ...Object.keys(page.things ?? {})]);
    assert.ok(SETS[page.at], name);
    assert.ok(SKY[moodOf(page)], name);
    Object.keys(page.cast ?? {}).forEach((key) => assert.ok(tale.who[key], `${name}: who is ${key}?`));
    const { job } = page;
    if (job) {
      assert.ok(page.then, `${name} has nothing to say when the job is done`);
      for (const key of [...(job.each ?? []), ...(job.among ?? []), job.on, job.rub, typeof job.to === 'string' ? job.to : null])
        if (key) assert.ok(keys.has(key), `${name}: no ${key}`);
      if (job.among) assert.ok(job.among.includes(job.find) && job.others.length === job.among.length - 1, name);
      if (job.count) assert.ok(job.each.length <= COUNT.length, name);
    }
    for (const [what, key] of [...(page.enter ?? []), ...(page.won ?? [])])
      if (!['wait', 'sound', 'shake', 'party', 'sky'].includes(what)) assert.ok(keys.has(key), `${name}: ${what} ${key}`);
    for (const [x, z] of Object.values(page.cast ?? {}))
      assert.ok(Math.abs(x) < W - 1.8 && Math.abs(z) < D - 1, `${name}: ${x} ${z}`);
    for (const [, x, z] of Object.values(page.things ?? {}))
      assert.ok(Math.abs(x) < W - 1.5 && Math.abs(z) < D - 0.3, `${name}: ${x} ${z}`);
    const dot = mouseOf(page);
    if (dot !== null) assert.ok(SETS[page.at].props[dot], `${name}: the mouse has nothing to hide behind`);
  }
});

test('every model in the books can be built', () => {
  const ids = new Set(Object.values(SETS).flatMap(({ props }) => props.map(([id]) => id)));
  for (const tale of TALES) Object.values(tale.who).forEach(([id]) => ids.add(id));
  for (const [, , page] of everyPage) {
    Object.values(page.things ?? {}).forEach(([id]) => ids.add(id));
    [...(page.job?.others ?? []), page.job?.shows].forEach((id) => id && ids.add(id));
    page.ask?.forEach(({ pic }) => pic[0] === '*' && ids.add(pic.slice(1)));
  }
  const k = questKit();
  for (const id of ids) {
    const { size } = sizeUp(buildPop(k, id, 1));
    assert.ok(size.y > 0.1 && size.y < 60, `${id} is ${size.y} high`);
  }
});

test('every picture for a choice is there, and so is every spoken line', () => {
  const file = (pic) => (pic[0] === '@' ? `public/art/things/${pic.slice(1)}.webp` : `public/art/story/${pic}.webp`);
  const pics = [
    ...TALES.map(({ cover }) => cover.pic),
    ...TALES.map(({ cover }) => `place-${cover.place}`),
    ...everyPage.flatMap(([, , page]) => (page.ask ?? []).map(({ pic }) => pic).filter((pic) => pic[0] !== '*')),
  ];
  pics.forEach((pic) => assert.ok(existsSync(file(pic)), pic));
  const spoken = new Set(SPOKEN_LINES);
  POP_LINES.forEach((line) => assert.ok(spoken.has(line), line));
});

test('each kind of job counts what he does, and only the right things', () => {
  const each = { each: ['a', 'b'], does: 'pop' };
  let s = press(each, newJob(each), 'a');
  assert.deepEqual([s.ok, s.done, targetsOf(each, s)], [true, false, ['b']]);
  assert.equal(press(each, s, 'a').ok, false);
  s = press(each, s, 'b');
  assert.equal(s.done, true);
  assert.equal(press(each, s, 'b').ok, false);
  const many = { many: 3, on: 'x', does: 'grow' };
  s = newJob(many);
  for (let i = 0; i < 3; i += 1) s = press(many, s, 'x');
  assert.equal(s.done, true);
  const find = { find: 'b', among: ['a', 'b', 'c'] };
  s = press(find, newJob(find), 'c');
  assert.deepEqual([s.done, targetsOf(find, s)], [false, ['a', 'b']]);
  assert.equal(press(find, s, 'b').done, true);
  const rub = { rub: 'x', does: 'dig' };
  s = rubOn(rub, newJob(rub), 0.6);
  assert.equal(s.done, false);
  assert.equal(rubOn(rub, s, 0.6).done, true);
  // Tapping again and again works for small hands that cannot rub.
  s = newJob(rub);
  for (let i = 0; i < 8; i += 1) s = press(rub, s, 'x');
  assert.equal(s.done, true);
});

test('endings and mice are kept, and a broken save never loses the good parts', () => {
  const [tale] = TALES,
    end = endsOf(tale)[0],
    way = ['start', 'who', 'lion', 'fruit', 'giant', end];
  assert.deepEqual(mendWay(tale, way), way);
  assert.deepEqual(mendWay(tale, ['start', 'who', 'giant']), ['start', 'who']);
  assert.equal(mendWay(tale, ['giant']), null);
  let save = visit(newShelf(), tale.id, way.slice(0, 3));
  assert.deepEqual(save.open, { id: tale.id, way: way.slice(0, 3) });
  save = foundMouse(save, tale.id, 'start');
  assert.equal(foundMouse(save, tale.id, 'start'), save);
  save = visit(save, tale.id, way);
  assert.equal(save.open, null);
  assert.deepEqual(bookOf(save, tale.id), { ends: [end], mice: ['start'] });
  assert.deepEqual(visit(save, tale.id, way).books, save.books);
  assert.deepEqual(lastChoice(tale, way), way.slice(0, 5));
  const box = new Map(),
    storage = { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) };
  writeShelf('askia', save, storage);
  assert.deepEqual(readShelf('askia', storage), save);
  assert.deepEqual(readShelf('amari', storage), newShelf());
  for (const bad of [null, 7, 'x', [], { version: 2 }, { version: 1 }, { version: 1, books: 3, open: { id: 'nobody', way: 4 } }])
    assert.deepEqual(mendShelf(bad), newShelf());
  assert.deepEqual(
    mendShelf({ version: 1, books: { [tale.id]: { ends: [end, 'zzz'], mice: 'no' } }, open: { id: tale.id, way: ['start'] } }),
    {
      version: 1,
      books: { [tale.id]: { ends: [end], mice: [] } },
      open: null,
    },
  );
});
