import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFor, clockOf, dayAt, handTo, isSlip, pickHand, turnDay } from '../src/components/games/time/dayMaths.js';

test('Turning the hands past twelve carries the day from morning into night', () => {
  let day = dayAt({ hour: 11, minute: 0 });
  assert.equal(activityFor(day), 'school');
  for (const hour of [12, 1, 4, 7, 9, 12, 3, 7]) day = turnDay(day, { hour, minute: 0 });
  assert.equal(activityFor(day), 'breakfast');
  assert.deepEqual(clockOf(day), { hour: 7, minute: 0 });
  assert.equal(activityFor(dayAt({ hour: 8, minute: 0 }, true)), 'night');
  assert.equal(activityFor(dayAt({ hour: 8, minute: 0 })), 'breakfast');
  for (let hour = 1; hour <= 12; hour++) for (const night of [false, true]) assert.equal(clockOf(dayAt({ hour, minute: 30 }, night)).hour, hour);
});

test('Each hand can be taken and set, and the short hand reads right at half past', () => {
  const time = { hour: 12, minute: 0 };
  assert.equal(pickHand(time, 100, 18), 'minute');
  assert.equal(pickHand(time, 100, 54), 'hour');
  assert.equal(pickHand(time, 100, 18, true), 'hour');
  for (let hour = 1; hour <= 12; hour++) for (const minute of [0, 15, 30, 45]) {
    const angle = ((hour * 30 + minute / 2) * Math.PI) / 180;
    assert.deepEqual(handTo({ hour: 5, minute }, 'hour', 100 + 50 * Math.sin(angle), 100 - 50 * Math.cos(angle)), { hour, minute });
    const number = (hour * Math.PI) / 6;
    assert.deepEqual(handTo({ hour: 5, minute }, 'hour', 100 + 68 * Math.sin(number), 100 - 68 * Math.cos(number)), { hour, minute });
  }
});

test('Setting one hand on the way to the answer is not a mistake', () => {
  const target = { hour: 3, minute: 30 };
  assert.equal(isSlip({ hour: 2, minute: 0 }, target, 'hour'), false);
  assert.equal(isSlip({ hour: 7, minute: 0 }, target, 'hour'), true);
  assert.equal(isSlip({ hour: 12, minute: 15 }, target, 'minute'), true);
  assert.equal(isSlip({ hour: 2, minute: 30 }, target, 'minute'), false);
  assert.equal(isSlip({ hour: 4, minute: 0 }, { hour: 3, minute: 0 }, 'hour'), true);
});
