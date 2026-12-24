// What "my own" railways are saved as: one for each land, for each child, under
// its own key. Anything damaged is repaired or left out, never trusted.
import { LANDS } from './track.js';
import { bit, emptyBoard, isStraight, neighbour, ON_TRACK, opposite, SIZE, sidesOf, blocks, thingsFor } from './freeTrack.js';
import { MAX_TRAINS } from './freeSim.js';
import { SIGN_COLOURS, signKinds } from './freeRiders.js';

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
    if (kind === 'crossing' && !isStraight(board.mask[cell])) continue;
    board.things[cell] = kind;
  }
  // Older saves have no bridges over other track: their crossings stay flat.
  for (const [key, axis] of Object.entries(saved?.over && typeof saved.over === 'object' ? saved.over : {})) {
    const cell = Number(key);
    if (String(cell) === key && board.mask[cell] === 15 && (axis === 0 || axis === 1)) board.over[cell] = axis;
  }
  return board;
}

export const readSmiles = (saved) => (Number.isInteger(saved?.smiles) && saved.smiles > 0 ? Math.min(saved.smiles, 9999) : 0);
// Picture signs, kept only for squares which still have a station.
export function readSigns(saved, board, land) {
  const signs = {}, kinds = signKinds(land);
  for (const [key, sign] of Object.entries(saved?.signs && typeof saved.signs === 'object' ? saved.signs : {})) {
    if (board.things[key] === 'station' && kinds.includes(sign?.kind) && Number.isInteger(sign.colour) && sign.colour >= 0 && sign.colour < SIGN_COLOURS.length) signs[key] = { kind: sign.kind, colour: sign.colour };
  }
  return signs;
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
// Bridges, station signs and smiles are written only when there are some, so
// a railway without them is saved exactly as it always was.
export function writeBoard(board, trains, { signs = {}, smiles = 0 } = {}) {
  return {
    track: board.mask.map((bits) => bits.toString(16)).join(''), things: { ...board.things }, trains,
    ...(Object.keys(board.over ?? {}).length ? { over: { ...board.over } } : {}),
    ...(Object.keys(signs).length ? { signs } : {}),
    ...(smiles > 0 ? { smiles } : {}),
  };
}

export function readFree(id, storage) {
  const fresh = newFree();
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(freeKey(id)));
    if (v?.version !== 1) return fresh;
    const last = ['own', 'missions'].includes(v.last?.mode) && ids().includes(v.last.land) ? { mode: v.last.mode, land: v.last.land } : null;
    const lands = Object.fromEntries(ids().filter((land) => v.lands?.[land] && typeof v.lands[land] === 'object')
      .map((land) => {
        const saved = v.lands[land], board = readBoard(saved, land);
        return [land, writeBoard(board, readTrains(saved), { signs: readSigns(saved, board, land), smiles: readSmiles(saved) })];
      }));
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
