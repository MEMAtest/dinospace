// One direction per gesture so crossing an already moved toy cannot undo it.
export function sweepToys(previous, indices, returning, limit, paired = 0) {
  const next = new Set(previous);
  for (const i of indices) {
    if (i < paired) continue;
    if (returning) next.delete(i);
    else if (next.size < limit) next.add(i);
  }
  return next.size === previous.length ? previous : [...next];
}

// Interpolate dropped pointer samples during fast drags on slower devices.
export function crossedToys(from, to, bounds, cols, rows, total) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  const steps = Math.max(
    1,
    Math.ceil(3 * Math.max((Math.abs(dx) * cols) / bounds.width, (Math.abs(dy) * rows) / bounds.height)),
  );
  const hits = new Set();
  for (let i = 1; i <= steps; i++) {
    const col = Math.floor(((from.x + (dx * i) / steps - bounds.left) * cols) / bounds.width);
    const row = Math.floor(((from.y + (dy * i) / steps - bounds.top) * rows) / bounds.height);
    const index = row * cols + col;
    if (row >= 0 && col >= 0 && col < cols && index < total) hits.add(index);
  }
  return [...hits];
}
