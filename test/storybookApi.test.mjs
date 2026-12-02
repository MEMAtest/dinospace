import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStoryApiBase } from '../src/data/storybookApi.js';

test('the deployed web build sends story requests directly to its pinned backend', () => {
  assert.equal(resolveStoryApiBase('', 'dinospace-candidate-memas-projects-23a0001d.vercel.app'), 'https://dinospace-candidate-memas-projects-23a0001d.vercel.app/api/story');
  assert.equal(resolveStoryApiBase('', 'dinospace-candidate-memas-projects-23a0001d.vercel.app.example.test'), 'https://dinospace.netlify.app/api/story');
});

test('storybook API uses the hosted endpoint when no explicit route is provided', () => {
  assert.equal(
    resolveStoryApiBase(''),
    'https://dinospace.netlify.app/api/story',
  );
  assert.equal(
    resolveStoryApiBase(''),
    'https://dinospace.netlify.app/api/story',
  );
  assert.equal(
    resolveStoryApiBase(''),
    'https://dinospace.netlify.app/api/story',
  );
});

test('storybook API honours explicit configuration', () => {
  assert.equal(
    resolveStoryApiBase(''),
    'https://dinospace.netlify.app/api/story',
  );
  assert.equal(
    resolveStoryApiBase('https://example.test/api/story/'),
    'https://example.test/api/story',
  );
});
