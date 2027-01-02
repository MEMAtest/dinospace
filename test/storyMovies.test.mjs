import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import {
  CHOICES,
  COLOURS,
  HEROES,
  MOST_STORIES,
  OWN_MOST,
  PAGES,
  SHAPES,
  WORD_MOST,
  choicesFor,
  finish,
  hasRoom,
  isPageDone,
  isWhole,
  keysFor,
  knows,
  mendSave,
  newSave,
  newTry,
  ownWords,
  pictureOf,
  placeOf,
  pressLetter,
  readStories,
  reel,
  sentence,
  shelfOf,
  showsLetters,
  stepsFor,
  textOf,
  throwAway,
  titleOf,
  typeInto,
  wordOf,
  writeStories,
} from '../src/components/games/story/storyPlan.js';
import { STORY_LINES, piecesOf, wordsIn } from '../src/components/games/story/storyWords.js';
import { SETS } from '../src/components/games/story/storySets.js';
import { besidePart } from '../src/components/little/games/shop/besidePart.js';
import { MERGED, tileFor } from '../src/data/journeys.js';
import { OFFLINE_VOICE_MANIFEST } from '../src/data/offlineVoiceManifest.js';
import { voiceClipKey } from '../src/data/voiceKey.js';

const story = {
  hero: 'dragon',
  colour: 'blue',
  size: 'big',
  place: 'castle',
  verb: 'fly',
  friend: 'frog',
  feel: 'sad',
  trouble: 'monster',
  ending: 'cake',
};
const box = (start = {}) => {
  const held = { ...start };
  return { getItem: (k) => held[k] ?? null, setItem: (k, v) => (held[k] = v), held };
};

