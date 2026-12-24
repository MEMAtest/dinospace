import test from 'node:test';
import assert from 'node:assert/strict';
import { getJourney, tileFor } from '../src/data/journeys.js';
import { BONUS_GAME_IDS, gameSearchTerms, LEARNING_WORLDS, LITTLE_EXPLORER_GAME_IDS, LITTLE_MATHS_GAME_IDS, LITTLE_ONLY_GAME_IDS, matchesGameSearch, PRACTICE_GAME_IDS } from '../src/data/learningWorlds.js';

const PLAYABLE_GAME_IDS = [
  'make10', 'tictactoe', 'hangman', 'dino', 'jet', 'solar', 'german', 'math', 'letters',
  'memory', 'pattern', 'spot', 'trace', 'phonics', 'addition', 'subtraction',
  'astronaut', 'worldmap', 'counting', 'words', 'storybooks', 'colormix', 'oddoneout', 'timeteller', 'numberline', 'chess',
  'jigsaws', 'shadowmatch', 'rocketbuilder', 'fuelup', 'trainbuilder', 'marblerun', 'shop', 'band', 'rescuestreet', 'firerescue', 'ladder',
  'blockbuilder', 'codecadets', 'writingdesk', 'factfinder', 'dinodiscovery',
];

const EXPECTED_GAME_IDS = [
  'firstsounds', 'wordrescue', 'trace', 'storybooks', 'numbertown', 'shop', 'timeteller', 'rescuestreet', 'spaceexplorer', 'dinopark', 'german', 'worldmap', 'factfinder',
  'codecadets', 'writingdesk', 'trainbuilder', 'blockbuilder', 'marblerun', 'band', 'rocketbuilder', 'artstudio', 'jigsaws', 'memory', 'eagleeyes', 'pattern', 'chess', 'tictactoe',
];

test('every game can still be reached from a picture on the shelves', () => {
  const shelves = LEARNING_WORLDS.flatMap((world) => world.gameIds);
  PLAYABLE_GAME_IDS.forEach((id) => assert.ok(shelves.includes(tileFor(id)), id));
  assert.equal(shelves.length, 27);
});

test('five worlds map every game exactly once', () => {
  assert.equal(LEARNING_WORLDS.length, 5);
  const mapped = LEARNING_WORLDS.flatMap((world) => world.gameIds);
  assert.equal(new Set(mapped).size, mapped.length);
  assert.deepEqual([...mapped].sort(), [...EXPECTED_GAME_IDS].sort());
});

test('recommended practice excludes bonus-only games', () => {
  assert.ok(PRACTICE_GAME_IDS.length >= 3);
  assert.equal(PRACTICE_GAME_IDS.some((id) => BONUS_GAME_IDS.includes(id)), false);
});

test('little explorer games all exist in a world and never include reading-heavy games', () => {
  const mapped = new Set(LEARNING_WORLDS.flatMap((world) => world.gameIds));
  // His own games stay off the older child's shelves.
  LITTLE_ONLY_GAME_IDS.forEach((id) => assert.equal(mapped.has(id), false, id));
  LITTLE_EXPLORER_GAME_IDS.forEach((id) => assert.ok(mapped.has(tileFor(id)) || LITTLE_ONLY_GAME_IDS.includes(id), id));
  ['words', 'wordrescue', 'firstsounds', 'hangman', 'trace', 'math', 'worldmap', 'chess', 'letters', 'factfinder'].forEach((id) => assert.equal(LITTLE_EXPLORER_GAME_IDS.includes(id), false, id));
});

test('both maths homes give counting and the four chapter games an early route', () => {
  const starters = ['counting', 'addition', 'numberline', 'subtraction', 'timeteller'];
  assert.deepEqual(LITTLE_MATHS_GAME_IDS, starters);
  assert.equal(LEARNING_WORLDS.find(({ id }) => id === 'maths').gameIds[0], 'numbertown');
  const town = getJourney('numbertown');
  assert.equal(town.parts[0], 'counting');
  assert.ok(starters.every(id => LITTLE_EXPLORER_GAME_IDS.includes(tileFor(id, true))));
});

test('game search understands natural maths phrases and number-line punctuation', () => {
  const addition = { id: 'addition', title: 'Addition Adventure', desc: 'Add it up!', category: 'Maths' };
  const line = { id: 'numberline', title: 'Number Line Jump', desc: 'Hop to the answer!', category: 'Maths' };
  const subtraction = { id: 'subtraction', title: 'Subtraction Station', desc: 'Take it away!', category: 'Maths' };
  const time = { id: 'timeteller', title: 'Time Teller', desc: 'Read the clock!', category: 'Maths' };
  assert.ok(matchesGameSearch(addition, gameSearchTerms('Addition of numbers')));
  assert.ok(matchesGameSearch(addition, gameSearchTerms('adding numbers')));
  assert.ok(matchesGameSearch(line, gameSearchTerms('number-line')));
  assert.ok(matchesGameSearch(line, gameSearchTerms('numberline')));
  assert.equal(matchesGameSearch(line, gameSearchTerms('Addition of numbers')), false);
  assert.ok(matchesGameSearch(subtraction, gameSearchTerms('take away numbers')));
  assert.ok(matchesGameSearch(time, gameSearchTerms('telling the time')));
});
