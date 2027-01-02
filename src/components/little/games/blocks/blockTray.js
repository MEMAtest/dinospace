// The few pieces he always has in front of him. Everything else waits in the box.
import { PIECES } from './blockCatalog.js';
import { KITS } from './blockKits.js';

export const TRAY = 6;
const EVERYDAY = ['block', 'beam', 'roof', 'window', 'wheel', 'person'];
const TOWN = ['block', 'beam', 'window', 'road', 'car', 'person'];
// In a special place, half of the tray belongs to that place.
export function trayFor(world) {
  const kit = KITS.find((k) => k.world === world)?.id;
  if (world === 'city') return TOWN;
  if (!kit) return EVERYDAY;
  return ['block', 'beam', 'window', ...PIECES.filter((p) => p.shelf === kit).map((p) => p.id)].slice(0, TRAY);
}
// A piece from the box takes the place of the one he has left alone the longest.
// The others never move, so he can find them without looking.
// `used`: what he has chosen, newest first.
export function withPiece(tray, used, id) {
  if (tray.includes(id)) return tray;
  const rank = (one) => (used.includes(one) ? used.indexOf(one) : used.length + 1);
  const free = tray.filter((one) => one !== 'block');
  const oldest = free.reduce((a, z) => (rank(z) >= rank(a) ? z : a));
  return tray.map((one) => (one === oldest ? id : one));
}
export const usedNext = (used, id) => [id, ...used.filter((one) => one !== id)].slice(0, TRAY * 2);
