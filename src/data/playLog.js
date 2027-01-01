// A small diary for grown-ups: which games each boy played on which day, for
// how long, and how many answers were right first time. No names, no words he
// typed. Kept per tablet inside each day, so two tablets add up correctly.
import { playerStorageKey } from './players.js';

export const KEEP_DAYS = 35;
const DEVICE_KEY = 'dinospace_device_id';
const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const browserStorage = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const playLogKey = (playerId) => playerStorageKey(playerId, 'play_log_v1');
// Local calendar day, so an evening in summer still counts as that day.
export const dayOf = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const lastDays = (count, now = new Date()) => Array.from({ length: count }, (_, index) => dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (count - 1 - index))));

export function deviceId(storage = browserStorage()) {
  try {
    let id = storage.getItem(DEVICE_KEY);
    if (!/^[a-z0-9]{6}$/.test(id || '')) { id = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); storage.setItem(DEVICE_KEY, id); }
    return id;
  } catch { return 'tablet'; }
}

const FIELDS = ['s', 'n', 'y', 'x']; // seconds, times opened, right first time, needed another go
const count = (value) => (Number.isFinite(value) && value > 0 ? Math.min(Math.round(value), 86400) : 0);
export function cleanPlayLog(value, today = dayOf()) {
  const days = {};
  const oldest = dayOf(new Date(new Date(`${today}T12:00:00`).getTime() - (KEEP_DAYS - 1) * 86400000));
  for (const [day, games] of Object.entries(isRecord(value?.days) ? value.days : {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < oldest || !isRecord(games)) continue;
    for (const [game, tablets] of Object.entries(games)) {
      if (!/^[a-z0-9_-]{1,40}$/i.test(game) || !isRecord(tablets)) continue;
      for (const [tablet, entry] of Object.entries(tablets)) {
        if (!/^[a-z0-9]{1,8}$/.test(tablet) || !isRecord(entry)) continue;
        ((days[day] ??= {})[game] ??= {})[tablet] = Object.fromEntries(FIELDS.filter((name) => count(entry[name])).map((name) => [name, count(entry[name])]));
      }
    }
  }
  return { version: 1, days };
}
export function mergePlayLogs(a, b, today = dayOf()) {
  const merged = cleanPlayLog(a, today), other = cleanPlayLog(b, today);
  for (const [day, games] of Object.entries(other.days)) for (const [game, tablets] of Object.entries(games)) for (const [tablet, entry] of Object.entries(tablets)) {
    const target = ((merged.days[day] ??= {})[game] ??= {})[tablet] ??= {};
    for (const name of FIELDS) if ((entry[name] || 0) > (target[name] || 0)) target[name] = entry[name];
  }
  return merged;
}
export const readPlayLog = (playerId, storage = browserStorage()) => {
  try { return cleanPlayLog(JSON.parse(storage?.getItem(playLogKey(playerId)) ?? 'null')); } catch { return cleanPlayLog(null); }
};
export function addToPlayLog(playerId, game, change, storage = browserStorage(), now = new Date()) {
  if (!storage || typeof game !== 'string' || !/^[a-z0-9_-]{1,40}$/i.test(game)) return false;
  try {
    const log = readPlayLog(playerId, storage), entry = ((log.days[dayOf(now)] ??= {})[game] ??= {})[deviceId(storage)] ??= {};
    for (const name of FIELDS) if (count(change[name])) entry[name] = count((entry[name] || 0) + change[name]);
    storage.setItem(playLogKey(playerId), JSON.stringify(log));
    return true;
  } catch { return false; }
}

// Adds a set of days up: { minutes per day, games: [{ id, s, n, y, x }] }.
export function sumPlay(log, days) {
  const games = {}, perDay = [];
  for (const day of days) {
    let seconds = 0;
    for (const [game, tablets] of Object.entries(log.days[day] || {})) {
      const total = games[game] ??= { id: game, s: 0, n: 0, y: 0, x: 0, days: 0 };
      total.days += 1;
      for (const entry of Object.values(tablets)) for (const name of FIELDS) { total[name] += entry[name] || 0; if (name === 's') seconds += entry.s || 0; }
    }
    perDay.push({ day, minutes: Math.round(seconds / 60) });
  }
  return { perDay, minutes: Math.round(Object.values(games).reduce((sum, game) => sum + game.s, 0) / 60), games: Object.values(games).sort((a, b) => b.s - a.s) };
}
// What he keeps going back to, and what he opens but soon leaves again: the ones to change.
const SOON = 60; // seconds each time he opened it
export const lovedAndLeft = (games) => {
  const left = games.filter(({ s, n }) => n >= 2 && s / n < SOON).sort((a, b) => b.n - a.n || a.s - b.s);
  return { loved: games.filter((game) => game.s >= SOON && !left.includes(game)).slice(0, 6), left: left.slice(0, 4) };
};
// The same as plain words, to send to somebody. `titleOf` gives a game its name.
export function playInWords(children, days, titleOf, storage) {
  const minutes = ({ s }) => `${Math.max(1, Math.round(s / 60))} min`;
  const lines = [`Dinospace, ${days[0]} to ${days.at(-1)}`];
  for (const { id, name } of children) {
    const sum = sumPlay(readPlayLog(id, storage), days),
      games = sum.games.filter((game) => titleOf(game.id));
    lines.push('', `${name}: ${sum.minutes} min on ${sum.perDay.filter((day) => day.minutes).length} days`);
    for (const game of games) lines.push(`- ${titleOf(game.id)}: ${minutes(game)}, opened ${game.n}x, ${game.days} ${game.days === 1 ? 'day' : 'days'}`);
    if (!games.length) lines.push('- nothing yet');
  }
  return lines.join('\n');
}
// Only games that report answers can say this; at least eight answers first.
const ENOUGH = 8;
export const howItGoes = (games) => {
  const asked = games.filter(({ y, x }) => y + x >= ENOUGH).map((game) => ({ ...game, share: game.y / (game.y + game.x) }));
  return {
    answered: asked.length > 0,
    easy: asked.filter(({ share }) => share >= 0.85).sort((a, b) => b.share - a.share).slice(0, 3),
    tricky: asked.filter(({ share }) => share < 0.6).sort((a, b) => a.share - b.share).slice(0, 3),
  };
};
