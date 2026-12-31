// Where every card lies on a table of `W` by `H`. No pictures here.
import { KINDS, suitOf } from './cardRules.js';

const TALL = 1.42; // a card is so many times as high as it is wide
// How much of a covered card is seen at the least, as a part of its height: the back a little, the number always whole.
const LEAST = { down: 0.055, up: 0.22 };
export function layCards(kind, t, W, H) {
  const { cols, draw } = KINDS[kind],
    n = Math.max(cols, 6),
    small = W < 520,
    pad = small ? 7 : Math.max(12, W * 0.018),
    byWide = (W - pad * 2) / (n + (n - 1) * (small ? 0.07 : 0.13)),
    byHigh = (H - pad * 2) / ((W > H ? 3.35 : 4.6) * TALL),
    // When a column gets very long, all the cards become a little smaller, so that every number can be read.
    longest = Math.max(...t.up.map((up, c) => t.down[c].length * LEAST.down + Math.max(0, up.length - 1) * LEAST.up)),
    byLong = (H - pad * 2 - 6) / ((2.15 + longest) * TALL),
    w = Math.floor(Math.min(byWide, byHigh, byLong, 168)),
    h = Math.round(w * TALL),
    gap = Math.min((W - pad * 2 - n * w) / (n - 1), w * 0.42),
    left = (W - n * w - (n - 1) * gap) / 2,
    xOf = (i) => Math.round(left + i * (w + gap)),
    first = (n - cols) / 2,
    row = Math.round(pad + h + Math.max(12, h * 0.13)),
    room = H - pad - row,
    at = new Map(),
    set = (card, x, y, z, up) => at.set(card, { x, y, z, up });
  t.stock.forEach((card, i) => {
    // The pile has a little height.
    const lift = Math.min(6, Math.floor(i / 4));
    set(card, xOf(0) - lift * 0.5, pad - lift * 0.8, i, false);
  });
  const fan = draw === 3 ? Math.min(w * 0.43, (xOf(n - 4) - xOf(1) - w - 4) / 2) : 0,
    shown = Math.min(draw, t.waste.length);
  t.waste.forEach((card, i) => {
    const place = Math.max(0, i - (t.waste.length - shown));
    set(card, xOf(1) + place * fan, pad, i, true);
  });
  t.homes.forEach((many, s) => {
    for (let r = 0; r < many; r += 1) set(s * 13 + r, xOf(n - 4 + s), pad, r, true);
  });
  const piles = t.up.map((up, c) => {
    const down = t.down[c],
      sum = (one) => down.length * one.down + Math.max(0, up.length - 1) * one.up,
      wide = W > H ? { down: 0.13, up: 0.285 } : { down: 0.17, up: 0.36 },
      // A long column draws together.
      much = Math.min(1, Math.max(0, ((room - h) / h - sum(LEAST)) / Math.max(0.01, sum(wide) - sum(LEAST)))),
      part = (one) => h * (LEAST[one] + (wide[one] - LEAST[one]) * much),
      full = { down: part('down'), up: part('up') },
      x = xOf(first + c);
    let y = row,
      z = 0;
    down.forEach((card) => {
      set(card, x, Math.round(y), (z += 1), false);
      y += full.down;
    });
    up.forEach((card) => {
      set(card, x, Math.round(y), (z += 1), true);
      y += full.up;
    });
    return { x, y: row, bottom: Math.round((up.length ? y - full.up : row) + h) };
  });
  return {
    w,
    h,
    at,
    piles,
    stock: { x: xOf(0), y: pad },
    waste: { x: xOf(1), y: pad },
    homes: [0, 1, 2, 3].map((s) => ({ x: xOf(n - 4 + s), y: pad })),
  };
}
// The place under a card that he lets go at x, y (its upper left corner): the one that it covers most.
export function placeUnder(plan, card, x, y) {
  const { w, h, piles, homes } = plan,
    over = (left, top, bottom) =>
      Math.max(0, Math.min(x, left) + w - Math.max(x, left)) * Math.max(0, Math.min(y + h, bottom) - Math.max(y, top));
  const home = homes[suitOf(card)],
    all = [
      ...piles.map((p, c) => [over(p.x, p.y, Math.max(p.bottom, p.y + h)), c]),
      // Any of the four will do; it finds its own.
      ...homes.map((p) => [over(p.x, p.y, p.y + h) * (p === home ? 1.1 : 1), 'home']),
    ].sort((a, b) => b[0] - a[0]);
  return all.filter(([much]) => much > w * h * 0.08).map(([, to]) => to);
}
