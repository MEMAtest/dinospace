import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { makeFamilyFile, readFamilyFile, restoreSaves } from '../src/data/familySave.js';
import { GROWN, PLAYERS, getPlayer, isGrown, playerStorageKey } from '../src/data/players.js';
import { DAILY, keepGame, newGame, readWords, writeWords } from '../src/components/games/crossword/crosswordPlan.js';
import { MODES, readModes, writeMode } from '../src/components/games/gamestable/playModes.js';
import { ROOM_GAMES, dailyGame, dailyState, isRoomGame, wins } from '../src/components/games/room/roomPlan.js';

const shelf = (start = {}) => {
  const all = new Map(Object.entries(start));
  return {
    get length() {
      return all.size;
    },
    key: (i) => [...all.keys()][i] ?? null,
    getItem: (key) => all.get(key) ?? null,
    setItem: (key, value) => all.set(key, String(value)),
    removeItem: (key) => all.delete(key),
  };
};

test('the grown-ups have saves of their own, and are not one of the children', () => {
  assert.equal(
    PLAYERS.some(({ id }) => id === GROWN.id),
    false,
  );
  assert.equal(getPlayer(GROWN.id), GROWN);
  assert.equal(isGrown('amari'), false);
  assert.equal(playerStorageKey(GROWN.id, 'x'), 'family_x');
});

test('five games, each with its photograph', () => {
  assert.deepEqual(ROOM_GAMES.map(({ id }) => id).sort(), ['chess', 'crossword', 'solitaire', 'sudoku', 'tictactoe']);
  ROOM_GAMES.forEach(({ id }) => assert.ok(existsSync(`src/assets/room/${id}.webp`), id));
  assert.equal(isRoomGame('racer'), false);
});

test('one day a crossword, the next day cards, and it knows how far he is', () => {
  const [a, b] = [dailyGame('2027-01-01'), dailyGame('2027-01-02')],
    storage = shelf();
  assert.deepEqual([a.id, b.id].sort(), ['crossword', 'solitaire']);
  assert.ok(existsSync(`src/assets/room/${a.id}-wide.webp`) && existsSync(`src/assets/room/${b.id}-wide.webp`));
  const words = a.id === 'crossword' ? a : b;
  assert.equal(dailyState(words, GROWN.id, storage), 'new');
  const save = readWords(GROWN.id, storage);
  writeWords(GROWN.id, keepGame(save, 'big', DAILY, newGame(save, 'big', DAILY, { day: words.day })), storage);
  assert.equal(dailyState(words, GROWN.id, storage), 'begun');
  writeWords(GROWN.id, { ...readWords(GROWN.id, storage), day: words.day, done: [9, 9, 9, 1, 2, 0] }, storage);
  assert.equal(dailyState(words, GROWN.id, storage), 'done');
  assert.equal(wins(GROWN.id, storage).crossword, 3);
});

test('what they choose stays apart from what the boys choose', () => {
  const storage = shelf();
  for (const game of Object.keys(MODES)) assert.ok(MODES[game].who.includes(readModes(GROWN.id, false, storage)[game].who));
  assert.equal(readModes(GROWN.id, false, storage).chess.who, 'dino');
  assert.equal(readModes('askia', true, storage).chess.who, 'learn');
  writeMode(GROWN.id, false, 'words', { level: 2 }, storage);
  assert.equal(readModes(GROWN.id, false, storage).words.level, 2);
  assert.equal(readModes('amari', false, storage).words.level, 0);
});

test('their games come along in the family file', () => {
  const from = shelf({ family_crossword_v1: '{"v":1,"done":[0,0,0,4,0,0]}', family_board_modes_v1: '{"v":1}' }),
    to = shelf();
  restoreSaves(to, readFamilyFile(makeFamilyFile(from)).saves);
  assert.equal(readWords(GROWN.id, to).done[3], 4);
});
