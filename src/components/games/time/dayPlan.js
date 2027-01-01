import { dice } from '../../../data/dice.js';
import { oneSoon } from '../../../data/soon.js';

// Time Teller: a day to live through. Which days there are, what happens in them, and what
// the clock asks. Nothing here draws anything, so all of it can be tested.

// What can happen, and between which hours (of the 24 in a day).
export const EVENTS = Object.freeze({
  wake: { set: 'bedroom', from: 6.5, to: 7.5, icon: '⏰', wear: 'pyjamas' },
  breakfast: { set: 'kitchen', from: 8, to: 9, icon: '🥞', wear: 'day' },
  schoolbus: { set: 'busstop', from: 9, to: 10, icon: '🚌', wear: 'school', ride: true },
  lunch: { set: 'picnic', from: 12, to: 13, icon: '🥪', wear: 'school' },
  kite: { set: 'park', from: 15, to: 16.5, icon: '🪁', wear: 'day' },
  sleep: { set: 'bedroom', from: 19, to: 20, icon: '🌙', wear: 'pyjamas' },

  train: { set: 'station', from: 9, to: 10, icon: '🚂', wear: 'day', ride: true },
  castle: { set: 'beach', from: 11, to: 12, icon: '🏖️', wear: 'swim' },
  icecream: { set: 'pier', from: 14, to: 15.5, icon: '🍦', wear: 'swim' },
  bath: { set: 'bathroom', from: 17.5, to: 18.5, icon: '🛁', wear: 'swim' },

  snowman: { set: 'snow', from: 10, to: 11, icon: '⛄', wear: 'coat' },
  sledge: { set: 'hill', from: 13, to: 14.5, icon: '🛷', wear: 'coat', ride: true },
  cocoa: { set: 'kitchen', from: 16, to: 17, icon: '☕', wear: 'day' },

  bake: { set: 'kitchen', from: 9.5, to: 10.5, icon: '🥣', wear: 'day' },
  balloons: { set: 'party', from: 12, to: 13, icon: '🎈', wear: 'party' },
  candles: { set: 'party', from: 15, to: 16, icon: '🎂', wear: 'party' },
  presents: { set: 'party', from: 17, to: 18, icon: '🎁', wear: 'party' },

  hens: { set: 'farmyard', from: 8, to: 9, icon: '🐔', wear: 'farm' },
  apples: { set: 'orchard', from: 11, to: 12, icon: '🍎', wear: 'farm' },
  tractor: { set: 'field', from: 13.5, to: 14.5, icon: '🚜', wear: 'farm', ride: true },
  sheep: { set: 'meadow', from: 16, to: 17, icon: '🐑', wear: 'farm' },

  boat: { set: 'lake', from: 10, to: 11, icon: '⛵', wear: 'day', ride: true },
  tent: { set: 'camp', from: 13, to: 14, icon: '⛺', wear: 'day' },
  fire: { set: 'campfire', from: 17, to: 18, icon: '🔥', wear: 'day' },
  stars: { set: 'starhill', from: 20, to: 21, icon: '⭐', wear: 'pyjamas' },
});
export const DAYS = Object.freeze({
  school: ['wake', 'breakfast', 'schoolbus', 'lunch', 'kite', 'sleep'],
  beach: ['wake', 'train', 'castle', 'icecream', 'bath', 'sleep'],
  snow: ['wake', 'breakfast', 'snowman', 'sledge', 'cocoa', 'sleep'],
  birthday: ['wake', 'bake', 'balloons', 'candles', 'presents', 'sleep'],
  farm: ['wake', 'hens', 'apples', 'tractor', 'sheep', 'sleep'],
  camping: ['wake', 'breakfast', 'boat', 'tent', 'fire', 'stars'],
});
export const DAY_IDS = Object.freeze(Object.keys(DAYS));
export const STOPS = 6,
  TOP = 4,
  TAPS = 3; // how many things there are to do each time

// Ways to use the clock:
// set: turn the hands · pick: which clock is it? · catch: stop the hands at the right moment ·
// read: the clock says a time, what is it time for? · later: so much time has gone by.
export const KINDS = Object.freeze(['set', 'pick', 'catch', 'read', 'later']);
const TURNS = {
  little: [['set', 'pick', 'catch']],
  big: [
    ['set', 'pick', 'catch'],
    ['set', 'read', 'catch', 'pick'],
    ['set', 'later', 'read', 'catch', 'pick'],
    ['set', 'later', 'pick', 'read', 'catch'],
    ['set', 'later', 'read', 'catch', 'pick'],
  ],
};
// The minutes that he knows by now.
export const minutesFor = (level, little) => (little || level <= 0 ? [0] : level <= 2 ? [0, 30] : [0, 15, 30, 45]);
export const DIGITAL = 4; // from here on he is shown only numbers, as on a phone

