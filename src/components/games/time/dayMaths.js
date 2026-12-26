import { clockTimeAtPoint } from '../../../data/timeLineInteraction.js';
import { timeLabel } from '../../../data/timeLineAdventure.js';

// The clock shows twelve hours; the day behind it has twenty four. Turning the
// hands carries the day along, so going past twelve turns morning into night.
export const DAY = 1440;
export const clockOf = (day) => ({ hour: Math.floor((day % 720) / 60) || 12, minute: day % 60 });

// Where a time sits in the day: among the waking hours, or in the night.
export function dayAt({ hour, minute }, night = false) {
  const waking = hour >= 7 && hour <= 11 ? hour : hour === 12 ? 12 : hour + 12;
  const sleeping = hour >= 7 && hour <= 11 ? hour + 12 : hour === 12 ? 0 : hour;
  return (night ? sleeping : waking) * 60 + minute;
}

// Move the day to show `next`, going the short way round the dial.
export function turnDay(day, next) {
  const now = day % 720;
  const then = (next.hour % 12) * 60 + next.minute;
  let delta = then - now;
  if (delta > 360) delta -= 720;
  if (delta < -360) delta += 720;
  return (day + delta + DAY) % DAY;
}

export const ACTIVITIES = Object.freeze({
  night: { picture: '💤', name: 'Sleeping' },
  breakfast: { picture: '🥣', name: 'Breakfast' },
  school: { picture: '🏫', name: 'School' },
  lunch: { picture: '🥪', name: 'Lunch' },
  play: { picture: '⚽', name: 'Play time' },
  dinner: { picture: '🍽️', name: 'Dinner' },
  story: { picture: '📖', name: 'Story time' },
  bed: { picture: '🛏️', name: 'Bed time' },
});
export function activityFor(day) {
  const hour = Math.floor(day / 60);
  if (hour >= 20 || hour < 7) return 'night';
  if (hour < 9) return 'breakfast';
  if (hour < 12) return 'school';
  if (hour < 13) return 'lunch';
  if (hour < 17) return 'play';
  if (hour < 18) return 'dinner';
  return hour < 19 ? 'story' : 'bed';
}

// Which hand a finger has hold of: the nearer tip, or by how far out it is
// when the two hands lie on top of each other. (The face is 200 across.)
export function pickHand(time, x, y, hoursOnly = false) {
  if (hoursOnly) return 'hour';
  const tip = (degrees, length) => Math.hypot(x - 100 - Math.sin((degrees * Math.PI) / 180) * length, y - 100 + Math.cos((degrees * Math.PI) / 180) * length);
  const hour = tip(time.hour * 30 + time.minute / 2, 42);
  const minute = tip(time.minute * 6, 64);
  if (Math.min(hour, minute) < 24 && Math.abs(hour - minute) > 8) return hour < minute ? 'hour' : 'minute';
  return Math.hypot(x - 100, y - 100) < 50 ? 'hour' : 'minute';
}

// The short hand creeps on between the numbers. A finger on the number itself,
// or anywhere in the creep, means that hour.
export function handTo(time, hand, x, y) {
  if (hand === 'minute') return clockTimeAtPoint(time, 'minute', x, y);
  if (Math.hypot(x - 100, y - 100) < 12) return time;
  const angle = (Math.atan2(x - 100, 100 - y) * 180) / Math.PI;
  return { hour: ((Math.round((angle - time.minute / 4) / 30) % 12) + 12) % 12 || 12, minute: time.minute };
}

// A hand let go in the wrong place is a try; a short hand one number out while
// the minutes are still to be set is only half way there.
export function isSlip(time, target, hand) {
  if (hand === 'minute') return time.minute !== target.minute;
  if (time.hour === target.hour) return false;
  const off = Math.abs(time.hour - target.hour);
  return time.minute === target.minute || Math.min(off, 12 - off) > 1;
}

const POSITION = { 0: '12', 15: '3', 30: '6', 45: '9' };
export const setLine = (target) => `Set the clock to ${timeLabel(target)},`;
export const meansLine = (target) => `${timeLabel(target)} means the minute hand points to ${POSITION[target.minute]},`;
