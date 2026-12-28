import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';
import { clipsFor } from '../src/data/speakOut.js';
import { HOMES, newStreet, planStreet, readStreet, ridersAt, rollOn, writeStreet } from '../src/components/little/games/rescueStreetPlan.js';
import { SAY } from '../src/components/games/pip/pipWords.js';

const store = () => { const map = new Map(); return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) }; };

test('Every line read outside the narrator has its own recording', () => {
  for (const line of SPOKEN_LINES) {
    const clip = getOfflineVoiceClip(line, 'en-US');
    assert.ok(clip, line);
    // 128 kbps: every word needs time to be said, and none runs away.
    const seconds = statSync(new URL(`../public${clip}`, import.meta.url)).size / 16000;
    const words = line.split(/\s+/).length;
    assert.ok(seconds > .25 + words * .12 && seconds < 2.6 + words * .95, `${line} ${seconds}`);
  }
});

test('A joined instruction plays sentence by sentence, never half of it', () => {
  assert.equal(clipsFor(`${SAY.more1} ${SAY.hello}`).length, 2);
  assert.equal(clipsFor('Use the arrows to move. This was never recorded.'), null);
});

test('Only the child’s own story uses the device voice directly', () => {
  for (const file of ['components/games/dinos/useTalk.js', 'components/games/dinopark/DinoPark.jsx', 'components/games/dinorescue/DinoRescue.jsx', 'components/games/pip/CodeCadets.jsx', 'components/games/pip/pipGame.js']) {
    assert.doesNotMatch(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), /SpeechSynthesisUtterance/);
  }
});

test('Nothing plays itself: the way on glows, and only a finger presses it', () => {
  const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
  assert.doesNotMatch(read('components/shared/KeepGoing.jsx'), /\.click\(|setTimeout/);
  assert.doesNotMatch(read('components/games/wildpark/WildPark.jsx'), /act\.current\.help|\.push\(\)/);
  assert.doesNotMatch(read('components/games/worldquest/Mission.jsx'), /nudge|\.tow\(/);
  assert.doesNotMatch(read('components/little/games/RescueStreet.jsx'), /setTimeout\([^\n]*(\.help\(\)|rescue\()/);
});

test('Every fire and every ladder on the rescue streets can be finished', () => {
  for (const big of [false, true]) for (let street = 1; street <= 60; street += 1) {
    const homes = planStreet(street, big);
    assert.equal(homes.length, HOMES);
    homes.forEach((home) => {
      if (home.kind === 'fire') {
        assert.equal(new Set(home.fires.map(({ slot }) => slot)).size, home.fires.length);
        assert.ok(home.fires.length >= 1 && home.fires.length <= (big ? 5 : 3));
      } else if (home.kind === 'ladder') {
        assert.equal(home.animals[home.targetFloor - 1].id, home.pet.id);
        assert.equal(home.animals.filter(({ id }) => id === home.pet.id).length, 1);
        assert.equal(new Set(home.animals.map(({ id }) => id)).size, home.animals.length);
      }
    });
    assert.equal(ridersAt(homes, HOMES).length, HOMES);
  }
});

test('A street resumes where it stopped and rejects damaged saves', () => {
  const s = store();
  const stop = planStreet(3).findIndex(({ kind }) => kind === 'fire'), slot = planStreet(3)[stop].fires[0].slot;
  writeStreet('askia', { ...newStreet(3), stop, arrived: true, out: [slot] }, s);
  assert.deepEqual(readStreet('askia', false, s), { version: 1, street: 3, stop, arrived: true, out: [slot], safe: [] });
  // A street saved before the new kinds of rescue came: he keeps his street and his place.
  writeStreet('askia', { ...newStreet(2), stop: (stop + 1) % HOMES, arrived: true, out: [slot] }, s);
  assert.deepEqual(readStreet('askia', false, s), { ...newStreet(2), stop: (stop + 1) % HOMES });
  assert.deepEqual(readStreet('amari', true, s), newStreet());
  writeStreet('askia', { ...newStreet(2), stop: 99 }, s);
  assert.deepEqual(readStreet('askia', false, s), newStreet());
});

test('The fire engine always arrives while it is being driven', () => {
  let position = 0, speed = 0, frames = 0;
  while (position < 1 && frames < 1200) { speed = rollOn(speed, position, true, 1 / 60); position += speed / 60; frames += 1; }
  assert.ok(frames > 60 && frames < 360, String(frames));
  let coast = 0.4;
  for (let i = 0; i < 180; i += 1) coast = rollOn(coast, 0.5, false, 1 / 60);
  assert.ok(coast < 0.01);
});
