// What a child has made: a shelf of builds, and which one is out in each world.
import { playerStorageKey } from '../../../../data/players.js';
import { isName, named } from './blockNames.js';
import { COLOUR, FIRST_GRID, GRID, MAX_BUILDS, PIECE, WORLD, WORLDS } from './blockCatalog.js';
import { canPlace, flatKey, occupied, tall } from './blockLogic.js';

export const storageKey = (playerId) => playerStorageKey(playerId, 'blocks_v2');
// The save before there was a shelf. It is only ever read.
export const firstKey = (playerId) => playerStorageKey(playerId, 'blocks_v1');

export const newSave = () => ({ world: WORLDS[0].id, night: false, items: {}, now: {}, copies: {}, done: [], cheered: false, made: 0 });

// The last number says where a road is joined on (`l`), or which blocks hold on to this one (`g`).
export const pack = (blocks) => blocks.map((b) => [b.k, b.x, b.y, b.z, b.c, b.r, ...((b.l ?? b.g) === undefined ? [] : [b.l ?? b.g])]);
const isJoins = (l) => Number.isInteger(l) && l >= 0 && l < 16;

// Anything damaged or out of place is dropped, block by block.
export function unpack(list, size, shift = 0) {
  if (!Array.isArray(list)) return [];
  const blocks = [];
  const used = occupied(blocks);
  for (const item of list) {
    if (!Array.isArray(item)) continue;
    const [k, x0, y, z0, c, r, l] = item;
    if (!Object.hasOwn(PIECE, k) || !Object.hasOwn(COLOUR, c) || ![0, 1, 2, 3].includes(r)) continue;
    const b = { k, x: x0 + shift, y, z: z0 + shift, c, r };
    if (PIECE[k].flat && k !== 'water') b.l = isJoins(l) ? l : 0;
    else if (k === 'block' && Number.isInteger(l) && l > 0) b.g = l;
    if (!canPlace(blocks, b, size, used)) continue;
    if (PIECE[k].flat) used.set(flatKey(b.x, y, b.z), blocks.length);
    else for (let h = 0; h < tall(k); h += 1) used.set(`${b.x},${y + h},${b.z}`, blocks.length);
    blocks.push(b);
  }
  return blocks;
}

// ---- the shelf ---------------------------------------------------------------
// Every world has something out on its board, even before it has a name on the shelf.
export const currentId = (save) => save.now[save.world] ?? `first-${save.world}`;
export const currentBlocks = (save) => save.items[currentId(save)]?.blocks;
// The last few he cleared wait there too, and the last few surprises he built, but they never take the room of the others.
const CLEARED = 'gone-',
  SURPRISE = 'made-',
  KEEP = 3;
const isCleared = (id) => id.startsWith(CLEARED) || id.startsWith(SURPRISE);
export const hasRoom = (save) => Object.keys(save.items).filter((id) => !isCleared(id)).length < MAX_BUILDS;
export const onShelf = (save) =>
  Object.entries(save.items)
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => b.at - a.at);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// The board as he has just changed it. An empty one takes no room on the shelf.
export function withBlocks(save, blocks, at = Date.now()) {
  const id = currentId(save),
    items = { ...save.items };
  if (blocks.length) items[id] = { ...items[id], world: save.world, at, blocks };
  else delete items[id];
  return { items, now: { ...save.now, [save.world]: id } };
}
export function withNew(save, blocks, at = Date.now()) {
  const id = `b${at.toString(36)}`;
  const now = { ...save.now, [save.world]: id };
  return withBlocks({ ...save, now }, blocks, at);
}
export const withSurprise = (save, blocks, at = Date.now()) => withCleared(save, blocks, at, SURPRISE);
// `was`: the build as it stood on the shelf, with its name, heart and photo.
export function withCleared(save, blocks, at = Date.now(), name = CLEARED, was = {}) {
  if (blocks.length < 3 || Object.values(save.items).some((item) => same(item.blocks, blocks))) return {};
  const items = { ...save.items, [name + at.toString(36)]: { ...was, world: save.world, at, blocks } };
  const old = Object.keys(items).filter((id) => id.startsWith(name)).sort((a, b) => items[b].at - items[a].at); // prettier-ignore
  for (const id of old.slice(KEEP)) delete items[id];
  return { items };
}
// He took it back, so it needs no second place, and it is what it was.
export function withoutCleared(save, blocks) {
  const waits = ([id, item]) => isCleared(id) && same(item.blocks, blocks),
    all = Object.entries(save.items),
    [, was] = all.find(waits) ?? [],
    items = Object.fromEntries(all.filter((entry) => !waits(entry))),
    id = currentId(save);
  if (was && items[id]) items[id] = { ...was, ...items[id] };
  return { items };
}
// One he cleared is an ordinary build again once he opens it.
export function withOpen(save, id, at = Date.now()) {
  const { world } = save.items[id];
  if (!isCleared(id)) return { world, now: { ...save.now, [world]: id } };
  const { [id]: item, ...items } = save.items,
    name = `b${at.toString(36)}`;
  return { world, items: { ...items, [name]: item }, now: { ...save.now, [world]: name } };
}
export function without(save, id) {
  const items = { ...save.items },
    now = { ...save.now };
  delete items[id];
  for (const world of Object.keys(now)) if (now[world] === id) delete now[world];
  return { items, now };
}

