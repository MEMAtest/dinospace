// The small pictures, made from the game's own models by scripts/face-pictures/take.mjs.
const files = import.meta.glob('../../../assets/faces/*.webp', { eager: true, import: 'default', query: '?url' });
const PICTURES = Object.fromEntries(Object.entries(files).map(([path, link]) => [path.split('/').pop().slice(0, -5), link]));
export const picture = (name) => PICTURES[name];
