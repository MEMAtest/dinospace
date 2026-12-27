// What the boys have saved on this tablet, as one file that can be kept safe or
// opened on another tablet. Pure: storage is always passed in.
//
// Every save the games write is picked up without being listed here. Only the
// things that belong to one tablet, not to a child, stay behind.
import { PLAYERS } from './players.js';
import { mergeRewards } from './playerRewards.js';
import { mergePlayLogs } from './playLog.js';

export const FAMILY_FILE_FORMAT = 'dinospace-family';
export const FAMILY_FILE_MAX = 30 * 1024 * 1024;
export const UNDO_KEY = 'dinospace_family_undo_v1';

const CHILDREN = PLAYERS.map(({ id }) => id);
const STAYS_HERE = [
  /^dinospace_family_/, /^amari_discovery_active_player$/, /^amari-sound-on$/, /^amari_voice_mode/,
  /^amari_game_(lifecycle_)?diagnostics_v1$/, /^dinospace_device_/, /_home_world$/, /^amari_storybook_active_child_v1$/,
];
export const isShared = (key) => typeof key === 'string' && key.length <= 200 && !STAYS_HERE.some((rule) => rule.test(key));

const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const parse = (text) => { try { return JSON.parse(text); } catch { return undefined; } };
const JOIN = '\u0001';

// Some older saves hold both boys in one record. Splitting them by child means
// one boy's progress is never swapped for the other's.
export function splitSave(key, text) {
  const value = parse(text);
  if (!isRecord(value)) return { [key]: text };
  const holds = (item) => isRecord(item) && CHILDREN.some((id) => Object.hasOwn(item, id));
  const place = holds(value) ? '' : Object.keys(value).find((name) => holds(value[name]));
  if (place === undefined) return { [key]: text };
  const inner = place ? value[place] : value, parts = {}, rest = { ...inner };
  for (const id of CHILDREN) if (Object.hasOwn(inner, id)) {
    parts[[key, place, id].join(JOIN)] = JSON.stringify(inner[id]);
    delete rest[id];
  }
  parts[[key, place, ''].join(JOIN)] = JSON.stringify(place ? { ...value, [place]: rest } : rest);
  return parts;
}
export function joinSaves(parts) {
  const saves = {}, groups = new Map();
  for (const [name, text] of Object.entries(parts)) {
    const [key, place, child] = name.split(JOIN);
    if (child === undefined) { saves[key] = text; continue; }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ place, child, value: parse(text) });
  }
  for (const [key, items] of groups) {
    const frame = items.find(({ child }) => child === '')?.value, place = items[0].place;
    const base = isRecord(frame) ? frame : {};
    const children = Object.fromEntries(items.filter(({ child, value }) => child && value !== undefined).map(({ child, value }) => [child, value]));
    saves[key] = JSON.stringify(place ? { ...base, [place]: { ...(isRecord(base[place]) ? base[place] : {}), ...children } } : { ...base, ...children });
  }
  return saves;
}
const keyOf = (part) => part.split(JOIN)[0];

export function readParts(storage) {
  const parts = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (isShared(key)) Object.assign(parts, splitSave(key, storage.getItem(key)));
  }
  return parts;
}

const isRewards = (key) => /_rewards_v2$/.test(key);

const highest = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((name) => {
  const x = a[name], y = b[name];
  return [name, typeof x === 'number' && typeof y === 'number' ? Math.max(x, y) : x === undefined ? y : y === undefined ? x : typeof x === 'boolean' ? x || y : x];
}));

// Saves that hold several separate creations: a railway for each land, a jigsaw
// for each picture. Each one is compared by itself, so none goes missing.
const HOLDS_MANY = [[/_train_own_v1$/, ['lands']], [/_jigsaws_v1$/, ['done', 'progress']], [/_blocks_v1$/, ['builds', 'kept']], [/_blocks_v2$/, ['items', 'copies']], [/_music_v1$/, ['songs']], [/_story_movies_v1$/, ['stories']]];
const size = (value) => (value === undefined ? -1 : JSON.stringify(value).length);
function eachCreation(fields, a, b) {
  const [fuller, other] = size(a) >= size(b) ? [a, b] : [b, a], next = { ...fuller };
  for (const field of fields) if (isRecord(a[field]) && isRecord(b[field])) {
    next[field] = Object.fromEntries([...new Set([...Object.keys(a[field]), ...Object.keys(b[field])])]
      .map((id) => [id, size(fuller[field][id]) >= size(other[field][id]) ? fuller[field][id] : other[field][id]]));
  }
  return next;
}

