import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LETTERS, SHELF, soundClip } from '../src/components/little/games/letters/letterData.js';
import { LETTER_LINES } from '../src/components/little/games/letters/letterWords.js';


test('letters come s a t p i n first, then the k of his name, then m d g o c', () => {
  assert.equal(LETTERS.map(({ letter }) => letter).join('').slice(0, 12), 'satpinkmdgoc');
  assert.equal(SHELF.length, 26);
});

test('only real recordings are used for pure sounds; every other letter has a second word', () => {
  for (const item of LETTERS) {
    const clip = soundClip(item.letter);
    if (clip) assert.ok(existsSync(new URL(`../public${clip}`, import.meta.url)), clip);
    else assert.ok(item.example && item.example.line !== item.line, item.letter);
    assert.ok(item.line);
  }
});

test('new spoken lines stay within budget', () => {
  assert.ok(LETTER_LINES.length <= 45 && LETTER_LINES.join('').length <= 1000);
  assert.equal(new Set(LETTER_LINES).size, LETTER_LINES.length);
});
