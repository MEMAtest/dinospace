// Pure motion for "bring it to life": where each group is, `t` seconds in.
// A pose moves a group about its own middle (cx, cz) on the grid.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (v) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const still = () => ({ dx: 0, dy: 0, dz: 0, turn: 0 });

export function extent(blocks, list) {
  const xs = list.map((i) => blocks[i].x), zs = list.map((i) => blocks[i].z);
  const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, z0 = Math.min(...zs), z1 = Math.max(...zs) + 1;
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, wide: x1 - x0, deep: z1 - z0 };
}

export const roadRadius = (size) => size * 0.5 + 1.6;

// Out from where it was built onto the ring road, then round and round.
export function drive(t, box, size, n = 0) {
  const R = roadRadius(size);
  const from = Math.atan2(box.cz - size / 2 || 1, box.cx - size / 2 || 0.001);
  const out = ease(t / 1.4);
  const a = from + Math.max(0, t - 1.4) * 0.55 + n * 0.5;
  const x = size / 2 + Math.cos(a) * R, z = size / 2 + Math.sin(a) * R;
  // Nose along the longer side; `turn` points it the way it is going.
  const nose = box.deep > box.wide ? Math.PI / 2 : 0;
  let turn = a + Math.PI / 2 - nose;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  return { dx: (x - box.cx) * out, dy: Math.abs(Math.sin(t * 9)) * 0.05, dz: (z - box.cz) * out, turn: turn * out };
}

export function fly(t, n = 0) {
  const s = Math.max(0, t - n * 0.6) % 9;
  const up = s < 3 ? ease(s / 3) : s < 6.5 ? 1 : 1 - ease((s - 6.5) / 2.5);
  const loop = s > 2 && s < 7 ? Math.sin(((s - 2) / 5) * Math.PI) : 0;
  return { dx: Math.sin(s * 1.6) * 1.4 * loop, dy: up * 3.2 + (s < 0.8 && s > 0 ? Math.sin(s * 60) * 0.04 : 0), dz: (Math.cos(s * 1.6) - 1) * 0.7 * loop, turn: loop * Math.sin(s) * 0.6, flame: s > 0 && s < 8.5 };
}

// Wanderers hop to a new free spot, turning to look where they go.
export function wanderer(box, solid, size, random = Math.random) {
  const half = { x: box.wide / 2, z: box.deep / 2 };
  const free = (x, z) => {
    if (x - half.x < 0 || z - half.z < 0 || x + half.x > size || z + half.z > size) return false;
    for (let i = Math.floor(x - half.x + 0.01); i < x + half.x - 0.01; i += 1) {
      for (let j = Math.floor(z - half.z + 0.01); j < z + half.z - 0.01; j += 1) if (solid.has(`${i},${j}`)) return false;
    }
    return true;
  };
  let at = { x: box.cx, z: box.cz }, to = at, began = 0, turn = 0, heading = 0;
  return (t) => {
    if (t - began > 1.3) {
      at = to; began = t;
      const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ({ x: at.x + x, z: at.z + z })).filter((p) => free(p.x, p.z));
      to = steps.length ? steps[Math.floor(random() * steps.length)] : at;
      if (to !== at) heading = -Math.atan2(to.z - at.z, to.x - at.x);
    }
    const u = ease((t - began) / 0.9);
    turn += Math.atan2(Math.sin(heading - turn), Math.cos(heading - turn)) * 0.15;
    const moving = u < 1;
    return { ...still(), dx: at.x + (to.x - at.x) * u - box.cx, dz: at.z + (to.z - at.z) * u - box.cz, dy: moving ? Math.sin(u * Math.PI) * 0.4 : 0, turn: box.wide === 1 && box.deep === 1 ? turn : 0 };
  };
}
