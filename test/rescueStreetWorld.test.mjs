import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';
import { rescueDone, rescueFloorPrompt, rescuePrompt } from '../src/data/littleGames.js';
import { HOMES, planStreet } from '../src/components/little/games/rescueStreetPlan.js';
import { SEATS, floorAt, slotAt } from '../src/components/little/games/rescue/streetModels.js';
import { STREET_LINES } from '../src/components/little/games/rescue/streetWords.js';

const plans = [true, false].flatMap((big) => Array.from({ length: 24 }, (_, i) => planStreet(i + 1, big)));

test('every rescued pet has a seat on the engine', () => {
  assert.ok(SEATS.length >= HOMES);
  assert.equal(new Set(SEATS.map(String)).size, SEATS.length);
});

test('every fire has its own window, and every floor is above the last', () => {
  for (const home of plans.flat()) {
    if (home.kind === 'fire') {
      const windows = home.fires.map(({ slot }) => slotAt(slot).join());
      assert.equal(new Set(windows).size, windows.length);
      assert.ok(home.fires.every(({ slot }) => slotAt(slot).every(Number.isFinite)));
    } else if (home.kind === 'ladder') {
      assert.ok(home.targetFloor >= 1 && home.targetFloor <= home.animals.length);
      assert.equal(home.animals[home.targetFloor - 1].id, home.pet.id);
      home.animals.forEach((_, floor) => assert.ok(floor === 0 || floorAt(floor) > floorAt(floor - 1)));
    }
  }
});

test('everything said on the street has a recorded voice', () => {
  const asked = plans.flat().flatMap((home) => [rescueDone(home.pet), ...(home.kind === 'ladder' ? [rescuePrompt(home.pet), rescueFloorPrompt(home.targetFloor)] : [])]);
  for (const line of new Set([...STREET_LINES, ...asked])) assert.ok(getOfflineVoiceClip(line, 'en-US'), line);
});

test('the street is one place: stopping never swaps in another game', () => {
  const source = readFileSync(new URL('../src/components/little/games/RescueStreet.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /FireRescue|LadderRescue/);
});
