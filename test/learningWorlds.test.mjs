import test from 'node:test';
import assert from 'node:assert/strict';
import { tileFor } from '../src/data/journeys.js';
import { BONUS_GAME_IDS, LEARNING_WORLDS, LITTLE_EXPLORER_GAME_IDS, LITTLE_MATHS_GAME_IDS, LITTLE_ONLY_GAME_IDS, PRACTICE_GAME_IDS } from '../src/data/learningWorlds.js';

const PLAYABLE_GAME_IDS = [
  'make10', 'tictactoe', 'hangman', 'dino', 'jet', 'solar', 'german', 'math', 'letters',
  'memory', 'pattern', 'spot', 'trace', 'phonics', 'addition', 'subtraction',
  'astronaut', 'worldmap', 'counting', 'words', 'storybooks', 'colormix', 'oddoneout', 'timeteller', 'numberline', 'chess',
  'jigsaws', 'shadowmatch', 'rocketbuilder', 'fuelup', 'trainbuilder', 'marblerun', 'shop', 'band', 'rescuestreet', 'firerescue', 'ladder',
  'blockbuilder', 'codecadets', 'writingdesk', 'wildpark', 'buildtown', 'spaceexplorer', 'dinodiscovery', 'racer', 'tunes', 'magicwords', 'sudoku',
];

const EXPECTED_GAME_IDS = [
  'firstsounds', 'wordrescue', 'trace', 'magicwords', 'storybooks', 'buildtown', 'racer', 'shop', 'timeteller', 'rescuestreet', 'spaceexplorer', 'dinopark', 'german', 'worldmap', 'wildpark',
  'codecadets', 'writingdesk', 'trainbuilder', 'blockbuilder', 'marblerun', 'band', 'tunes', 'rocketbuilder', 'artstudio', 'jigsaws', 'memory', 'eagleeyes', 'pattern', 'sudoku', 'chess', 'tictactoe',
];

test('every game can still be reached from a picture on the shelves', () => {
  const shelves = LEARNING_WORLDS.flatMap((world) => world.gameIds);
  PLAYABLE_GAME_IDS.forEach((id) => assert.ok(shelves.includes(tileFor(id)), id));
  assert.equal(shelves.length, 31);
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
  // World Quest is his too: he gets his own missions there, with nothing to read.
  ['words', 'wordrescue', 'firstsounds', 'hangman', 'trace', 'math', 'chess', 'letters'].forEach((id) => assert.equal(LITTLE_EXPLORER_GAME_IDS.includes(id), false, id));
});

test('the old number games all lead to Build the Town, first on both maths shelves', () => {
  const starters = ['counting', 'addition', 'numberline', 'subtraction', 'timeteller'];
  assert.deepEqual(LITTLE_MATHS_GAME_IDS, starters);
  assert.equal(LEARNING_WORLDS.find(({ id }) => id === 'maths').gameIds[0], 'buildtown');
  for (const id of ['counting', 'addition', 'subtraction', 'numberline', 'make10', 'math', 'fuelup', 'numbertown']) for (const little of [false, true]) assert.equal(tileFor(id, little), 'buildtown');
  assert.ok(starters.every(id => LITTLE_EXPLORER_GAME_IDS.includes(tileFor(id, true))));
});

