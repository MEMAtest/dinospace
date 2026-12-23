import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('The start-up retry runs before the app script and stops after three tries', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const guard = html.indexOf('amari-start-tries');
  assert.ok(guard > 0 && guard < html.indexOf('type="module"'));
  assert.match(html, /if \(n < 3\)/);
  assert.match(html, /childElementCount\)\) return/);
});
