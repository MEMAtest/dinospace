// Where a child is inside a short run of rounds. Only positions are stored:
// the pictures and answers are always rebuilt from the local catalogue.
const key = (player, game) => `${player || 'askia'}_little_${game}_round_v1`;
const whole = (value, max) => Number.isSafeInteger(value) && value >= 0 && value <= max;

export const saveRound = (player, game, value, storage) => {
  try {
    const store = storage ?? globalThis.localStorage;
    // The first round needs no bookmark; the game already opens there.
    if (value?.round > 0) store.setItem(key(player, game), JSON.stringify(value));
    else store.removeItem(key(player, game));
    return true;
  } catch {
    return false;
  }
};

export const readRound = (player, game, level, rounds, storage) => {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(key(player, game)));
    if (!saved || saved.level !== level || !whole(saved.round, rounds - 1) || !saved.round || !whole(saved.mistakes, 9999)) return null;
    return { level, round: saved.round, mistakes: saved.mistakes };
  } catch {
    return null;
  }
};
