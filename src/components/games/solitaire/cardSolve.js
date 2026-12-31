// Finds a way to win, for the hints and for the store of deals. No pictures here.
import { KINDS, goesHome, goesOn, isRed, rankOf, suitOf } from './cardRules.js';

// The cards that can come to the top of the waste, one turn after another, without playing any of them.
function reach(draw, stock, waste) {
  const line = [...waste, ...[...stock].reverse()],
    at = waste.length;
  if (draw === 1) return line.map((_, i) => i);
  const spots = new Set();
  if (at) spots.add(at - 1);
  for (let i = at + draw; i < line.length + draw; i += draw) spots.add(Math.min(i, line.length) - 1);
  for (let i = draw; i < line.length + draw; i += draw) spots.add(Math.min(i, line.length) - 1);
  return [...spots].filter((i) => i >= 0 && i < line.length);
}
const keyOf = (t) =>
  `${t.homes.join('.')}|${t.up
    .map((pile, c) => `${t.down[c].length}:${pile.length ? `${pile[0]}-${pile.length}-${pile.at(-1)}` : ''}`)
    .sort()
    .join('/')}|${t.line.length}.${t.at}`;
// All that is worth trying, the best first. The stock and the waste are one line of cards, `at` is how many are turned.
function tries(kind, t) {
  const { draw } = KINDS[kind],
    out = [],
    low = Math.min(...t.homes),
    cols = t.up.length;
  const safe = (card) => {
    const r = rankOf(card),
      others = [0, 1, 2, 3].filter((s) => (s % 2 === 1) !== isRed(card)).map((s) => t.homes[s]);
    return r <= Math.min(...others) + 1 || r <= low + 1;
  };
  for (let c = 0; c < cols; c += 1) {
    const card = t.up[c].at(-1);
    if (card !== undefined && goesHome(t, card)) {
      if (safe(card)) return [{ card, to: 'home', c }];
      out.push([t.up[c].length === 1 && t.down[c].length ? 90 : 40, { card, to: 'home', c }]);
    }
  }
  const spare = t.up.filter((pile, c) => !pile.length && !t.down[c].length).length;
  let emptied = false;
  for (let c = 0; c < cols; c += 1)
    for (let i = 0; i < t.up[c].length; i += 1) {
      const card = t.up[c][i];
      emptied = false;
      for (let to = 0; to < cols; to += 1) {
        if (to === c || !goesOn(kind, t, card, to)) continue;
        const empty = !t.up[to].length;
        if (empty && (emptied || (i === 0 && !t.down[c].length))) continue;
        if (empty) emptied = true;
        if (i === 0) out.push([t.down[c].length ? 70 + t.down[c].length : spare ? 12 : 30, { card, to, c, i }]);
        // Half a column only moves when the card under it can then go home.
        else if (goesHome(t, t.up[c][i - 1])) out.push([35, { card, to, c, i }]);
        else if (KINDS[kind].any && empty) out.push([5, { card, to, c, i }]);
      }
    }
  const w = { waste: t.line.slice(0, t.at), stock: t.line.slice(t.at).reverse() };
  for (const i of reach(draw, w.stock, w.waste)) {
    const card = t.line[i];
    if (goesHome(t, card)) out.push([safe(card) ? 80 : 38, { card, to: 'home', w: i }]);
    let one = false;
    for (let to = 0; to < cols; to += 1) {
      if (!goesOn(kind, t, card, to) || (one && !t.up[to].length)) continue;
      if (!t.up[to].length) one = true;
      out.push([draw === 3 && i !== t.at - 1 ? 22 : 26, { card, to, w: i }]);
    }
  }
  return out.sort((a, b) => b[0] - a[0]).map(([, one]) => one);
}
function after(t, { card, to, c, i, w }) {
  const next = { down: [...t.down], up: [...t.up], homes: [...t.homes], line: t.line, at: t.at };
  let group = [card];
  if (w !== undefined) {
    next.line = [...t.line.slice(0, w), ...t.line.slice(w + 1)];
    next.at = w;
  } else {
    const cut = i ?? t.up[c].length - 1;
    group = t.up[c].slice(cut);
    next.up[c] = t.up[c].slice(0, cut);
    if (!next.up[c].length && t.down[c].length) {
      next.up[c] = [t.down[c].at(-1)];
      next.down[c] = t.down[c].slice(0, -1);
    }
  }
  if (to === 'home') next.homes[suitOf(card)] += 1;
  else next.up[to] = [...next.up[to], ...group];
  return next;
}
// Gives { won, steps: [{ card, to }], looked }. `most` is how many tables it may look at.
export function solveCards(kind, table, most = 20000) {
  const { ranks } = KINDS[kind],
    all = ranks * 4,
    begin = { ...table, line: [...table.waste, ...[...table.stock].reverse()], at: table.waste.length },
    seen = new Set([keyOf(begin)]),
    path = [{ t: begin, list: tries(kind, begin), n: 0, step: null }];
  let looked = 0;
  while (path.length) {
    const now = path.at(-1);
    if (now.t.homes.reduce((a, b) => a + b) === all)
      return { won: true, steps: path.slice(1).map(({ step }) => ({ card: step.card, to: step.to })), looked };
    if (looked >= most) return { won: false, steps: [], looked };
    if (now.n >= now.list.length) {
      path.pop();
      continue;
    }
    const step = now.list[now.n];
    now.n += 1;
    const t = after(now.t, step),
      key = keyOf(t);
    if (seen.has(key)) continue;
    seen.add(key);
    looked += 1;
    path.push({ t, list: tries(kind, t), n: 0, step });
  }
  // It has tried everything that it knows.
  return { won: false, steps: [], looked, over: true };
}
