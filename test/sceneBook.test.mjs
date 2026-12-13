import test from 'node:test';
import assert from 'node:assert/strict';
import { actions, freshPage, heroes, locations, loadScenes, pageLimit, storeScenes, storyLine } from '../src/rehearsal/sceneBook.js';

function mockStorage() {
  const db = new Map();
  return {
    db,
    getItem(key) { return db.get(key) ?? null; },
    setItem(key, value) { db.set(key, value); },
  };
}

test('Story Studio assembles all 36 combinations with matching verbs and supports original writing', () => {
  const lines = new Set();
  heroes.forEach((name, hero) => locations.forEach((site, place) => actions.forEach((_, action) => {
    const text = storyLine({hero, place, action, words:''});
    assert.ok(text.startsWith(name + ' ') && text.endsWith(site + '.'));
    lines.add(text);
  })));
  assert.equal(lines.size, 36);
  assert.ok(lines.has('I explore the moon.'));
  assert.ok(lines.has('Dino reads a book in Dino Valley.'));
  assert.ok(lines.has('Pip flies over Rainbow Island.'));
  assert.equal(storyLine({...freshPage(0),words:'My own story!'}), 'My own story!');
});

test('Story Studio reopens eight pages for the correct player and preserves an existing writing project', () => {
  const storage = mockStorage();
  storage.db.set('postcard', 'keep');
  const pages = Array.from({length: pageLimit}, (_,i) => freshPage(i));
  pages[2].words = 'Hello, Pip!';
  assert.ok(storeScenes('A',pages,null,storage));
  assert.deepEqual(loadScenes('A',storage).pages,pages);
  assert.equal(loadScenes('B',storage).raw,null);
  assert.equal(storage.db.get('postcard'),'keep');
  assert.equal(storeScenes('A',[freshPage(0)],null,storage),null);
  assert.deepEqual(loadScenes('A',storage).pages,pages);
});

test('Story Studio fails closed on corrupt data, quota failures and illegal page values', () => {
  const storage = mockStorage();
  const raw = storeScenes('A',[freshPage(0)],null,storage);
  assert.equal(storeScenes('A',[{...freshPage(0),hero:3}],raw,storage),null);
  const [key] = storage.db.keys();
  storage.db.set(key,'broken');
  assert.equal(loadScenes('A',storage).blocked,true);
  assert.equal(storeScenes('A',[freshPage(1)],undefined,storage),null);
  storage.setItem = () => { throw new Error('quota'); };
  assert.equal(storeScenes('B',[freshPage(0)],null,storage),null);
  assert.equal(storage.db.get(key),'broken');
});