// A picture he is copying is kept as he goes. Once finished it joins his shelf.
export const withCopy = (save, id, blocks) => ({ copies: { ...save.copies, [id]: blocks } });
export function withFinished(save, id, blocks, at = Date.now(), world = 'meadow') {
  const copies = { ...save.copies },
    plain = JSON.stringify(blocks);
  delete copies[id];
  if (!hasRoom(save) || Object.values(save.items).some((item) => JSON.stringify(item.blocks) === plain)) return { copies };
  // One he has changed since is his; the new one goes beside it.
  let name = `copy-${id}`;
  for (let n = 2; save.items[name]; n += 1) name = `copy-${id}-${n}`;
  return { copies, items: { ...save.items, [name]: { world, at, blocks } } };
}

// ---- his gallery: names, hearts and photos -----------------------------------
export const withNames = (save) => ({ items: named(save.items) });
export const withExtra = (save, id, extra) => (save.items[id] ? { items: { ...save.items, [id]: { ...save.items[id], ...extra } } } : {});
// `cover`: from which side he took its photo (a), and which world was behind it (w).
function extras({ name, heart, cover }) {
  const more = {};
  if (isName(name)) more.name = name;
  if (heart === true) more.heart = true;
  if (Number.isFinite(cover?.a) && Object.hasOwn(WORLD, cover.w)) more.cover = { a: cover.a, w: cover.w };
  return more;
}

// ---- reading and writing -----------------------------------------------------
function common(raw, save) {
  if (Object.hasOwn(WORLD, raw.world)) save.world = raw.world;
  save.night = raw.night === true;
  save.cheered = raw.cheered === true;
  save.made = Number.isInteger(raw.made) && raw.made > 0 ? Math.min(raw.made, 99999) : 0;
  if (Array.isArray(raw.done)) save.done = raw.done.filter((id) => typeof id === 'string').slice(0, 120);
  return save;
}
// Before the shelf there was one build in each world, and the one before it.
function fromFirst(raw, size) {
  const save = common(raw, newSave());
  const shift = (size - (size === GRID.big ? FIRST_GRID.big : FIRST_GRID.little)) / 2;
  for (const { id: world } of WORLDS) {
    const out = unpack(raw.builds?.[world], size, shift),
      before = unpack(raw.kept?.[world], size, shift);
    if (out.length) save.items[`first-${world}`] = { world, at: 2, blocks: out };
    if (before.length) save.items[`before-${world}`] = { world, at: 1, blocks: before };
  }
  return save;
}

export function readSave(playerId, size, storage) {
  const read = (key) => {
    try {
      return JSON.parse((storage ?? globalThis.localStorage).getItem(key));
    } catch {
      return null; // A fresh board is always safe.
    }
  };
  const raw = read(storageKey(playerId));
  if (raw?.v !== 2) {
    const first = read(firstKey(playerId));
    return first?.v === 1 ? fromFirst(first, size) : newSave();
  }
  const save = common(raw, newSave());
  for (const [id, item] of Object.entries(raw.items ?? {}).slice(0, MAX_BUILDS * 2)) {
    if (!/^[a-z0-9-]{1,40}$/.test(id) || !Object.hasOwn(WORLD, item?.world)) continue;
    const blocks = unpack(item.blocks, size);
    if (blocks.length) save.items[id] = { world: item.world, at: Number.isFinite(item.at) ? item.at : 0, blocks, ...extras(item) };
  }
  for (const [id, list] of Object.entries(raw.copies ?? {}).slice(0, 120)) {
    const blocks = unpack(list, size);
    if (/^[a-z0-9-]{1,40}$/.test(id) && blocks.length) save.copies[id] = blocks;
  }
  for (const { id } of WORLDS)
    if (typeof raw.now?.[id] === 'string' && /^[a-z0-9-]{1,40}$/.test(raw.now[id])) save.now[id] = raw.now[id];
  return save;
}

export function writeSave(playerId, save, storage) {
  const items = Object.fromEntries(Object.entries(save.items).map(([id, item]) => [id, { ...item, blocks: pack(item.blocks) }]));
  const copies = Object.fromEntries(Object.entries(save.copies).map(([id, blocks]) => [id, pack(blocks)]));
  try {
    (storage ?? globalThis.localStorage).setItem(storageKey(playerId), JSON.stringify({ v: 2, ...save, items, copies }));
    return true;
  } catch {
    return false;
  }
}