test('a whole story reads as real sentences', () => {
  assert.equal(textOf('who', story), 'Once there was a big blue dragon.');
  assert.equal(textOf('where', story), 'The dragon went to the castle.');
  assert.equal(textOf('can', story), 'The dragon could fly.');
  assert.equal(textOf('met', story), 'Then the dragon met a sad frog.');
  assert.equal(textOf('met', { ...story, friend: 'amari' }), 'Then the dragon met sad Amari.');
  assert.equal(textOf('where', { ...story, hero: 'askia' }), 'Askia went to the castle.');
  assert.equal(textOf('oh', story), 'Oh no! Here came a monster.');
  assert.equal(textOf('end', story), 'In the end they all had cake.');
  assert.equal(titleOf(story), 'The Big Blue Dragon');
});
test('the voice says exactly the words on the page, so the right word lights up', () => {
  for (const hero of HEROES)
    for (const friend of choicesFor('friend', true, { hero }))
      for (const { id } of PAGES) {
        const one = { ...story, hero, friend },
          spoken = piecesOf(id, one).flatMap(wordsIn),
          shown = sentence(id, one).flatMap(({ text }) => wordsIn(text));
        assert.deepEqual(
          spoken.map((w) => w.toLowerCase().replace(/\W/g, '')),
          shown.map((w) => w.toLowerCase().replace(/\W/g, '')),
          `${id} ${hero} ${friend}`,
        );
      }
});
test('every line that can be said has been recorded', () => {
  const said = new Set(STORY_LINES);
  for (const hero of HEROES)
    for (const size of CHOICES.size)
      for (const colour of COLOURS)
        for (const page of ['title', 'who'])
          for (const line of piecesOf(page, { ...story, hero, size, colour })) assert.ok(said.has(line), line);
  for (const hero of HEROES)
    for (const slot of ['place', 'verb', 'feel', 'trouble', 'ending', 'friend'])
      for (const id of choicesFor(slot, true, { hero }))
        for (const { id: page } of PAGES)
          for (const line of piecesOf(page, { ...story, hero, friend: hero === 'frog' ? 'dog' : 'frog', [slot]: id }))
            assert.ok(said.has(line), line);
  for (const line of STORY_LINES) assert.ok(OFFLINE_VOICE_MANIFEST[voiceClipKey(line, 'en-US')], line);
});
test('every choice has a picture, and every place a set', () => {
  for (const [slot, ids] of Object.entries(CHOICES)) {
    if (slot === 'colour') continue;
    for (const id of ids) assert.ok(existsSync(`public${pictureOf(slot, id)}`), `${slot} ${id}`);
  }
  for (const id of HEROES)
    for (const colour of COLOURS) assert.ok(existsSync(`public${pictureOf('hero', id, colour)}`), `${id} ${colour}`);
  for (const id of [...CHOICES.place, 'meadow']) assert.ok(SETS[id], id);
});
test('the little brother has fewer pictures, and nobody meets themselves', () => {
  for (const slot of Object.keys(CHOICES)) {
    for (let film = 0; film < 30; film += 1) {
      const little = choicesFor(slot, false, story, film),
        big = choicesFor(slot, true, story, film);
      assert.ok(little.length <= 8 && little.every((id) => CHOICES[slot].includes(id)), slot);
      assert.ok(new Set(little).size === little.length && little.includes(story[slot]), `${slot} ${film}`);
      assert.deepEqual(choicesFor(slot, false, story, film), little, 'the same all through the film');
      assert.equal(big.length, CHOICES[slot].length - (slot === 'friend' ? 1 : 0));
    }
  }
  for (const big of [true, false]) for (const hero of HEROES) assert.ok(!choicesFor('friend', big, { hero }).includes(hero));
  assert.deepEqual(stepsFor(true, story), SHAPES[0]);
  for (const [shape] of SHAPES.entries()) assert.ok(!stepsFor(false, { shape }).includes('own'));
});
test('writing a word: letters in order, slips counted, and pale letters go once he knows it', () => {
  for (const id of [...HEROES, ...CHOICES.place, ...CHOICES.verb, ...CHOICES.trouble]) {
    const keys = keysFor(id, () => 0.4);
    assert.equal(keys.length, 10, id);
    assert.equal(new Set(keys).size, 10);
    for (const letter of wordOf(id).toLowerCase()) assert.ok(keys.includes(letter));
  }
  let one = newTry();
  one = pressLetter(one, 'x', 'cat');
  assert.deepEqual([one.ok, one.typed, one.missed], [false, 0, 1]);
  for (const letter of 'CAT') one = pressLetter(one, letter, 'cat');
  assert.equal(one.done, true);
  assert.equal(pressLetter(newTry(), 'a', 'amari').ok, true);
  assert.equal(showsLetters({ known: {} }, 'cat'), true);
  assert.equal(showsLetters({ known: { cat: 2 } }, 'cat'), false);
});
test('his own page: any words at all, and the ones the set knows come alive', () => {
  assert.deepEqual(knows('cats'), { kind: 'who', id: 'cat' });
  assert.deepEqual(knows('Flew'), { kind: 'verb', id: 'fly' });
  assert.deepEqual(knows('sea!'), { kind: 'place', id: 'sea' });
  assert.deepEqual(knows('sad'), { kind: 'feel', id: 'sad' });
  for (const text of ['', '!!', 'zzz', '__proto__', 'constructor', 'the']) assert.equal(knows(text), null, text);
  let text = '';
  for (const mark of '  the cat  ran!') text = typeInto(text, mark);
  assert.equal(text, 'The cat ran!');
  for (const mark of ['<', '1', 'ab', '\n']) assert.equal(typeInto('A', mark), 'A');
  // A key he leans on stops at one long word; whole sentences go on to the end of the line.
  let lean = '';
  for (let i = 0; i < 200; i += 1) lean = typeInto(lean, 'w');
  assert.equal(lean.length, WORD_MOST);
  for (let i = 0; i < 200; i += 1) text = typeInto(text, i % 5 ? 'a' : ' ');
  assert.equal(text.length, OWN_MOST);
  assert.equal(ownWords('The cat ran').filter(({ hit }) => hit).length, 2);
  assert.equal(textOf('own', { own: 'Run!' }), 'Run!');
});
test('the ending happens where his own page took them', () => {
  assert.equal(placeOf('who', story), 'meadow');
  assert.equal(placeOf('oh', story), 'castle');
  assert.equal(placeOf('end', story), 'castle');
  assert.equal(placeOf('end', { ...story, own: 'The cat ran to the sea' }), 'sea');
  assert.deepEqual(reel(story), ['who', 'where', 'can', 'met', 'oh', 'end']);
  assert.deepEqual(reel({ ...story, own: 'Hello' }), ['who', 'where', 'can', 'met', 'oh', 'own', 'end']);
});
test('a finished film goes on the shelf, newest first, and can be thrown away', () => {
  let save = newSave();
  assert.equal(finish(save).id, null);
  for (let i = 0; i < 3; i += 1) {
    const done = finish({ ...save, draft: { ...story, hero: HEROES[i], friend: 'mouse', page: 'end' } });
    assert.equal(done.id, `story-${i + 1}`);
    save = done.save;
    assert.equal(save.draft.page, 'who');
    assert.equal(isPageDone('who', save.draft), false);
  }
  assert.deepEqual(
    shelfOf(save).map(({ hero }) => hero),
    ['cat', 'dinosaur', 'dragon'],
  );
  save = throwAway(save, 'story-2');
  assert.equal(shelfOf(save).length, 2);
  // A thrown away film never lends its name, so its stars cannot be won twice.
  assert.equal(finish({ ...save, draft: { ...story, page: 'end' } }).id, 'story-4');
  const full = { ...save, stories: Object.fromEntries(Array.from({ length: MOST_STORIES }, (_, i) => [`story-${i}`, story])) };
  assert.equal(hasRoom(full), false);
  assert.equal(hasRoom(save), true);
});
test('saves: kept as they were, and a damaged one is mended', () => {
  const store = box(),
    save = finish({ ...newSave(), known: { cat: 1 }, draft: { ...story, own: 'The cat ran', page: 'end' } }).save;
  assert.ok(writeStories('askia', save, store));
  assert.deepEqual(readStories('askia', store), save);
  assert.deepEqual(readStories('amari', store), newSave());
  for (const bad of [
    null,
    7,
    [],
    'x',
    { stories: [] },
    { stories: { a: null, b: { hero: 'dragon' } }, draft: 3, known: { __proto__: 1, cat: 'x' }, made: -2 },
  ])
    assert.deepEqual(mendSave(bad), newSave());
  assert.deepEqual(readStories('amari', box({ amari_story_movies_v1: '{oops' })), newSave());
  // He goes back to the first page that is not written.
  assert.equal(mendSave({ draft: { hero: 'cat', colour: 'red', size: 'big', page: 'end' } }).draft.page, 'where');
  assert.equal(mendSave({ draft: { hero: 'cat', colour: 'red', size: 'big', page: 'who' } }).draft.page, 'who');
  assert.equal(mendSave({ draft: { hero: 'nobody', page: '__proto__' } }).draft.page, 'who');
  assert.equal(isWhole(story), true);
});
test('the old writing desk opens from here', () => {
  assert.equal(MERGED.writingdesk, 'storybooks');
  for (const id of ['writingdesk', 'storymaker']) for (const little of [true, false]) assert.equal(tileFor(id, little), 'storybooks');
});
test('help words never cover the part they are about, when there is room anywhere', () => {
  // A part on a short, wide screen has no room above or below: the words go beside it.
  const beside = besidePart({ x: 290, y: 60, w: 370, h: 300 }, 667, 375);
  assert.ok(beside.side && beside.style.left + parseInt(beside.style['--w'], 10) <= 290 && beside.style.left > 0);
  assert.equal(besidePart({ x: 10, y: 500, w: 370, h: 300 }, 390, 844).low, true);
  assert.ok(besidePart({ x: 300, y: 5, w: 54, h: 50 }, 667, 375).style.top >= 55);
});

test('choosing a picture never moves the other pictures', () => {
  for (const slot of ['hero', 'friend', 'place', 'verb'])
    for (let film = 0; film < 40; film += 1) {
      const before = choicesFor(slot, false, {}, film);
      for (const id of before) assert.deepEqual(choicesFor(slot, false, { [slot]: id }, film), before, `${slot} ${film} ${id}`);
      for (const id of CHOICES[slot]) assert.ok(choicesFor(slot, false, { [slot]: id }, film).includes(id));
    }
});
