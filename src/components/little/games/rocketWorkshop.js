export const steps = ['Body', 'Nose', 'Wings', 'Engine', 'Colours', 'Stickers'];
export const stickers = ['⭐', '❤️', '🪐', '🦖', '⚡'];
export const variants = [
  ['Moon', 'Candy', 'Galaxy', 'Race', 'Ocean'],
  ['Classic', 'Tall', 'Dome', 'Slim', 'Wide'],
  ['Classic', 'Swept', 'Mini', 'Broad', 'Delta'],
  ['Single', 'Twin', 'Triple', 'Turbo', 'Mini'],
  ['Red', 'Purple', 'Green', 'Blue', 'Orange'],
  ['Star', 'Heart', 'Planet', 'Dinosaur', 'Lightning'],
];
const key = (player) => 'rocket_workshop_v1:' + encodeURIComponent(player);
export const validDesign = (values) =>
  Array.isArray(values) &&
  values.length === steps.length &&
  values.every((v, i) => v === null || (Number.isInteger(v) && !!variants[i][v]));
export const nextSlot = (values) => values.indexOf(null);
export function readDesign(player, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(key(player));
    if (raw === null) return Array(steps.length).fill(null);
    const values = JSON.parse(raw);
    return validDesign(values) ? values : null;
  } catch {
    return null;
  }
}
export function saveDesign(player, values, storage) {
  if (!validDesign(values) || !readDesign(player, storage)) return false;
  try {
    (storage ?? globalThis.localStorage).setItem(key(player), JSON.stringify(values));
    return true;
  } catch {
    return false;
  }
}

export const timings = {
  testing: [1500, 'ready'],
  three: [1000, 'two'],
  two: [1000, 'one'],
  one: [1000, 'flight'],
  flight: [2200, 'landing'],
  landing: [1800, 'landed'],
};
