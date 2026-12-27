import test from 'node:test';
import assert from 'node:assert/strict';
import { isShared, joinSaves, makeFamilyFile, readFamilyFile, readParts, restoreSaves, splitSave, undoRestore } from '../src/data/familySave.js';
import { addToPlayLog, cleanPlayLog, dayOf, howItGoes, lastDays, mergePlayLogs, playLogKey, readPlayLog, sumPlay } from '../src/data/playLog.js';

const makeStorage = (saves = {}, room = Infinity) => {
  const map = new Map(Object.entries(saves));
  return {
    get length() { return map.size; }, key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { if (String(value).length > room) throw new Error('full'); map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); }, all: () => Object.fromEntries(map),
  };
};
const j = JSON.stringify;

test('a broken tablet comes back exactly as it was', () => {
  const saves = {
    amari_points: '40', amari_rewards_v2: j({ version: 2, points: 40, gamesPlayed: { shop: 3 }, earnedStickerIds: [] }),
    askia_train_own_v1: j({ version: 1, lands: { city: { track: '0a0', things: {}, trains: [] } } }),
    amari_letter_trace_progress_v1: j({ amari: { a: 2 }, askia: { s: 1 } }), 'survey_trail_v1:amari': 'not json at all',
    amari_discovery_active_player: '"amari"', amari_voice_mode_v4: '"device"',
  };
  const file = readFamilyFile(makeFamilyFile(makeStorage(saves)));
  const fresh = makeStorage(), result = restoreSaves(fresh, file.saves);
  assert.equal(result.ok, true);
  const { amari_discovery_active_player: a, amari_voice_mode_v4: b, ...children } = saves;
  assert.ok(a && b);
  assert.deepEqual(fresh.all(), children);
});

test('things that belong to the tablet stay on it', () => {
  for (const key of ['amari_discovery_active_player', 'amari-sound-on', 'amari_voice_mode_v4', 'amari_game_diagnostics_v1', 'dinospace_device_id', 'askia_home_world']) assert.equal(isShared(key), false, key);
  for (const key of ['askia_train_own_v1', 'rocket_hangar_v1:amari', 'amari_new_game_v1']) assert.equal(isShared(key), true, key);
});

test('stars never go down and nothing newer is lost', () => {
  const here = makeStorage({ amari_rewards_v2: j({ version: 2, points: 90, gamesPlayed: { shop: 9 }, earnedStickerIds: [] }), amari_band_v1: j({ songs: [1, 2, 3, 4] }) });
  restoreSaves(here, { amari_rewards_v2: j({ version: 2, points: 40, gamesPlayed: { shop: 3, band: 2 }, earnedStickerIds: [] }), amari_band_v1: j({ songs: [] }) });
  const stars = JSON.parse(here.getItem('amari_rewards_v2'));
  assert.equal(stars.points, 90);
  assert.deepEqual(stars.gamesPlayed, { shop: 9, band: 2 });
  assert.equal(here.getItem('amari_band_v1'), j({ songs: [1, 2, 3, 4] }));
});

test('railways and jigsaws are brought back one by one', () => {
  const here = makeStorage({ askia_train_own_v1: j({ version: 1, lands: { city: { track: '00000000' }, snow: { track: '1' } } }) });
  restoreSaves(here, { askia_train_own_v1: j({ version: 1, lands: { beach: { track: '222' }, snow: { track: '12345' } } }) });
  assert.deepEqual(JSON.parse(here.getItem('askia_train_own_v1')).lands, { city: { track: '00000000' }, snow: { track: '12345' }, beach: { track: '222' } });
});

test('block builds are brought back world by world', () => {
  const here = makeStorage({ askia_blocks_v1: j({ v: 1, builds: { moon: [[1, 2, 3]] }, kept: {} }) });
  restoreSaves(here, { askia_blocks_v1: j({ v: 1, builds: { river: [[4]] }, kept: {} }) });
  assert.deepEqual(JSON.parse(here.getItem('askia_blocks_v1')).builds, { moon: [[1, 2, 3]], river: [[4]] });
});

