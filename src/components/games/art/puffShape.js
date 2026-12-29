// Blows a flat picture up like a balloon. Pure sums on a grid, no three.js, so it can be tested.
// `inside` says for every corner of the grid whether it belongs to the picture.

// How far every corner is from the nearest one outside, in steps of the grid.
export function edgeDistance(inside, w, h) {
  const far = new Float32Array(w * h),
    D = Math.SQRT2;
  for (let i = 0; i < far.length; i += 1) far[i] = inside[i] ? 1e6 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : far[y * w + x]);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (far[i]) far[i] = Math.min(far[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + D, at(x + 1, y - 1) + D);
    }
  for (let y = h - 1; y >= 0; y -= 1)
    for (let x = w - 1; x >= 0; x -= 1) {
      const i = y * w + x;
      if (far[i]) far[i] = Math.min(far[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + D, at(x - 1, y + 1) + D);
    }
  return far;
}
// Round at the edge and flat on top: like a cushion.
export const cushion = (far, wide) => {
  const t = Math.min(1, far / wide);
  return Math.sqrt(Math.max(0, 1 - (1 - t) ** 2));
};
export function soften(high, inside, w, h, times = 2) {
  let from = high;
  for (let n = 0; n < times; n += 1) {
    const to = new Float32Array(from.length);
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        if (!inside[i]) continue;
        let sum = 0,
          many = 0;
        for (let dy = -1; dy <= 1; dy += 1)
          for (let dx = -1; dx <= 1; dx += 1) {
            const X = x + dx,
              Y = y + dy;
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            sum += from[Y * w + X];
            many += 1;
          }
        to[i] = sum / many;
      }
    from = to;
  }
  return from;
}
// The height of the whole picture, and of each part that lies on top of it.
export function puffHeights(inside, parts, w, h, { deep = 1, wide = 11, rise = 0.32, partWide = 5 } = {}) {
  const all = edgeDistance(inside, w, h),
    back = new Float32Array(w * h),
    front = new Float32Array(w * h);
  for (let i = 0; i < back.length; i += 1) back[i] = front[i] = cushion(all[i], wide) * deep;
  for (const part of parts) {
    const own = edgeDistance(part, w, h);
    for (let i = 0; i < own.length; i += 1)
      if (own[i]) front[i] += cushion(own[i], partWide) * rise * deep * Math.min(1, all[i] / 3);
  }
  return { front: soften(front, inside, w, h), back: soften(back, inside, w, h) };
}
// The box round everything that is inside, as corners of the grid; null for an empty paper.
export function boxOf(inside, w, h) {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1)
      if (inside[y * w + x]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}
