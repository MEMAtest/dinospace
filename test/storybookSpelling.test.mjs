import assert from 'node:assert/strict';
import test from 'node:test';
import { storyPageArtDirection, storySpellingLetters } from '../src/data/storybookSpelling.js';

test('explicit letter sequences are taken from the story text', () => {
  assert.deepEqual(storySpellingLetters('He placed the tiles in a row: S, U, N.'), ['S', 'U', 'N']);
  assert.deepEqual(storySpellingLetters('“S-U-N! I did it!”'), ['S', 'U', 'N']);
  assert.deepEqual(storySpellingLetters('She chose B, A and T.'), ['B', 'A', 'T']);
  for (const text of ['A little dinosaur listened.', '“S is for sand, U is for up, N is for nest.”', 'Draw a sun.']) {
    assert.deepEqual(storySpellingLetters(text), []);
  }
});

test('letter sequences use a text-free portrait instead of the generated letter props', () => {
  const imagePrompt = 'Draw letter tiles printed with E, T, D.';
  assert.equal(storyPageArtDirection({text:'A little dinosaur listened.', imagePrompt}), imagePrompt);
  const prompt = storyPageArtDirection({text:'She spelled S-U-N.', imagePrompt});
  assert.match(prompt,/writing surfaces out of view/);
  assert.doesNotMatch(prompt,/E, T, D|S-U-N/);
});
