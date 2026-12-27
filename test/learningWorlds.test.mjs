import test from 'node:test';
import assert from 'node:assert/strict';
import { BONUS_GAME_IDS, gameSearchTerms, LEARNING_WORLDS, LITTLE_EXPLORER_GAME_IDS, LITTLE_MATHS_GAME_IDS, matchesGameSearch, PRACTICE_GAME_IDS } from '../src/data/learningWorlds.js';

const EXPECTED_GAME_IDS = [
  'letters', 'phonics', 'words', 'trace', 'hangman', 'storybooks',
  'numbergalaxy', 'rescuehq', 'math', 'timeteller',
  'dinoexpedition', 'solar', 'astronaut', 'german', 'worldmap', 'factfinder',
  'blockbuilder', 'beatlab', 'codecadets', 'writingdesk', 'trainbuilder', 'rocketbuilder', 'jet', 'colormix',
  'sudoku', 'memory', 'puzzlestudio', 'brainarcade', 'chess', 'tictactoe',
];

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
  LITTLE_EXPLORER_GAME_IDS.forEach((id) => assert.ok(mapped.has(id), id));
  ['words', 'hangman', 'trace', 'math', 'worldmap', 'chess', 'letters', 'factfinder'].forEach((id) => assert.equal(LITTLE_EXPLORER_GAME_IDS.includes(id), false, id));
});

test('both maths homes give consolidated Number Galaxy an early route', () => {
  assert.equal(LEARNING_WORLDS.find(({ id }) => id === 'maths').gameIds[0], 'numbergalaxy');
  assert.ok(LITTLE_EXPLORER_GAME_IDS.includes('numbergalaxy'));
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
