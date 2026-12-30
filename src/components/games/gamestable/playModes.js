// How each boy likes to play the board games: against whom, how hard, with the owl or without. No pictures here.
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
export const MODES = Object.freeze({
  chess: { who: ['learn', 'dino', 'friend'], levels: 5, looks: ['classic', 'toy'] },
  row: { who: ['dino', 'friend'], levels: 3, looks: ['classic', 'toy'] },
  grid: { who: ['junior', 'big'], levels: 4 },
});
export const freshModes = (little) => ({
  v: 1,
  chess: { who: little ? 'learn' : 'dino', level: 0, help: true, look: 'classic' },
  row: { who: 'dino', level: 0, help: true, look: little ? 'toy' : 'classic' },
  grid: { who: 'junior', level: 0, help: true },
});
export function mendModes(v, little) {
  const clean = freshModes(little);
  if (v?.v !== 1) return clean;
  for (const [game, { who, levels, looks }] of Object.entries(MODES)) {
    const was = v[game],
      now = clean[game];
    if (who.includes(was?.who)) now.who = was.who;
    if (whole(was?.level, 0, levels - 1)) now.level = was.level;
    if (typeof was?.help === 'boolean') now.help = was.help;
    if (looks?.includes(was?.look)) now.look = was.look;
  }
  return clean;
}
const keyOf = (id) => `${id || 'amari'}_board_modes_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
export function readModes(id, little, storage = store()) {
  try {
    return mendModes(JSON.parse(storage?.getItem(keyOf(id)) ?? 'null'), little);
  } catch {
    return freshModes(little);
  }
}
export function writeMode(id, little, game, change, storage = store()) {
  const all = readModes(id, little, storage),
    next = { ...all, [game]: { ...all[game], ...change } };
  try {
    storage.setItem(keyOf(id), JSON.stringify(next));
  } catch {
    // He chooses again next time.
  }
  return next[game];
}
