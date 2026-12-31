// How far he has come in each game: his stars in the five lands, and the board he was in the middle of. No pictures here.
import { LANDS, MISSIONS, STARS } from './tableLands.js';
import { rowOver } from './rowRules.js';
import { GRIDS, wrongPlaces } from './toyGrid.js';

const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high,
  list = (v, n, ok) => Array.isArray(v) && v.length === n && v.every(ok);
// `now` is the board he is on; `kept` has the ones he left half way in the other lands.
const fresh = () => ({ land: 0, stars: LANDS.map(() => 0), now: null, kept: LANDS.map(() => null) });
export const emptyLands = () => ({ v: 1, row: fresh(), grid: fresh() });
// The first land is always open, and each other one when the land before it has all its stars.
export const isOpen = (stars, land) => land === 0 || stars[land - 1] >= STARS || stars[land] > 0;
// The very first board of all is the plain one. After that he has his own place in the line.
export const missionOf = (stars, land, luck = 0) => MISSIONS[(stars[land] ? stars[land] + luck : 0) % MISSIONS.length];

function mendRow(now, land) {
  const rules = LANDS[land].row,
    n = rules.size * rules.size;
  if (!list(now?.board, n, (v) => whole(v, 0, 2)) || !whole(now.turn, 1, 2)) return null;
  const { order } = now,
    used = now.board.flatMap((v, i) => (v ? [i] : []));
  if (!list(order, used.length, (i) => used.includes(i)) || new Set(order).size !== order.length) return null;
  const [mine, other] = [1, 2].map((who) => now.board.filter((v) => v === who).length);
  if (Math.abs(mine - other) > 1 || (rules.keep && Math.max(mine, other) > rules.keep)) return null;
  if (rowOver(rules, now)) return null;
  // `was`: the board before a move that the owl has asked about.
  const was = now.was ? mendRow({ ...now.was, was: null }, land) : null;
  return { board: now.board, order, turn: now.turn, moves: whole(now.moves, 0, 999) ? now.moves : 0, ...(was && { was }) };
}
function mendGrid(now) {
  const shape = GRIDS[now?.level],
    n = shape ? shape.size * shape.size : 0;
  if (!shape || !MISSIONS.includes(now.mission)) return null;
  if (!list(now.full, n, (v) => whole(v, 1, shape.size)) || !list(now.cells, n, (v) => whole(v, 0, shape.size))) return null;
  const wrong = wrongPlaces(now.full, now.cells);
  if (now.mission !== 'wrong' && wrong.length) return null;
  if (!now.cells.includes(0) && !wrong.length) return null;
  const hid = Array.isArray(now.hid) ? now.hid.filter((i) => whole(i, 0, n - 1) && now.cells[i]) : [];
  return { level: now.level, mission: now.mission, full: now.full, cells: now.cells, hid };
}
export function mendLands(v) {
  const clean = emptyLands();
  if (!v || typeof v !== 'object' || v.v !== 1) return clean;
  for (const kind of ['row', 'grid']) {
    const was = v[kind],
      now = clean[kind];
    if (list(was?.stars, LANDS.length, (n) => whole(n, 0, 99999))) now.stars = [...was.stars];
    if (whole(was?.land, 0, LANDS.length - 1) && isOpen(now.stars, was.land)) now.land = was.land;
    const mend = (one, land) => (kind === 'row' ? mendRow(one, land) : mendGrid(one));
    now.now = mend(was?.now, now.land);
    if (Array.isArray(was?.kept)) now.kept = LANDS.map((_, i) => (i === now.land ? null : mend(was.kept[i], i)));
  }
  return clean;
}
// Another land has a board of its own. The one he leaves waits there until he comes back.
export const goTo = (save, kind, land) => {
  const was = save[kind];
  if (land === was.land) return save;
  const kept = was.kept.map((one, i) => (i === was.land ? was.now : i === land ? null : one));
  return { ...save, [kind]: { ...was, land, now: was.kept[land], kept } };
};
export const keepNow = (save, kind, now) => ({ ...save, [kind]: { ...save[kind], now } });
export const addStar = (save, kind) => {
  const { land, stars } = save[kind];
  return { ...save, [kind]: { ...save[kind], now: null, stars: stars.map((n, i) => (i === land ? n + 1 : n)) } };
};
// The land that this last star opened, or null.
export const justOpened = ({ land, stars }) => (stars[land] === STARS && land + 1 < LANDS.length ? land + 1 : null);

const keyOf = (id) => `${id || 'amari'}_table_lands_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
export function readLands(id, storage = store()) {
  try {
    return mendLands(JSON.parse(storage?.getItem(keyOf(id)) ?? 'null'));
  } catch {
    return emptyLands();
  }
}
export function writeLands(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
