// The pictures on the tracing row, how a finger moves along a stroke, and what
// is remembered. Leaving the path never loses anything: it just waits.
import { playerStorageKey } from '../../../../data/players.js';
import { getLetter } from './letterData.js';
import { LETTER_STROKES, LINE_STROKES } from './tracePaths.js';
import { SAY } from './letterWords.js';

const drive = (id, strokes, vehicle, say, stretch = false) => Object.freeze({ id, kind: stretch ? 'line' : 'shape', strokes, vehicle, line: say, stretch });
const NAME = ['A', 'S', 'K', 'I', 'a', 's', 'k', 'i'];
const REST = 'tpnmdgocerhbflujvwyzqx'.split('');
const FRIENDS = ['🦖', '🚗', '🚜', '🦕', '🐞', '🚒'];
const letterItem = (letter, i) => {
  const picture = getLetter(letter.toLowerCase());
  return Object.freeze({ id: letter, kind: 'letter', strokes: LETTER_STROKES[letter], vehicle: FRIENDS[i % FRIENDS.length], letter: picture.letter, picture, stretch: false });
};

export const ITEMS = Object.freeze([
  drive('road', LINE_STROKES.road, '🚗', SAY.road, true),
  drive('hills', LINE_STROKES.hills, '🚜', SAY.road, true),
  drive('rocket', LINE_STROKES.rocket, '🚀', SAY.rocket, true),
  drive('steps', LINE_STROKES.steps, '🦕', SAY.steps, true),
  drive('circle', LINE_STROKES.circle, '🐞', SAY.circle),
  drive('cross', LINE_STROKES.cross, '🚒', SAY.cross),
  drive('square', LINE_STROKES.square, '🚗', SAY.square),
  drive('triangle', LINE_STROKES.triangle, '🦖', SAY.triangle),
  ...[...NAME, ...REST].map(letterItem),
]);
export const itemAt = (id) => Math.max(0, ITEMS.findIndex((item) => item.id === id));
export const nextItem = (id) => ITEMS[(itemAt(id) + 1) % ITEMS.length];

// Fit the ink into the paper. Lines may stretch to fill it; letters and shapes
// keep their form.
export function fitStrokes(strokes, width, height, { pad, stretch = false }) {
  const xs = strokes.flat().map(([x]) => x), ys = strokes.flat().map(([, y]) => y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const wide = Math.max(...xs) - left, tall = Math.max(...ys) - top;
  const roomX = Math.max(1, width - 2 * pad.x), roomY = Math.max(1, height - 2 * pad.y);
  let sx = wide ? roomX / wide : Infinity, sy = tall ? roomY / tall : Infinity;
  if (!stretch) sx = sy = Math.min(sx, sy);
  if (!Number.isFinite(sx)) sx = 1;
  if (!Number.isFinite(sy)) sy = 1;
  const x0 = (width - wide * sx) / 2, y0 = (height - tall * sy) / 2;
  return strokes.map((stroke) => stroke.map(([x, y]) => [x0 + (x - left) * sx, y0 + (y - top) * sy]));
}

// Evenly spaced points along a stroke.
export function sample(points, step = 6) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const count = Math.ceil(Math.hypot(bx - ax, by - ay) / step);
    for (let k = 1; k <= count; k += 1) out.push([ax + (bx - ax) * k / count, ay + (by - ay) * k / count]);
  }
  if (out.length === 1) out.push(points[0]);
  return out;
}

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Only the next short piece of path can be reached, so a loop or a corner is
// never jumped. Anywhere else, the vehicle stays where it was.
export function advance(samples, cursor, finger, reach, step = 6) {
  const ahead = Math.min(samples.length - 1, cursor + Math.max(2, Math.round(reach * 1.5 / step)));
  let best = cursor, near = Infinity;
  for (let i = cursor; i <= ahead; i += 1) {
    const d = gap(samples[i], finger);
    if (d <= reach && d <= near) { near = d; best = i; }
  }
  return best;
}
export const reached = (samples, cursor, reach, step = 6) => cursor >= samples.length - 1 - Math.floor(reach * 0.35 / step);

export const emptyTrace = () => ({ v: 1, at: ITEMS[0].id, done: {} });
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const traceKey = (playerId) => playerStorageKey(playerId, 'bigtrace_v1');
export function readTrace(playerId, storage = store()) {
  try {
    const saved = JSON.parse(storage?.getItem(traceKey(playerId)) ?? 'null');
    if (saved?.v !== 1 || !saved.done || typeof saved.done !== 'object') return emptyTrace();
    const done = Object.fromEntries(ITEMS.filter(({ id }) => Number.isInteger(saved.done[id]) && saved.done[id] > 0).map(({ id }) => [id, saved.done[id]]));
    return { v: 1, at: ITEMS[itemAt(saved.at)].id, done };
  } catch { return emptyTrace(); }
}
export function writeTrace(playerId, save, storage = store()) {
  try { storage.setItem(traceKey(playerId), JSON.stringify(save)); return true; } catch { return false; }
}
export const finishTrace = (save, id) => ({ ...save, done: { ...save.done, [id]: (save.done[id] ?? 0) + 1 } });