// The tablet and the file both have this save. Returns the text to keep.
export function settle(part, mine, theirs) {
  if (mine === theirs) return mine;
  const key = keyOf(part), a = parse(mine), b = parse(theirs);
  if (isRewards(key) && isRecord(a) && isRecord(b)) return JSON.stringify({ ...b, ...a, ...mergeRewards(a, b) });
  if (/_play_log_v1$/.test(key)) return JSON.stringify(mergePlayLogs(a, b));
  if (/_(points|streak)$/.test(key) && typeof a === 'number' && typeof b === 'number') return JSON.stringify(Math.max(a, b));
  if (/_(games_played|game_levels_v1|little_progress)$/.test(key) && isRecord(a) && isRecord(b)
    && [...Object.values(a), ...Object.values(b)].every((value) => typeof value !== 'object')) return JSON.stringify(highest(a, b));
  if (/_(earned_sticker_ids_v1|favourite_games)$/.test(key) && Array.isArray(a) && Array.isArray(b)) return JSON.stringify([...new Set([...a, ...b])]);
  const fields = HOLDS_MANY.find(([rule]) => rule.test(key))?.[1];
  if (fields && isRecord(a) && isRecord(b)) return JSON.stringify(eachCreation(fields, a, b));
  // A game's own record stays whole, so it is always one the game can read.
  // The one with more in it stays.
  return mine.length >= theirs.length ? mine : theirs;
}

// Put changed parts back into storage, whole saves at a time. If the tablet
// runs out of room, everything already written is put back as it was.
export function writeParts(storage, write) {
  const keys = new Set(Object.keys(write).map(keyOf));
  if (!keys.size) return true;
  const before = new Map(), all = { ...readParts(storage), ...write };
  const wanted = joinSaves(Object.fromEntries(Object.entries(all).filter(([part]) => keys.has(keyOf(part)))));
  try {
    for (const key of keys) {
      before.set(key, storage.getItem(key));
      storage.setItem(key, wanted[key]);
    }
    return true;
  } catch {
    for (const [key, text] of before) { try { if (text === null) storage.removeItem(key); else storage.setItem(key, text); } catch { /* it fitted before */ } }
    return false;
  }
}

export function makeFamilyFile(storage, { now = new Date(), stories = null } = {}) {
  return JSON.stringify({ format: FAMILY_FILE_FORMAT, version: 1, savedAt: now.toISOString(), saves: joinSaves(readParts(storage)), ...(stories ? { stories } : {}) });
}
export function readFamilyFile(text) {
  if (typeof text !== 'string' || text.length > FAMILY_FILE_MAX * 5) throw new Error('That file is too big to be a Dinospace save.');
  const file = parse(text);
  if (!isRecord(file) || file.format !== FAMILY_FILE_FORMAT || !isRecord(file.saves)) throw new Error('That is not a Dinospace save file.');
  if (file.version !== 1) throw new Error('That file was made by a newer Dinospace. Refresh the app, then try again.');
  const saves = Object.fromEntries(Object.entries(file.saves).filter(([key, value]) => isShared(key) && typeof value === 'string'));
  if (!Object.keys(saves).length) throw new Error('There is nothing saved in that file.');
  return { savedAt: typeof file.savedAt === 'string' ? file.savedAt : '', saves, stories: typeof file.stories === 'string' ? file.stories : null };
}
// Bring a file back. Nothing already here is lost: where both have a save, the
// fuller one stays, and stars never go down.
export function restoreSaves(storage, saves) {
  const parts = readParts(storage), write = {};
  for (const [key, text] of Object.entries(saves)) for (const [part, theirs] of Object.entries(splitSave(key, text))) {
    const mine = parts[part];
    const kept = mine === undefined ? theirs : settle(part, mine, theirs);
    if (kept !== mine) write[part] = kept;
  }
  const undo = Object.fromEntries([...new Set(Object.keys(write).map(keyOf))].map((key) => [key, storage.getItem(key)]));
  if (!writeParts(storage, write)) return { ok: false, changed: 0, undo: null };
  return { ok: true, changed: Object.keys(undo).length, undo };
}
export function undoRestore(storage, undo) {
  for (const [key, text] of Object.entries(undo || {})) {
    if (!isShared(key)) continue;
    if (text === null) storage.removeItem(key); else storage.setItem(key, text);
  }
}
