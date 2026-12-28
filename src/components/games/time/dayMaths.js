import { clockTimeAtPoint } from '../../../data/timeLineInteraction.js';

// Which hand a finger has hold of: the nearer tip, or by how far out it is
// when the two hands lie on top of each other. (The face is 200 across.)
export function pickHand(time, x, y, hoursOnly = false) {
  if (hoursOnly) return 'hour';
  const tip = (degrees, length) =>
    Math.hypot(x - 100 - Math.sin((degrees * Math.PI) / 180) * length, y - 100 + Math.cos((degrees * Math.PI) / 180) * length);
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