const pace = (little, level) => (little ? 3.1 : [2.6, 2.5, 2.5, 3.2, 3][level]);

// The times of one day, always one after the other, with at least half an hour between them.
export function dayTimes(day, level, seed, little) {
  const d = dice(seed * 13 + DAY_IDS.indexOf(day) * 7),
    minutes = minutesFor(level, little),
    times = [];
  DAYS[day].forEach((id, i) => {
    const { from, to } = EVENTS[id],
      low = Math.max(from * 60, i ? times[i - 1] + 30 : 0),
      all = [];
    for (let t = Math.ceil(from) * 60 - 60; t <= to * 60; t += 15)
      if (t >= low && minutes.includes(((t % 60) + 60) % 60)) all.push(t);
    // On the harder levels there is not always an o'clock.
    const hard = all.filter((t) => t % 60);
    times.push(d.one(hard.length && d.next() < 0.6 ? hard : all));
  });
  return times;
}
const others = (d, right, minutes, n) => {
  const list = [],
    hour = Math.floor(right / 60) % 12,
    minute = right % 60;
  // One clock with the same minutes, and one with the same hour, so that he must look at both hands.
  const same = d.mix([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).map((n2) => ((hour + n2) % 12) * 60 + minute),
    near = d.mix(minutes.filter((m) => m !== minute)).map((m) => hour * 60 + m),
    // Six o'clock and half past twelve look alike when he mixes up the hands.
    pool = near.length ? [near[0], same[0], ...near.slice(1), ...same.slice(1)] : same;
  for (const one of pool) if (list.length < n && !list.includes(one) && one !== right % 720) list.push(one);
  return list;
};

// One moment of the day: what it is time for, and what he does with the clock.
export function makeMoment({ day, at, level = 0, seed = 1, lived = 0, turn = 0 }, little) {
  const list = DAYS[day],
    times = dayTimes(day, level, seed, little),
    d = dice(seed * 17 + at * 31 + 5),
    turns = TURNS[little ? 'little' : 'big'][little ? 0 : level],
    minutes = minutesFor(level, little);
  const id = list[at],
    time = times[at],
    before = at ? times[at - 1] : time - 60 * (1 + d.below(2)),
    gone = time - before;
  let kind = at ? turns[(at + lived + turn) % turns.length] : 'set';
  // Only whole hours, or half an hour, can be counted on.
  if (kind === 'later' && !(gone % 60 === 0 && gone <= 180) && gone !== 30) kind = 'set';
  const moment = { day, at, id, kind, time, before, n: TAPS, digital: !little && level >= DIGITAL };
  if (kind === 'pick') {
    const n = little ? 1 : 2;
    moment.options = d.mix([time % 720, ...others(d, time % 720, minutes, n)]);
  }
  if (kind === 'read') {
    // Three things that he could be doing, each with its own time.
    const rest = d.mix(list.filter((one) => one !== id && EVENTS[one].icon !== EVENTS[id].icon)).slice(0, 2),
      wrong = others(d, time % 720, minutes, 2);
    moment.options = d.mix([{ id, time: time % 720 }, ...rest.map((one, i) => ({ id: one, time: wrong[i] }))]);
  }
  if (kind === 'later') moment.gone = gone;
  if (kind === 'catch') {
    moment.pace = pace(little, level); // seconds for one hour
    moment.near = little ? 24 : minutes.length > 2 ? 10 : 12; // so many minutes too early or too late is still right
    const start = 60 * (little ? 2 : 2 + d.below(2));
    moment.start = Math.floor((time - start) / 60) * 60;
  }
  return moment;
}

// ---- turning the hands ------------------------------------------------------------------------------------------
export const DAY = 1440;
export const clockOf = (day) => {
  const t = ((Math.round(day) % 720) + 720) % 720;
  return { hour: Math.floor(t / 60) || 12, minute: t % 60 };
};
export const sameTime = (a, b) => (((a - b) % 720) + 720) % 720 === 0;
// How far the hands are from a time, the short way round the dial.
export const offBy = (a, b) => {
  const t = (((a - b) % 720) + 720) % 720;
  return Math.min(t, 720 - t);
};
// Moves the day to what the clock shows now, going the short way round the dial.
export function turnDay(day, { hour, minute }) {
  const then = (hour % 12) * 60 + minute;
  let by = (((then - day) % 720) + 720) % 720;
  if (by > 360) by -= 720;
  return day + by;
}
// Where along the road he is at this time: 0 is the first moment of the day, 5 the last.
export function roadAt(times, t) {
  if (t <= times[0]) return 0;
  for (let i = 1; i < times.length; i += 1) if (t <= times[i]) return i - 1 + (t - times[i - 1]) / (times[i] - times[i - 1]);
  return times.length - 1;
}

// ---- what is kept -----------------------------------------------------------------------------------------------
export const emptyDays = (level = 0) => ({ v: 1, lived: 0, days: {}, level, run: 0, now: null });
export const FIRST_OPEN = 2;
export const openDays = (save) => Math.min(DAY_IDS.length, FIRST_OPEN + save.lived);
export const isOpen = (save, day) => DAY_IDS.indexOf(day) < openDays(save);
export function nextDay(save) {
  if (save.now) return save.now.day;
  const open = DAY_IDS.slice(0, openDays(save)),
    least = Math.min(...open.map((id) => save.days[id] ?? 0));
  return oneSoon(
    open.filter((id) => (save.days[id] ?? 0) === least),
    save.lived,
  );
}
const seedNow = () => 1 + Math.floor(Math.random() * 1e6);
// `turn`: with what he begins. A day from before there was one goes on as it was.
export const startDay = (save, day, seed = seedNow()) =>
  save.now?.day === day ? save : { ...save, now: { day, at: 0, seed, level: save.level, turn: seed % 60 } };
export const momentNow = (save, little) => makeMoment({ ...save.now, lived: save.lived }, little);
// A moment is over. After four good ones it gets harder, after two poor ones easier; a day keeps its own times.
export function endMoment(save, slips) {
  const { now } = save;
  let { level, run } = save;
  run = slips ? Math.min(0, run) - 1 : Math.max(0, run) + 1;
  if (run >= 4) [level, run] = [Math.min(TOP, level + 1), 0];
  if (run <= -2) [level, run] = [Math.max(0, level - 1), 0];
  const last = now.at + 1 >= STOPS;
  return {
    ...save,
    level,
    run,
    lived: save.lived + (last ? 1 : 0),
    days: last ? { ...save.days, [now.day]: (save.days[now.day] ?? 0) + 1 } : save.days,
    now: last ? null : { ...now, at: now.at + 1 },
  };
}
const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
export function mendDays(v, level = 0) {
  const clean = emptyDays(level);
  if (!v || typeof v !== 'object' || v.v !== 1) return clean;
  if (v.days && typeof v.days === 'object')
    clean.days = Object.fromEntries(Object.entries(v.days).filter(([id, n]) => DAYS[id] && whole(n, 1, 1e6)));
  if (whole(v.lived, 0, 1e6)) clean.lived = v.lived;
  clean.level = whole(v.level, 0, TOP) ? v.level : 0;
  if (whole(v.run, -3, 5)) clean.run = v.run;
  const n = v.now;
  if (n && DAYS[n.day] && isOpen(clean, n.day) && whole(n.at, 0, STOPS - 1) && whole(n.seed, 1, 1e7) && whole(n.level, 0, TOP))
    clean.now = { day: n.day, at: n.at, seed: n.seed, level: n.level, ...(whole(n.turn, 0, 59) && { turn: n.turn }) };
  return clean;
}
// What he had learned in the old Time Teller: whole hours, then half hours, then quarters.
export function oldLevel(id, storage) {
  try {
    const old = JSON.parse((storage ?? globalThis.localStorage).getItem(`${id}_timeteller_progress_v1`));
    return [0, 1, 3][Math.min(2, Math.max(0, Number(old?.unlockedChapter) || 0))];
  } catch {
    return 0;
  }
}
const keyOf = (id) => `${id}_time_days_v1`;
export function readDays(id, storage) {
  const level = oldLevel(id, storage);
  try {
    return mendDays(JSON.parse((storage ?? globalThis.localStorage).getItem(keyOf(id))), level);
  } catch {
    return emptyDays(level);
  }
}
export function writeDays(id, save, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(keyOf(id), JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
