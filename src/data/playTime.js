// How long the boys play before a gentle "time for a rest". A sitting ends
// after twenty minutes away, or when they have had their rest.
export const PLAY_LENGTHS = Object.freeze([0, 15, 30, 45, 60]);
export const DEFAULT_LENGTH = 30;
const LENGTH_KEY = 'dinospace_device_play_length', SITTING_KEY = 'dinospace_device_sitting';
const AWAY = 20 * 60 * 1000;
export const LAST_GO_FOR = 180; // seconds to finish the round once time is up
const browserStorage = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const read = (storage, key) => { try { return JSON.parse(storage?.getItem(key) ?? 'null'); } catch { return null; } };
const write = (storage, key, value) => { try { storage?.setItem(key, JSON.stringify(value)); } catch { /* a timer is not worth an error */ } };

export const readPlayLength = (storage = browserStorage()) => {
  const value = read(storage, LENGTH_KEY);
  return PLAY_LENGTHS.includes(value) ? value : DEFAULT_LENGTH;
};
export const savePlayLength = (value, storage = browserStorage()) => write(storage, LENGTH_KEY, value);

export function readSitting(now = Date.now(), storage = browserStorage()) {
  const value = read(storage, SITTING_KEY);
  if (!value || !Number.isFinite(value.s) || !Number.isFinite(value.at) || value.s < 0 || value.at > now || now - value.at > AWAY) return { s: 0, more: 0 };
  return { s: value.s, more: Number.isFinite(value.more) && value.more > 0 ? value.more : 0 };
}
export const saveSitting = ({ s, more }, now = Date.now(), storage = browserStorage()) => write(storage, SITTING_KEY, { s, more, at: now });

// 'play', then 'last' (finish this go), then 'rest'. `between` is true when no
// round is under way, so a rest never lands in the middle of something.
export function restState({ seconds, more = 0, minutes, between }) {
  if (!minutes) return 'play';
  const over = seconds - (minutes * 60 + more);
  if (over < 0) return 'play';
  return between || over >= LAST_GO_FOR ? 'rest' : 'last';
}
