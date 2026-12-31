// The little crossword: a few things that he knows, crossing each other. Every clue is a picture. No pictures here.
import { dice } from '../solitaire/cardRules.js';

const SHORT = 'bed bee box bus car cat cow cup dog egg fox hat hen jet pig sun van'.split(' '),
  FOUR = 'ball bear bell boat cake crab drum duck frog leaf lion moon star tree'.split(' '),
  LONG = 'apple camel cloud heart house melon mouse piano robot sheep whale zebra guitar planet rocket turtle'.split(' ');
export const JUNIOR_WORDS = Object.freeze([...SHORT, ...FOUR, ...LONG]);
const LEVELS = [
  { side: 5, many: 3, from: SHORT },
  { side: 6, many: 5, from: [...SHORT, ...FOUR, ...FOUR] },
  { side: 8, many: 6, from: [...FOUR, ...LONG, ...LONG] },
];
function tryOne({ side, many, from }, random) {
  const cells = Array(side * side).fill('.'),
    placed = [],
    pick = (list) => list[Math.floor(random() * list.length)],
    at = (r, c) => (r < 0 || c < 0 || r >= side || c >= side ? '.' : cells[r * side + c]);
  // A word fits when it crosses another one and touches nothing else.
  const fits = (word, r, c, down) => {
    const [dr, dc] = down ? [1, 0] : [0, 1],
      end = word.length;
    if (r < 0 || c < 0 || r + dr * (end - 1) >= side || c + dc * (end - 1) >= side) return -1;
    if (at(r - dr, c - dc) !== '.' || at(r + dr * end, c + dc * end) !== '.') return -1;
    let crossed = 0;
    for (let i = 0; i < end; i += 1) {
      const [y, x] = [r + dr * i, c + dc * i],
        was = at(y, x);
      if (was === word[i]) crossed += 1;
      else if (was !== '.' || at(y + dc, x + dr) !== '.' || at(y - dc, x - dr) !== '.') return -1;
    }
    return crossed;
  };
  const put = (word, r, c, down) => {
    [...word].forEach((ch, i) => (cells[(r + (down ? i : 0)) * side + c + (down ? 0 : i)] = ch));
    placed.push(word);
  };
  const first = pick(from).toUpperCase();
  put(first, Math.floor((side - 1) / 2), Math.floor((side - first.length) / 2), false);
  for (let n = 0; n < 60 && placed.length < many; n += 1) {
    const word = pick(from).toUpperCase(),
      spots = [];
    if (placed.includes(word)) continue;
    for (let i = 0; i < side * side; i += 1)
      for (const down of [true, false])
        if (fits(word, Math.floor(i / side), i % side, down) > 0) spots.push([Math.floor(i / side), i % side, down]);
    if (spots.length) put(word, ...pick(spots));
  }
  return placed.length === many ? cells.join('') : null;
}
// The same number always gives the same crossword.
export function juniorGrid(level, seed) {
  const random = dice(seed * 3 + level);
  for (;;) {
    const grid = tryOne(LEVELS[level], random);
    if (grid) return grid;
  }
}
// The letters he can choose from for one word: those that it needs, and a few others.
export function lettersFor(word, level, seed) {
  const random = dice(seed + word.length * 77 + word.charCodeAt(0) + word.charCodeAt(1) * 13),
    out = [...new Set(word)],
    many = [5, 6, 8][level];
  while (out.length < many) {
    const ch = 'ABCDEFGHILMNOPRSTU'[Math.floor(random() * 18)];
    if (!out.includes(ch)) out.push(ch);
  }
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
