// What a child has made: one build in each world, kept under their own key.
import { playerStorageKey } from '../../../../data/players.js';
import { COLOUR, PIECE, WORLDS, WORLD } from './blockCatalog.js';
import { canPlace, occupied, tall } from './blockLogic.js';

export const storageKey = (playerId) => playerStorageKey(playerId, 'blocks_v1');

export const newSave = () => ({ world: 'meadow', night: false, builds: {}, kept: {}, done: [], cheered: false });

const pack = (blocks) => blocks.map((b) => [b.k, b.x, b.y, b.z, b.c, b.r]);

// Anything damaged or out of place is dropped, block by block.
export function unpack(list, size) {
  if (!Array.isArray(list)) return [];
  const blocks = [];
  const used = occupied(blocks);
  for (const item of list) {
    if (!Array.isArray(item)) continue;
    const [k, x, y, z, c, r] = item;
    if (!Object.hasOwn(PIECE, k) || !Object.hasOwn(COLOUR, c) || ![0, 1, 2, 3].includes(r)) continue;
    const b = { k, x, y, z, c, r };
    if (!canPlace(blocks, b, size, used)) continue;
    for (let h = 0; h < tall(k); h += 1) used.set(`${x},${y + h},${z}`, blocks.length);
    blocks.push(b);
  }
  return blocks;
}

export function readSave(playerId, size, storage) {
  const save = newSave();
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage).getItem(storageKey(playerId)));
    if (raw?.v !== 1) return save;
    if (Object.hasOwn(WORLD, raw.world)) save.world = raw.world;
    save.night = raw.night === true;
    save.cheered = raw.cheered === true;
    if (Array.isArray(raw.done)) save.done = raw.done.filter((id) => typeof id === 'string').slice(0, 20);
    for (const { id } of WORLDS) {
      for (const part of ['builds', 'kept']) {
        const blocks = unpack(raw[part]?.[id], size);
        if (blocks.length) save[part][id] = blocks;
      }
    }
  } catch { /* A fresh board is always safe. */ }
  return save;
}

export function writeSave(playerId, save, storage) {
  const packAll = (part) => Object.fromEntries(Object.entries(part).map(([id, blocks]) => [id, pack(blocks)]));
  try {
    (storage ?? globalThis.localStorage).setItem(storageKey(playerId), JSON.stringify({ v: 1, ...save, builds: packAll(save.builds), kept: packAll(save.kept) }));
    return true;
  } catch {
    return false;
  }
}
