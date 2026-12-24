// Each child's jigsaws: the size they like, what they have finished and every
// puzzle still in pieces. Old jigsaw saves are only ever read.
import { SIZES } from './jigsawShape.js';

export const saveKey = (playerId) => `${playerId || 'amari'}_jigsaws_v1`;
export const newSave = (big) => ({ version: 1, size: big ? 9 : 4, current: null, done: {}, progress: {} });
export const puzzleKey = (pictureId, size) => `${pictureId}:${size}`;

const record = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const storageOr = (storage) => storage ?? globalThis.localStorage;

export const validProgress = (p, size) => record(p) && Number.isSafeInteger(p.seed) && p.seed > 0 && typeof p.edges === 'boolean'
  && Array.isArray(p.placed) && p.placed.length <= size && new Set(p.placed).size === p.placed.length
  && p.placed.every((i) => Number.isInteger(i) && i >= 0 && i < size);

// One damaged puzzle is dropped on its own; the rest of the box survives.
export function readSave(playerId, big, storage) {
  const fresh = newSave(big);
  try {
    const v = JSON.parse(storageOr(storage).getItem(saveKey(playerId)));
    if (!record(v) || v.version !== 1) return fresh;
    const done = {}, progress = {};
    for (const [id, sizes] of Object.entries(record(v.done) ? v.done : {})) {
      if (Array.isArray(sizes)) done[id] = SIZES.filter((n) => sizes.includes(n));
    }
    for (const [key, value] of Object.entries(record(v.progress) ? v.progress : {})) {
      const size = Number(key.split(':')[1]);
      if (SIZES.includes(size) && validProgress(value, size)) progress[key] = value;
    }
    return {
      version: 1,
      size: SIZES.includes(v.size) ? v.size : fresh.size,
      current: typeof v.current === 'string' && progress[v.current] ? v.current : null,
      done, progress,
    };
  } catch {
    return fresh;
  }
}
export function writeSave(playerId, value, storage) {
  try {
    storageOr(storage).setItem(saveKey(playerId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const openPuzzle = (save, pictureId, size, seed) => {
  const key = puzzleKey(pictureId, size);
  return { ...save, size, current: key, progress: { ...save.progress, [key]: save.progress[key] ?? { seed, placed: [], edges: false } } };
};
export const updatePuzzle = (save, key, patch) => (save.progress[key]
  ? { ...save, progress: { ...save.progress, [key]: { ...save.progress[key], ...patch } } }
  : save);
export const finishPuzzle = (save, key) => {
  const [id, size] = key.split(':'), progress = { ...save.progress };
  delete progress[key];
  const sizes = [...(save.done[id] ?? []), Number(size)];
  return { ...save, current: null, progress, done: { ...save.done, [id]: SIZES.filter((n) => sizes.includes(n)) } };
};

// Finished pictures from the old Puzzle Pop, as piece counts.
export function oldDone(playerId, chapters, storage) {
  try {
    const root = JSON.parse(storageOr(storage).getItem('amari_puzzle_pop_batch2_v1'));
    const ids = root.children[playerId || 'amari'].completedSceneIds;
    return Object.fromEntries(chapters.flatMap(({ grid, scenes }) => scenes
      .filter(({ id }) => ids.includes(id)).map(({ id }) => [id, [grid * grid]])));
  } catch {
    return {};
  }
}
// The little marks on a shelf picture.
export const marksFor = (save, old, pictureId) => ({
  done: SIZES.filter((n) => save.done[pictureId]?.includes(n) || old[pictureId]?.includes(n)),
  going: SIZES.filter((n) => save.progress[puzzleKey(pictureId, n)]?.placed.length > 0),
});
