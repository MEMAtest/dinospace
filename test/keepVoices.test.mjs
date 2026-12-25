import test from 'node:test';
import assert from 'node:assert/strict';
import { keepVoices } from '../src/data/keepVoices.js';
import { RACE_LINES } from '../src/components/games/racer/raceWords.js';

const until = async (check) => { for (let i = 0; i < 200 && !check(); i += 1) await new Promise((done) => setTimeout(done, 5)); };
const run = (over = {}, kept = new Set()) => { const got = [], stop = keepVoices(RACE_LINES, ['/audio/x.mp3'], { wait: 0, controlled: () => true, store: { match: async (clip) => (kept.has(clip) ? {} : undefined) }, load: async (clip) => { got.push(clip); return { arrayBuffer: async () => null }; }, ...over }); return { got, stop }; };

test('fetches every line of a game once, and skips what is already kept', async () => {
  const { got } = run(); await until(() => got.includes('/audio/x.mp3')); assert.equal(new Set(got).size, got.length); assert.ok(got.length > 50);
  const again = run({}, new Set(got.slice(5))); await until(() => again.got.length === 5); await new Promise((done) => setTimeout(done, 20)); assert.equal(again.got.length, 5);
});
test('stops when he leaves, and gives up quietly with no internet', async () => {
  const { got, stop } = run(); stop(); await new Promise((done) => setTimeout(done, 20)); assert.equal(got.length, 0);
  let tries = 0; run({ load: async () => { tries += 1; throw new Error('offline'); } }); await new Promise((done) => setTimeout(done, 20)); assert.equal(tries, 3);
  let none = 0; run({ controlled: () => false, load: async () => { none += 1; } }); await new Promise((done) => setTimeout(done, 20)); assert.equal(none, 0);
});
