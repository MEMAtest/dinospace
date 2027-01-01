import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAYS, DAY_IDS, EVENTS, KINDS, STOPS, TOP, clockOf, dayTimes, emptyDays, endMoment, isOpen, makeMoment, mendDays, minutesFor,
  momentNow, nextDay, offBy, openDays, readDays, roadAt, sameTime, startDay, turnDay, writeDays,
} from '../src/components/games/time/dayPlan.js';

const every = (run) => {
  for (const little of [true, false]) for (const day of DAY_IDS) for (let level = 0; level <= TOP; level += 1)
    for (let seed = 1; seed <= 60; seed += 1) run({ day, level, seed }, little);
};
test('a day goes forward, at times which he can read', () => {
  every(({ day, level, seed }, little) => {
    const times = dayTimes(day, level, seed, little);
    assert.equal(times.length, STOPS);
    times.forEach((t, i) => {
      const { from, to } = EVENTS[DAYS[day][i]];
      assert.ok(t >= from * 60 && t <= to * 60, `${day} ${i} ${t}`);
      assert.ok(minutesFor(level, little).includes(t % 60), `${day} ${level} ${t}`);
      assert.ok(!i || t - times[i - 1] >= 30, `${day} ${times}`);
    });
  });
});
test('every question has one right answer', () => {
  const met = new Set();
  every(({ day, level, seed }, little) => {
    for (let at = 0; at < STOPS; at += 1) {
      const m = makeMoment({ day, level, seed, at, lived: seed }, little), where = JSON.stringify(m);
      met.add(m.kind);
      assert.ok(m.before < m.time, where);
      if (m.kind === 'pick') {
        assert.equal(m.options.filter((t) => sameTime(t, m.time)).length, 1, where);
        assert.equal(new Set(m.options).size, little ? 2 : 3, where);
      }
      if (m.kind === 'read') {
        assert.equal(m.options.length, 3, where);
        assert.equal(new Set(m.options.map(({ time }) => time)).size, 3, where);
        assert.equal(new Set(m.options.map(({ id }) => id)).size, 3, where);
        assert.ok(sameTime(m.options.find(({ id }) => id === m.id).time, m.time), where);
      }
      if (m.kind === 'later') assert.ok([30, 60, 120, 180].includes(m.gone) && m.before + m.gone === m.time, where);
      if (m.kind === 'catch') {
        // The hands start well before the time, so nothing is over before he has seen it.
        assert.ok(m.time - m.start >= 120 && m.time - m.start < 240, where);
        assert.ok(m.near < 30, where);
      }
      if (little) assert.ok(['set', 'pick', 'catch'].includes(m.kind) && m.time % 60 === 0, where);
    }
  });
  assert.deepEqual([...met].sort(), [...KINDS].sort());
});
test('turning the hands carries the day along, past twelve as well', () => {
  assert.equal(turnDay(660, { hour: 12, minute: 0 }), 720);
  assert.equal(turnDay(720, { hour: 1, minute: 0 }), 780);
  assert.equal(turnDay(780, { hour: 12, minute: 30 }), 750);
  assert.deepEqual(clockOf(0), { hour: 12, minute: 0 });
  assert.deepEqual(clockOf(-30), { hour: 11, minute: 30 });
  assert.deepEqual(clockOf(1170), { hour: 7, minute: 30 });
  assert.equal(offBy(10, 715), 15);
  const times = [420, 480, 540, 720, 900, 1140];
  assert.equal(roadAt(times, 0), 0);
  assert.equal(roadAt(times, 480), 1);
  assert.equal(roadAt(times, 630), 2.5);
  assert.equal(roadAt(times, 5000), 5);
});
test('living days opens new ones, and good answers make it harder', () => {
  let save = emptyDays();
  assert.equal(openDays(save), 2);
  save = startDay(save, nextDay(save), 5);
  for (let i = 0; i < STOPS; i += 1) {
    assert.equal(momentNow(save, false).at, i);
    save = endMoment(save, 0);
  }
  assert.equal(save.now, null);
  assert.equal(save.lived, 1);
  assert.equal(save.level, 1);
  assert.ok(isOpen(save, 'snow') && !isOpen(save, 'birthday'));
  assert.ok(['beach', 'snow'].includes(nextDay(save)), 'another day, but not always the same one');
  assert.equal(nextDay(save), nextDay(save));
  const lived = emptyDays(),
    days = [];
  while (days.length < 6) {
    days.push(nextDay(lived));
    lived.days[days.at(-1)] = 1;
    lived.lived += 1;
  }
  assert.equal(new Set(days).size, 6, 'all six days come before one comes again');
  save = startDay(save, 'beach', 5);
  assert.equal(endMoment(endMoment(save, 1), 1).level, 0);
});
test('two days are never the same work twice', () => {
  const kinds = (lived) => Array.from({ length: STOPS }, (_, at) => makeMoment({ day: 'school', level: 1, seed: 4, at, lived }, false).kind).join();
  assert.equal(new Set([0, 1, 2, 3].map(kinds)).size, 4);
});
test('what is kept is mended, and what he knew before still counts', () => {
  const box = new Map(), storage = { getItem: (key) => box.get(key) ?? null, setItem: (key, v) => box.set(key, v) };
  assert.deepEqual(readDays('amari', storage), emptyDays());
  box.set('amari_timeteller_progress_v1', JSON.stringify({ unlockedChapter: 2 }));
  assert.equal(readDays('amari', storage).level, 3);
  const save = startDay({ ...emptyDays(2), lived: 3 }, 'farm', 9);
  assert.ok(writeDays('amari', save, storage));
  assert.deepEqual(readDays('amari', storage), save);
  box.set('amari_time_days_v1', '{broken');
  assert.equal(readDays('amari', storage).level, 3);
  assert.equal(mendDays({ v: 1, lived: 0, level: 99, now: { day: 'camping', at: 1, seed: 3, level: 0 } }).now, null);
  assert.equal(mendDays({ v: 1, lived: -4, days: { moon: 3 }, level: 1 }).lived, 0);
});
