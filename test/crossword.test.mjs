import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CLUES } from '../src/components/games/crossword/clueBook.js';
import {
  DAILY,
  SIZES,
  clueOf,
  finishGame,
  gridOf,
  inOrder,
  isDone,
  isFull,
  keepGame,
  mendWords,
  newGame,
  nextIn,
  nextSlot,
  putLetter,
  readWords,
  tellLetter,
  waiting,
  writeWords,
} from '../src/components/games/crossword/crosswordPlan.js';
import { CROSSWORD_LINES } from '../src/components/games/crossword/crosswordWords.js';
import { GRIDS } from '../src/components/games/crossword/gridBank.js';
import { sideOf, slotsOf } from '../src/components/games/crossword/gridRules.js';
import { JUNIOR_WORDS, juniorGrid, lettersFor } from '../src/components/games/crossword/juniorGrid.js';

const shelf = (start = {}) => {
  const all = new Map(Object.entries(start));
  return { all, getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, String(value)) };
};
// Can one walk from every white square to every other one?
function hangsTogether(grid) {
  const N = sideOf(grid),
    white = [...grid].flatMap((v, i) => (v === '.' ? [] : [i])),
    seen = new Set([white[0]]),
    todo = [white[0]];
  while (todo.length) {
    const i = todo.pop();
    for (const j of [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N])
      if (grid[j] && grid[j] !== '.' && !seen.has(j)) {
        seen.add(j);
        todo.push(j);
      }
  }
  return seen.size === white.length;
}

test('every crossword hangs together, every word has a clue, and no word is there twice', () => {
  assert.equal(GRIDS.length, SIZES.length);
  GRIDS.forEach((store, level) => {
    assert.equal(new Set(store).size, store.length);
    store.forEach((grid, n) => {
      assert.equal(sideOf(grid), [7, 9, 13][level]);
      assert.ok(hangsTogether(grid), `${level} ${n}`);
      const words = slotsOf(grid).map(({ word }) => word);
      assert.equal(new Set(words).size, words.length, `${level} ${n} ${words}`);
      words.forEach((word) => assert.ok(CLUES[word], word));
      // Every letter belongs to a word.
      const used = new Set(slotsOf(grid).flatMap(({ cells }) => cells));
      [...grid].forEach((v, i) => assert.ok(v === '.' || used.has(i)));
    });
  });
});

test('no clue gives its own word away, and all of them are short', () => {
  for (const [word, clue] of Object.entries(CLUES)) {
    assert.match(word, /^[A-Z]{3,13}$/);
    assert.ok(clue.length > 2 && clue.length <= 58, `${word}: ${clue}`);
    assert.equal(
      clue
        .toUpperCase()
        .split(/[^A-Z]+/)
        .includes(word),
      false,
      `${word}: ${clue}`,
    );
    assert.equal(clueOf(word).includes("'"), false);
  }
});

test('the little crosswords have pictures for all their words, and the right letters on the keys', () => {
  JUNIOR_WORDS.forEach((word) => assert.ok(existsSync(`public/art/things/${word.toLowerCase()}.webp`), word));
  [3, 5, 6].forEach((many, level) => {
    for (let seed = 1; seed < 160; seed += 1) {
      const grid = juniorGrid(level, seed),
        slots = slotsOf(grid);
      assert.equal(slots.length, many);
      assert.ok(hangsTogether(grid));
      slots.forEach(({ word }) => {
        const letters = lettersFor(word, level, seed);
        assert.equal(new Set(letters).size, letters.length);
        [...word].forEach((ch) => assert.ok(letters.includes(ch), `${word} ${letters}`));
        assert.ok(letters.length <= 8);
      });
    }
  });
});

test('letters go in, hints stay in, and the last letter ends it', () => {
  let game = newGame(mendWords(null), 'big', 0, { random: () => 0.5 });
  const grid = gridOf(game),
    slots = inOrder(grid),
    [first] = slots[0].cells,
    dark = [...grid].indexOf('.');
  assert.equal(putLetter(game, grid, dark, 'A'), game);
  game = tellLetter(game, grid, first);
  assert.equal(putLetter(game, grid, first, 'Q'), game, 'a letter of a hint stays');
  const wrong = putLetter(game, grid, slots[0].cells[1], grid[slots[0].cells[1]] === 'Q' ? 'Z' : 'Q');
  assert.equal(wrong.slips, 1);
  assert.equal(nextIn(slots[0], game.cells, first), slots[0].cells[1]);
  assert.ok(nextSlot(slots, 0, game.cells) !== 0);
  [...grid].forEach((ch, i) => (game = ch === '.' ? game : putLetter(game, grid, i, ch)));
  assert.ok(isFull(game) && isDone(game, grid));
});

test('the save keeps each size by itself, and the one of the day never takes the place of another', () => {
  const storage = shelf(),
    day = '2027-01-01';
  let own = newGame(readWords('family', storage), 'big', DAILY, { random: () => 0.2 });
  own = putLetter(own, gridOf(own), slotsOf(gridOf(own))[0].cells[0], 'E');
  const daily = newGame(readWords('family', storage), 'big', DAILY, { day });
  let save = keepGame(keepGame(readWords('family', storage), 'big', DAILY, own), 'big', DAILY, daily);
  writeWords('family', save, storage);
  save = readWords('family', storage);
  assert.deepEqual(waiting(save, 'big', DAILY).cells, own.cells);
  assert.equal(waiting(save, 'big', DAILY, day).n, daily.n);
  const done = finishGame(save, { ...daily, secs: 100 });
  assert.equal(done.save.day, day);
  assert.equal(waiting(done.save, 'big', DAILY, day), null);
  assert.equal(waiting(done.save, 'big', DAILY).n, own.n);
  assert.deepEqual(done.save.solved[DAILY], [daily.n]);
  assert.equal(
    readWords('amari', storage).games.every((one) => one === null),
    true,
  );
  const broken = structuredClone(save);
  broken.games[4].cells[0] = 'nonsense';
  assert.equal(mendWords(broken).games[4], null);
});

test('one that he has solved does not come again before all the others', () => {
  const all = GRIDS[0].map((_, n) => n),
    save = { ...mendWords(null), solved: [all.filter((n) => n !== 17), [], []] };
  for (const at of [0, 0.4, 0.99]) assert.equal(newGame(save, 'big', 0, { random: () => at }).n, 17);
  assert.deepEqual(finishGame(save, { who: 'big', level: 0, n: 17, secs: 60, day: null }).save.solved[0], []);
});

test('what is said is said once', () => {
  assert.equal(new Set(CROSSWORD_LINES).size, CROSSWORD_LINES.length);
});
