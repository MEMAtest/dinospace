import { playerStorageKey } from './players.js';
// Luck: why two boys, or two tablets, never play the same rounds in the same order.
//
// Most games walk along an endless line of rounds, made from dice with the number of the round. That is good, because
// a round he left is still the same one when he comes back, and nothing comes twice running. But everybody stood at the
// beginning of the line. `luckOf` gives each player his own place in it, for each game. It is drawn once and kept.
export const FAR = 900;
const keyOf = (player) => playerStorageKey(player, 'luck_v1');
const box = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
const good = (n) => Number.isInteger(n) && n > 0 && n <= FAR;
function read(player, storage) {
  try {
    const all = JSON.parse(storage.getItem(keyOf(player)));
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  } catch {
    return {};
  }
}
// When nothing can be kept, his place must at least stay the same until the app is closed.
const held = new Map();
// `begun`: he is in the middle of a round from before there was luck. It stays as it is, and the next one is new.
export function luckOf(player, game, begun = false, storage = box(), random = Math.random) {
  const all = read(player, storage),
    id = `${player}:${game}`;
  if (good(all[game])) return all[game];
  if (held.has(id) && !storage) return held.get(id);
  if (begun) return 0;
  const luck = 1 + Math.floor(random() * FAR);
  try {
    storage.setItem(keyOf(player), JSON.stringify({ ...all, [game]: luck }));
  } catch {
    if (held.has(id)) return held.get(id);
    held.set(id, luck);
  }
  return luck;
}
// For something short that is not kept half done: new dice every time.
export const newSeed = (random = Math.random) => 1 + Math.floor(random() * 1e6);
