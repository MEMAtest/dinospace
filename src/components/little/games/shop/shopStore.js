import { DECOR, GOODS, PAINTS, SHELF, SHOPS, firstStock, learn, levelsFor, perDay } from './shopPlan.js';

const key = (id) => `${id || 'askia'}_shop_v1`;

export const newShop = (big) => ({
  version: 1, shop: SHOPS[0], open: [SHOPS[0]], stock: { [SHOPS[0]]: firstStock(big) }, decor: { [SHOPS[0]]: [] }, paint: { [SHOPS[0]]: 0 },
  level: 0, streak: 0, atLevel: 0, served: 0, day: 1, today: 0, taken: 0, till: 0,
});

const whole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
const set = (list, from) => Array.isArray(list) && list.every((item) => from.includes(item)) && new Set(list).size === list.length;
const exact = (record, keys) => Boolean(record) && typeof record === 'object' && !Array.isArray(record) && Object.keys(record).length === keys.length && keys.every((id) => Object.hasOwn(record, id));

// Every part is checked. One wrong part and the shop starts again, whole.
export function validShop(v, big) {
  return exact(v, Object.keys(newShop(big))) && v.version === 1
    && set(v.open, SHOPS) && v.open[0] === SHOPS[0] && v.open.includes(v.shop)
    && exact(v.stock, v.open) && v.open.every((id) => whole(v.stock[id], firstStock(big), GOODS[id].length))
    && exact(v.decor, v.open) && v.open.every((id) => set(v.decor[id], DECOR))
    && exact(v.paint, v.open) && v.open.every((id) => whole(v.paint[id], 0, PAINTS - 1))
    && whole(v.level, 0, levelsFor(big).length - 1) && whole(v.streak, -1, 3) && whole(v.atLevel, 0, 9999999)
    && whole(v.served, 0, 9999999) && whole(v.day, 1, 999999) && whole(v.today, 0, perDay(v.day, big))
    && whole(v.taken, 0, 9999999) && whole(v.till, 0, Number.MAX_SAFE_INTEGER);
}

export function readShop(id, big, storage) {
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    return validShop(v, big) ? v : newShop(big);
  } catch {
    return newShop(big);
  }
}
export function writeShop(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// A happy customer: the money goes in the till and the day moves on.
export const banked = (save, { total, wrong, helped }, big) => ({
  ...save, ...learn(save, { wrong, helped }, big), served: save.served + 1, today: save.today + 1, taken: save.taken + total, till: save.till + total,
});
export const dayDone = (save, big) => save.today >= perDay(save.day, big);

// Spends the day's takings on one treat and opens the shop for a new day.
export function buy(save, { type, id }, big) {
  const { shop } = save, next = { ...save, day: save.day + 1, today: 0, taken: 0 };
  if (type === 'good') return { ...next, stock: { ...save.stock, [shop]: Math.min(SHELF, save.stock[shop] + 1) } };
  if (type === 'decor') return { ...next, decor: { ...save.decor, [shop]: [...new Set([...save.decor[shop], id])] } };
  if (type === 'paint') return { ...next, paint: { ...save.paint, [shop]: id } };
  if (save.open.includes(id)) return next;
  return { ...next, shop: id, open: [...save.open, id], stock: { ...save.stock, [id]: firstStock(big) }, decor: { ...save.decor, [id]: [] }, paint: { ...save.paint, [id]: 0 } };
}
