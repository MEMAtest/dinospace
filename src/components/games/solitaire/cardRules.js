// Solitaire: where a card may go. No pictures here.
// A card is a number: its suit times 13, and its rank from 0 (the ace). Suits: spade, heart, club, diamond; the odd ones are red.
export const KINDS = Object.freeze([
  Object.freeze({ id: 'junior', cols: 4, ranks: 6, draw: 1, any: true }), // the little one: ace to six, and any card on an empty place
  Object.freeze({ id: 'one', cols: 7, ranks: 13, draw: 1, any: false }),
  Object.freeze({ id: 'three', cols: 7, ranks: 13, draw: 3, any: false }),
]);
export const suitOf = (card) => Math.floor(card / 13);
export const rankOf = (card) => card % 13;
export const isRed = (card) => suitOf(card) % 2 === 1;
export const cardsOf = ({ ranks }) => [0, 1, 2, 3].flatMap((s) => Array.from({ length: ranks }, (_, r) => s * 13 + r));

export const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
// The same number always gives the same cards.
export function deal(kind, seed) {
  const { cols } = KINDS[kind],
    pack = cardsOf(KINDS[kind]),
    random = dice(seed);
  for (let i = pack.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pack[i], pack[j]] = [pack[j], pack[i]];
  }
  const down = [],
    up = [];
  for (let c = 0; c < cols; c += 1) {
    down.push(pack.splice(0, c));
    up.push(pack.splice(0, 1));
  }
  // The last card of the stock is the one on top.
  return { down, up, stock: pack, waste: [], homes: [0, 0, 0, 0] };
}

// ---- what may be done. `from`: a column, 'waste', or 'home0' to 'home3'. `to`: a column or 'home'. ------------
export const goesHome = (t, card) => t.homes[suitOf(card)] === rankOf(card);
export function goesOn(kind, t, card, col) {
  const pile = t.up[col],
    { ranks, any } = KINDS[kind];
  if (!pile.length) return !t.down[col].length && (any || rankOf(card) === ranks - 1);
  const top = pile.at(-1);
  return rankOf(top) === rankOf(card) + 1 && isRed(top) !== isRed(card);
}
export function whereIs(t, card) {
  if (t.waste.at(-1) === card) return { from: 'waste', at: 0, many: 1 };
  for (let c = 0; c < t.up.length; c += 1) {
    const at = t.up[c].indexOf(card);
    if (at >= 0) return { from: c, at, many: t.up[c].length - at };
  }
  const s = suitOf(card);
  return t.homes[s] === rankOf(card) + 1 ? { from: `home${s}`, at: 0, many: 1 } : null;
}
// Moves this card, with all that lies on it. Gives the new table, or nothing when it may not go there.
export function move(kind, t, card, to) {
  const was = whereIs(t, card);
  if (!was || was.from === to) return null;
  const { from, at, many } = was;
  if (to === 'home' ? many !== 1 || !goesHome(t, card) || String(from).startsWith('home') : !goesOn(kind, t, card, to))
    return null;
  const down = [...t.down],
    up = [...t.up],
    homes = [...t.homes];
  let { waste } = t,
    group = [card];
  if (from === 'waste') waste = waste.slice(0, -1);
  else if (typeof from === 'number') {
    group = up[from].slice(at);
    up[from] = up[from].slice(0, at);
    // The card under it turns over.
    if (!up[from].length && down[from].length) {
      up[from] = [down[from].at(-1)];
      down[from] = down[from].slice(0, -1);
    }
  } else homes[suitOf(card)] -= 1;
  if (to === 'home') homes[suitOf(card)] += 1;
  else up[to] = [...up[to], ...group];
  return { ...t, down, up, homes, waste };
}
// New cards from the stock; when it is empty, all of them go back.
export function turn(kind, t) {
  const { stock, waste } = t;
  if (!stock.length && !waste.length) return null;
  if (!stock.length) return { ...t, stock: [...waste].reverse(), waste: [] };
  const n = Math.min(KINDS[kind].draw, stock.length);
  return { ...t, stock: stock.slice(0, -n), waste: [...waste, ...stock.slice(-n).reverse()] };
}
export const isWon = (kind, t) => t.homes.every((n) => n === KINDS[kind].ranks);
// Where a card goes when he only taps it: home, then on another card, then to an empty place.
export function bestPlace(kind, t, card) {
  const was = whereIs(t, card);
  if (!was) return null;
  const { from, at, many } = was,
    cols = t.up.map((_, c) => c).filter((c) => c !== from && goesOn(kind, t, card, c));
  if (many === 1 && goesHome(t, card) && !String(from).startsWith('home')) return 'home';
  const on = cols.find((c) => t.up[c].length);
  if (on !== undefined) return on;
  // A whole column on an empty place gives him nothing.
  const whole = typeof from === 'number' && at === 0 && !t.down[from].length;
  return cols.length && !whole ? cols[0] : null;
}
// Nothing is hidden any more, so the rest is only laying down: the button may do it for him.
export const canFinish = (kind, t) =>
  !isWon(kind, t) && t.down.every((pile) => !pile.length) && (KINDS[kind].draw === 1 || t.stock.length + t.waste.length <= 1);
// One step of that.
export function finishStep(kind, t) {
  const tops = [t.waste.at(-1), ...t.up.map((pile) => pile.at(-1))].filter((card) => card !== undefined && goesHome(t, card));
  if (tops.length) return move(kind, t, tops.sort((a, b) => rankOf(a) - rankOf(b))[0], 'home');
  return t.stock.length || t.waste.length ? turn(kind, t) : null;
}
export const isTable = (kind, t) => {
  const { cols } = KINDS[kind],
    piles = (v) => Array.isArray(v) && v.length === cols && v.every(Array.isArray);
  if (!t || !piles(t.down) || !piles(t.up) || !Array.isArray(t.stock) || !Array.isArray(t.waste) || t.homes?.length !== 4)
    return false;
  if (!t.homes.every((n) => Number.isInteger(n) && n >= 0 && n <= KINDS[kind].ranks)) return false;
  if (t.down.some((pile, c) => pile.length && !t.up[c].length)) return false;
  const all = [
    ...t.down.flat(),
    ...t.up.flat(),
    ...t.stock,
    ...t.waste,
    ...t.homes.flatMap((n, s) => Array.from({ length: n }, (_, r) => s * 13 + r)),
  ];
  return [...all].sort((a, b) => a - b).join() === cardsOf(KINDS[kind]).join();
};
