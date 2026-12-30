// How wide a card may be for its height. The painted pictures are about square, with a name underneath.
const NARROW = 0.82;
const WIDE = 1.3;
const SMALLEST = 100;

// The number of columns that gives the biggest pictures in this much room.
export function bestFit({ count, width, height, gap }) {
  let best = null;
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const roomW = (width - gap * (columns - 1)) / columns;
    const roomH = Math.max(SMALLEST, (height - gap * (rows - 1)) / rows);
    const w = Math.min(roomW, roomH * WIDE);
    const h = Math.min(roomH, w / NARROW);
    // A last row with one lonely card is only worth it when the pictures get much bigger.
    const lonely = count > 1 && columns > 1 && count % columns === 1 ? 0.88 : 1;
    // Too many rows for the screen means scrolling: only when there is no better way.
    const spill = Math.min(1, height / (rows * h + gap * (rows - 1)));
    const score = Math.min(w, h * 0.86) * lonely * spill;
    if (!best || score > best.score + 0.5) best = { score, columns, rows, width: Math.floor(w), height: Math.floor(h) };
  }
  return best;
}
