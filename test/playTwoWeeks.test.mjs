import assert from 'node:assert/strict';
import test from 'node:test';
import { addToPlayLog, lastDays, lovedAndLeft, playInWords, readPlayLog, sumPlay } from '../src/data/playLog.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
test('two weeks: what is loved, what is soon left, and the list in words', () => {
  const storage = memory(), now = new Date(), ago = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 12);
  for (const n of [0, 3, 13]) addToPlayLog('amari', 'racer', { s: 600, n: 1 }, storage, ago(n));
  addToPlayLog('amari', 'racer', { s: 6000, n: 9 }, storage, ago(14)); // too long ago
  for (const n of [0, 1, 2]) addToPlayLog('amari', 'blockbuilder', { s: 30, n: 1 }, storage, ago(n));
  addToPlayLog('amari', 'chess', { s: 20, n: 1 }, storage, now);
  const { loved, left } = lovedAndLeft(sumPlay(readPlayLog('amari', storage), lastDays(14)).games);
  assert.deepEqual(loved.map(({ id, s, n }) => [id, s, n]), [['racer', 1800, 3]]);
  assert.deepEqual(left.map(({ id }) => id), ['blockbuilder'], 'once is only a look');
  const text = playInWords([{ id: 'amari', name: 'Amari' }, { id: 'askia', name: 'Askia' }], lastDays(14), (id) => id.toUpperCase(), storage);
  assert.match(text, /Amari: 32 min on 5 days\n- RACER: 30 min, opened 3x, 3 days\n- BLOCKBUILDER: 2 min/);
  assert.match(text, /Askia: 0 min on 0 days\n- nothing yet/);
});
