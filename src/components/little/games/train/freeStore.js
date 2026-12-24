// What "my own" railways are saved as: one for each land, for each child, under
// its own key. Anything damaged is repaired or left out, never trusted.
import { LANDS } from './track.js';
import { bit, emptyBoard, neighbour, ON_TRACK, opposite, SIZE, sidesOf, blocks, thingsFor } from './freeTrack.js';
import { MAX_TRAINS } from './freeSim.js';

export const freeKey = (id) => `${id || 'askia'}_train_own_v1`;
export const newFree = () => ({ version: 1, night: false, last: null, lands: {} });
const ids = () => LANDS.map(({ id }) => id);

export function readBoard(saved, land) {
  const board = emptyBoard();
  if (typeof saved?.track === 'string' && saved.track.length === SIZE && /^[0-9a-f]+$/.test(saved.track)) {
    const mask = [...saved.track].map((digit) => parseInt(digit, 16));
    // A join only counts when both squares agree and it stays on the board.
    board.mask = mask.map((bits, cell) => sidesOf(bits).reduce((kept, side) => {
      const next = neighbour(cell, side);
      return next >= 0 && mask[next] & bit(opposite(side)) ? kept | bit(side) : kept;
    }, 0));
  }
  const kinds = thingsFor(land);
  for (const [key, kind] of Object.entries(saved?.things && typeof saved.things === 'object' ? saved.things : {})) {
    const cell = Number(key), joined = sidesOf(board.mask[cell] ?? 0).length;
    if (!Number.isInteger(cell) || cell < 0 || cell >= SIZE || String(cell) !== key || !kinds.includes(kind)) continue;
    if (blocks(kind) && joined) continue;
    if (ON_TRACK.includes(kind) && (kind === 'station' ? joined < 1 || joined > 2 : joined !== 2)) continue;
    board.things[cell] = kind;
  }
  return board;
}

export function readTrains(saved) {
  const seen = new Set();
  return (Array.isArray(saved?.trains) ? saved.trains : []).filter((train) => {
    const good = Number.isInteger(train?.colour) && train.colour >= 0 && train.colour < MAX_TRAINS && !seen.has(train.colour)
      && Number.isInteger(train.cell) && train.cell >= 0 && train.cell < SIZE && [0, 1, 2, 3].includes(train.side);
    if (good) seen.add(train.colour);
    return good;
  }).map(({ colour, cell, side }) => ({ colour, cell, side }));
}
export const writeBoard = (board, trains) => ({ track: board.mask.map((bits) => bits.toString(16)).join(''), things: { ...board.things }, trains });

export function readFree(id, storage) {
  const fresh = newFree();
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(freeKey(id)));
    if (v?.version !== 1) return fresh;
    const last = ['own', 'missions'].includes(v.last?.mode) && ids().includes(v.last.land) ? { mode: v.last.mode, land: v.last.land } : null;
    const lands = Object.fromEntries(ids().filter((land) => v.lands?.[land] && typeof v.lands[land] === 'object')
      .map((land) => [land, writeBoard(readBoard(v.lands[land], land), readTrains(v.lands[land]))]));
    return { version: 1, night: v.night === true, last, lands };
  } catch {
    return fresh;
  }
}
export function writeFree(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(freeKey(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
