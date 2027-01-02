// What his friends can use on the board: where they stand first, and what they do there. Pure.
import { PIECE } from './blockCatalog.js';
import { occupied } from './blockLogic.js';
import { WAYS } from './blockTracks.js';

const { PI, sin, cos, abs, min, max } = Math;
const ease = (v) => {
  const t = max(0, min(1, v));
  return t * t * (3 - 2 * t);
};
export const nose = (r) => [cos((r * PI) / 2), sin((r * PI) / 2)]; // where +x of a block points
export const front = (r) => [-sin((r * PI) / 2), cos((r * PI) / 2)]; // where +z of it points
export const facing = (dx, dz) => Math.atan2(dx, dz); // the turn that makes someone look that way

// time   seconds he stays
// mark   what floats up from him now and then
// on     he gets onto it; otherwise he stands beside it, and `ahead` means only in front of it
// pose   where he is after t seconds, about the middle of the block: { along, up, turn... }
export const ROPE = 1.24;
export const swingAt = (t, time) => sin(t * 2.7) * 0.75 * min(1, t / 1.5) * min(1, max(0, (time - t) / 1.2));
const SLIDE = 2.3; // once down the slide and up again
const JUMP = 0.8;
export const USES = {
  chair: { on: true, time: 5, mark: 'note', pose: (t) => ({ up: 0.2 + abs(sin(t * 3)) * 0.03, size: 0.86, look: 'front' }) },
  throne: { on: true, time: 5, mark: 'star', pose: (t) => ({ up: 0.36 + abs(sin(t * 3)) * 0.03, size: 0.82, look: 'front' }) },
  spin: { on: true, time: 6, mark: 'star', pose: (t) => ({ up: 0.99, look: 'front', twist: t * 2.4 }) },
  cannon: { time: 2.4, press: 0.7 },
  egg: { time: 3.4, press: 0.7, mark: 'heart' },
  chest: { time: 3.4, press: 0.7, mark: 'star' },
  xmas: { time: 4, mark: 'heart', hop: 0.25 },
  helm: { time: 4, mark: 'note', ahead: true },
  igloo: { time: 3, mark: 'heart', ahead: true },
  bed: { on: true, time: 7, mark: 'zzz', pose: () => ({ up: 0.55, size: 0.8, lie: true, look: 'front' }) },
  bath: {
    on: true,
    time: 6,
    mark: 'drop',
    pose: (t) => ({ up: 0.12 + sin(t * 5) * 0.03, size: 0.82, look: 'front', twist: sin(t * 2) * 0.5 }),
  },
  bounce: {
    on: true,
    time: JUMP * 7,
    mark: 'star',
    beat: JUMP,
    noise: 'bounce',
    pose: (t) => ({
      up: 0.36 + abs(sin((t / JUMP) * PI)) * 1.35,
      look: 'front',
      twist: Math.floor(t / JUMP) % 3 === 2 ? ((t / JUMP) % 1) * PI * 2 : 0,
    }),
  },
  swing: {
    on: true,
    time: 7,
    mark: 'heart',
    pose: (t) => {
      const a = swingAt(t, 7);
      return { front: sin(a) * ROPE, up: 1.74 - cos(a) * ROPE - 0.24, size: 0.84, lean: -a, look: 'front' };
    },
  },
  slide: {
    on: true,
    time: SLIDE * 3 - 0.9,
    beat: SLIDE,
    noise: 'slide',
    mark: 'star',
    pose: (t) => {
      const s = t % SLIDE,
        down = ease((s - 0.3) / 0.8),
        up = ease((s - 1.5) / 0.7);
      const u = down * (1 - up); // 0 at the top, 1 at the bottom
      return { along: 0.42 - u * 1.1, up: 0.88 * (1 - u) + sin(up * PI) * 0.7 * (up < 1 ? 1 : 0), size: 0.84, look: 'back' };
    },
  },
  campfire: { time: 5, mark: 'heart' },
  tv: { time: 6, mark: 'note', ahead: true, hop: 0.2 },
  books: { time: 5, mark: 'star', ahead: true },
  gift: { time: 3.4, mark: 'star', hop: 0.4 },
  flower: { time: 3, mark: 'heart' },
  snowman: { time: 4, mark: 'heart', hop: 0.25 },
  table: { time: 4, mark: 'note' },
  switch: { time: 1.5, press: 0.7 },
  sensor: { time: 2.6, mark: 'star', hop: 0.25, worth: 6 },
};

const SIDES = [...WAYS, [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function thingsOn(blocks, carried = new Set()) {
  const used = occupied(blocks);
  return blocks.flatMap((b, i) => {
    const use = USES[b.k];
    if (!use || carried.has(i) || b.y > 0) return [];
    // A bed with something standing on it is not free.
    const above = blocks[used.get(`${b.x},${b.y + (PIECE[b.k].tall ?? 1)},${b.z}`)];
    if (use.on && above) return [];
    const beside = use.ahead ? [front(b.r)] : use.on || use.press ? WAYS : SIDES;
    return [
      { id: `${b.k}${i}`, i, b, use, who: null, cells: beside.map(([dx, dz]) => [b.x + Math.round(dx), b.z + Math.round(dz)]) },
    ];
  });
}

// Where he is on something he got onto, `t` seconds in.
export function poseOn({ b, use }, t) {
  const p = use.pose(t),
    n = nose(b.r),
    f = front(b.r);
  const look = p.look === 'back' ? [-n[0], -n[1]] : f;
  return {
    x: b.x + 0.5 + n[0] * (p.along ?? 0) + f[0] * (p.front ?? 0),
    y: b.y + p.up,
    z: b.z + 0.5 + n[1] * (p.along ?? 0) + f[1] * (p.front ?? 0),
    turn: facing(...look) + (p.twist ?? 0),
    size: p.size ?? 1,
    lean: p.lean ?? 0,
    lie: Boolean(p.lie),
  };
}
