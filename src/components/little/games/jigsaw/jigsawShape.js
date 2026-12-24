// Pure jigsaw geometry: piece shapes, tray order, snapping and screen layout.
// The shapes depend only on the picture and the number of pieces, so a saved
// puzzle always comes back with the same pieces.
export const SIZES = Object.freeze([4, 9, 16, 25, 49, 100]);
export const STARS = Object.freeze({ 4: 1, 9: 2, 16: 2, 25: 3, 49: 4, 100: 6 });
export const sideOf = (count) => Math.round(Math.sqrt(count));

export const hashText = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
export const randomFrom = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// across[r][c] is the join under row r; down[r][c] is the join right of column c.
export const edgeSigns = (pictureId, count) => {
  const n = sideOf(count), random = randomFrom(hashText(`${pictureId}:${count}`));
  const sign = () => (random() < 0.5 ? -1 : 1);
  return {
    across: Array.from({ length: n - 1 }, () => Array.from({ length: n }, sign)),
    down: Array.from({ length: n }, () => Array.from({ length: n - 1 }, sign)),
  };
};

export const tabDepth = (w, h) => Math.min(w, h) * 0.22;

// One side from a to b. A tab is pushed along (ox, oy); the curve is the same
// read from either end, so neighbours fit exactly.
const side = ([ax, ay], [bx, by], ox, oy) => {
  const p = (u, v) => `${+(ax + (bx - ax) * u + ox * v).toFixed(2)} ${+(ay + (by - ay) * u + oy * v).toFixed(2)}`;
  if (!ox && !oy) return `L${p(1, 0)}`;
  return `L${p(0.37, 0)}C${p(0.45, 0.05)} ${p(0.36, 0.45)} ${p(0.36, 0.62)}`
    + `C${p(0.36, 1.12)} ${p(0.64, 1.12)} ${p(0.64, 0.62)}`
    + `C${p(0.64, 0.45)} ${p(0.55, 0.05)} ${p(0.63, 0)}L${p(1, 0)}`;
};

// An SVG path for piece `index`, with 0,0 at the top left of its cell.
export const piecePath = (index, count, w, h, signs) => {
  const n = sideOf(count), r = Math.floor(index / n), c = index % n, d = tabDepth(w, h);
  const top = r > 0 ? signs.across[r - 1][c] * d : 0;
  const bottom = r < n - 1 ? signs.across[r][c] * d : 0;
  const left = c > 0 ? signs.down[r][c - 1] * d : 0;
  const right = c < n - 1 ? signs.down[r][c] * d : 0;
  return `M0 0${side([0, 0], [w, 0], 0, top)}${side([w, 0], [w, h], right, 0)}`
    + `${side([w, h], [0, h], 0, bottom)}${side([0, h], [0, 0], left, 0)}Z`;
};

export const isEdge = (index, count) => {
  const n = sideOf(count), r = Math.floor(index / n), c = index % n;
  return r === 0 || c === 0 || r === n - 1 || c === n - 1;
};

export const homeOf = (index, count, w, h) => {
  const n = sideOf(count);
  return { x: ((index % n) + 0.5) * w, y: (Math.floor(index / n) + 0.5) * h };
};
// Fewer pieces, stronger magnet. Never so small that a finger cannot manage.
export const snapRadius = (count, w, h) => Math.max(26, Math.min(w, h) * (count <= 4 ? 0.7 : count <= 9 ? 0.62 : count <= 16 ? 0.55 : 0.5));
export const snaps = (index, point, count, w, h) => {
  const home = homeOf(index, count, w, h);
  return Math.hypot(point.x - home.x, point.y - home.y) <= snapRadius(count, w, h);
};

export const trayOrder = (seed, count) => {
  const random = randomFrom(seed), list = Array.from({ length: count }, (_, i) => i);
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  if (list.every((v, i) => v === i)) list.push(list.shift());
  return list;
};
// What is waiting in the tray. "Edges first" shows only the border pieces
// until there are none left.
export const trayPieces = (seed, count, placed, edgesFirst) => {
  const done = new Set(placed);
  const loose = trayOrder(seed, count).filter((i) => !done.has(i));
  const border = edgesFirst ? loose.filter((i) => isEdge(i, count)) : [];
  return border.length ? border : loose;
};

const fit = (w, h) => (w / h > 4 / 3 ? { w: Math.floor(h * 4 / 3), h: Math.floor(h) } : { w: Math.floor(w), h: Math.floor(w * 3 / 4) });

// Where the tools, the board and the tray go. Nothing ever scrolls.
export const layoutFor = (width, height, count) => {
  const landscape = width > height, pad = 8, pager = 70;
  const share = count <= 9 ? 0.62 : 0.72;
  let bar, board, tray;
  if (landscape) {
    bar = { x: 0, y: 0, w: 84, h: height };
    const room = width - bar.w - pad * 3;
    const size = fit(Math.min(room * share, room - 180), height - pad * 2);
    board = { x: bar.w + pad, y: Math.floor((height - size.h) / 2), ...size };
    const x = board.x + board.w + pad;
    tray = { x, y: pad, w: width - x - pad, h: height - pad * 2 };
  } else {
    bar = { x: 0, y: 0, w: width, h: 84 };
    const size = fit(width - pad * 2, (height - bar.h - pad * 2) * 0.62);
    board = { x: Math.floor((width - size.w) / 2), y: bar.h, ...size };
    const y = board.y + board.h + pad;
    tray = { x: pad, y, w: width - pad * 2, h: height - y - pad };
  }
  const n = sideOf(count);
  const piece = { w: board.w / n, h: board.h / n };
  const inner = { w: tray.w - 8, h: tray.h - 8 };
  const cell = count <= 9 ? allOnShow(inner, count) : paged({ w: inner.w, h: inner.h - pager }, piece, count);
  return { landscape, bar, board, tray, cell, piece, perPage: cell.cols * cell.rows };
};

// A few pieces are all on show, as big as they will go.
const allOnShow = (inner, count) => {
  let best = null;
  for (let cols = 1; cols <= 3; cols += 1) {
    const rows = Math.ceil(count / cols), w = Math.floor(inner.w / cols), h = Math.floor(inner.h / rows);
    const size = Math.min(w, h * 1.25);
    if (!best || size > best.size) best = { size, w, h: Math.min(h, w), cols, rows };
  }
  return { w: best.w, h: best.h, cols: best.cols, rows: best.rows };
};
// Many pieces come in pages, as large as still shows a useful handful.
const paged = (inner, piece, count) => {
  const least = count <= 16 ? 6 : 9;
  let cell = { w: inner.w, h: inner.h, cols: 1, rows: 1 };
  for (let cw = Math.floor(Math.min(piece.w * 1.5, 190, inner.w)); cw >= 56; cw -= 2) {
    const cols = Math.min(8, Math.floor(inner.w / cw)), rows = Math.floor(inner.h / Math.floor(cw * 0.8));
    if (cols < 1 || rows < 1) continue;
    const w = Math.floor(inner.w / cols);
    cell = { w, h: Math.min(Math.floor(inner.h / rows), w), cols, rows };
    if (cols * rows >= least && (cw <= 92 || count <= 25)) break;
  }
  return cell;
};
