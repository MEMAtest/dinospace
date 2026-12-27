// The build rewrites newer code for older tablets. It once left out a name while doing so, and a game
// that was fine in the source stopped when he tapped. Here every file is rewritten the same way and checked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { transform } from 'esbuild';
import { Linter } from 'eslint';
import globals from 'globals';

const files = readdirSync('src', { recursive: true })
  .map((name) => `src/${name}`)
  .filter((name) => /\.jsx?$/.test(name));
const TARGET = /target: \[([^\]]*)\]/.exec(readFileSync('vite.config.js', 'utf8'))[1].match(/\w+/g);
const RULES = [
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.worker, ...globals.node },
    },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' },
    rules: { 'no-undef': 2 },
  },
];

test('no file loses a name when it is built for older tablets', async () => {
  const linter = new Linter(),
    lost = [];
  await Promise.all(
    files.map(async (name) => {
      const { code } = await transform(readFileSync(name, 'utf8'), {
        loader: 'jsx',
        jsx: 'automatic',
        format: 'esm',
        target: TARGET,
      });
      linter.verify(code, RULES).forEach(({ message }) => lost.push(`${name}: ${message}`));
    }),
  );
  assert.deepEqual(lost, []);
});