test('block builds on the shelf are all brought back', () => {
  const here = makeStorage({ askia_blocks_v2: j({ v: 2, items: { a1: { world: 'moon', blocks: [[1, 2, 3]] } }, now: {} }) });
  restoreSaves(here, { askia_blocks_v2: j({ v: 2, items: { b1: { world: 'moon', blocks: [[4]] } }, now: {} }) });
  assert.deepEqual(Object.keys(JSON.parse(here.getItem('askia_blocks_v2')).items).sort(), ['a1', 'b1']);
});

test('both boys in one record are kept apart', () => {
  const here = makeStorage({ amari_letter_trace_progress_v1: j({ amari: { a: 1, b: 2, c: 3 } }), badges: j({ version: 1, players: { amari: ['x'] } }) });
  restoreSaves(here, { amari_letter_trace_progress_v1: j({ amari: {}, askia: { s: 1, t: 2, u: 3, v: 4 } }), badges: j({ version: 1, players: { askia: ['y'] } }) });
  assert.deepEqual(JSON.parse(here.getItem('amari_letter_trace_progress_v1')), { amari: { a: 1, b: 2, c: 3 }, askia: { s: 1, t: 2, u: 3, v: 4 } });
  assert.deepEqual(JSON.parse(here.getItem('badges')), { version: 1, players: { amari: ['x'], askia: ['y'] } });
  const save = j({ version: 2, players: { askia: { q: [1] } }, x: 1 });
  assert.deepEqual(JSON.parse(joinSaves(splitSave('k', save)).k), JSON.parse(save));
});

test('putting it back can be undone', () => {
  const before = { amari_band_v1: j({ a: 1 }), askia_shop_v1: j({ level: 2 }) }, here = makeStorage(before);
  const { undo, changed } = restoreSaves(here, { amari_band_v1: j({ a: 1, b: [1, 2] }), askia_marble_v1: j({ n: 1 }) });
  assert.equal(changed, 2);
  undoRestore(here, undo);
  assert.deepEqual(here.all(), before);
});

test('a full tablet is left as it was', () => {
  const here = makeStorage({ amari_a: '1', amari_b: '2' }, 10);
  const result = restoreSaves(here, { amari_a: '33', amari_c: '4'.repeat(50) });
  assert.equal(result.ok, false);
  assert.deepEqual(here.all(), { amari_a: '1', amari_b: '2' });
});

test('other files are turned away with a plain reason', () => {
  for (const text of ['', 'hello', '[]', j({ format: 'amari-storybooks', saves: {} }), j({ format: 'dinospace-family', version: 1, saves: { amari_voice_mode: '1' } })]) assert.throws(() => readFamilyFile(text), /save file|nothing saved/);
  assert.throws(() => readFamilyFile(j({ format: 'dinospace-family', version: 2, saves: { a: '1' } })), /newer/);
  assert.deepEqual(readParts(makeStorage({ dinospace_family_undo_v1: '{}' })), {});
});

test('the diary adds up days, games and tablets, and forgets old days', () => {
  const storage = makeStorage(), now = new Date(2026, 11, 24, 19), key = playLogKey('askia');
  addToPlayLog('askia', 'shop', { s: 100, n: 1 }, storage, now);
  addToPlayLog('askia', 'shop', { s: 80, y: 9, x: 1 }, storage, now);
  addToPlayLog('askia', '../bad', { s: 5 }, storage, now);
  const log = cleanPlayLog(JSON.parse(storage.getItem(key)), dayOf(now)), week = sumPlay(log, lastDays(7, now));
  assert.equal(week.minutes, 3);
  assert.equal(week.perDay.at(-1).minutes, 3);
  assert.equal(week.games[0].n, 1);
  assert.deepEqual(howItGoes(week.games).easy.map(({ id }) => id), ['shop']);
  const other = { version: 1, days: { [dayOf(now)]: { shop: { zz: { s: 60 } } }, '2020-01-01': { shop: { zz: { s: 60 } } } } };
  const both = mergePlayLogs(log, other, dayOf(now));
  assert.equal(sumPlay(both, lastDays(7, now)).minutes, 4);
  assert.deepEqual(mergePlayLogs(both, other, dayOf(now)), both);
  assert.equal(Object.keys(both.days).length, 1);
  assert.deepEqual(readPlayLog('amari', storage).days, {});
});
