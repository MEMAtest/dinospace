// Pure motion for "bring it to life": where each group is, `t` seconds in.
// A pose moves a group about its own middle (cx, cz) on the grid.

import { PIECE } from './blockCatalog.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (v) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};
const still = () => ({ dx: 0, dy: 0, dz: 0, turn: 0 });

export function extent(blocks, list) {
  const xs = list.map((i) => blocks[i].x),
    zs = list.map((i) => blocks[i].z);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs) + 1,
    z0 = Math.min(...zs),
    z1 = Math.max(...zs) + 1;
  const box = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, wide: x1 - x0, deep: z1 - z0 },
    way = frontOf(
      list.map((i) => blocks[i]),
      box,
    );
  return way === undefined ? box : { ...box, way };
}

// How far from the middle of the board something may fly.
export const flyRadius = (size) => size * 0.5 + 2.5;

// How far round its nose already is: its longer side, or the way it was put down (r).
// `way`: where its cabin looks (frontOf), in quarter turns.
export const noseOf = (box) => ((box.way ?? (box.deep > box.wide ? 1 : 0) + (box.r ?? 0)) * Math.PI) / 2;

// Which way a vehicle looks: as most of its pieces with a front do, as long as that is along its longer side.
// Something on legs may well be wider than it is long.
export function frontOf(blocks, { wide, deep }) {
  const votes = [0, 0, 0, 0],
    legs = blocks.some((b) => PIECE[b.k].limb);
  for (const b of blocks) if (PIECE[b.k].front && (legs || wide === deep || wide > deep === (b.r % 2 === 0))) votes[b.r % 4] += Number(PIECE[b.k].front);
  const most = Math.max(...votes);
  return most ? votes.indexOf(most) : undefined;
}
// Which way its wheels stand.
export const axleOf = (box) => (box.way ?? (box.deep > box.wide ? 1 : 0) + (box.r ?? 0)) % 4;

// Which way to turn something so its nose (its longer side) points along (dx, dz).
export function headingTurn(box, dx, dz) {
  const turn = Math.atan2(-dz, dx) + noseOf(box);
  return Math.atan2(Math.sin(turn), Math.cos(turn));
}

export function fly(t, n = 0) {
  const s = Math.max(0, t - n * 0.6) % 9;
  const up = s < 3 ? ease(s / 3) : s < 6.5 ? 1 : 1 - ease((s - 6.5) / 2.5);
  const loop = s > 2 && s < 7 ? Math.sin(((s - 2) / 5) * Math.PI) : 0;
  return {
    dx: Math.sin(s * 1.6) * 1.4 * loop,
    dy: up * 3.2 + (s < 0.8 && s > 0 ? Math.sin(s * 60) * 0.04 : 0),
    dz: (Math.cos(s * 1.6) - 1) * 0.7 * loop,
    turn: loop * Math.sin(s) * 0.6,
    flame: s > 0 && s < 8.5,
  };
}

// Wanderers hop to a new free spot, turning to look where they go.
// `r` is the way it was put down. Faces look toward +z, so it turns to walk that way.
// `busy` says where somebody stands; `where` tells the squares it is on, or stepping onto.
export function wanderer(box, solid, size, random = Math.random, r = 0, busy = () => false) {
  const half = { x: box.wide / 2, z: box.deep / 2 };
  const free = (x, z) => {
    if (x - half.x < 0 || z - half.z < 0 || x + half.x > size || z + half.z > size) return false;
    for (let i = Math.floor(x - half.x + 0.01); i < x + half.x - 0.01; i += 1) {
      for (let j = Math.floor(z - half.z + 0.01); j < z + half.z - 0.01; j += 1)
        if (solid.has(`${i},${j}`) || busy(i, j)) return false;
    }
    return true;
  };
  let at = { x: box.cx, z: box.cz },
    to = at,
    began = 0,
    turn = 0,
    heading = 0;
  const over = (p, x, z) => Math.abs(x + 0.5 - p.x) < half.x + 0.4 && Math.abs(z + 0.5 - p.z) < half.z + 0.4;
  const move = (t) => {
    if (t - began > 1.3) {
      at = to;
      began = t;
      const steps = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([x, z]) => ({ x: at.x + x, z: at.z + z }))
        .filter((p) => free(p.x, p.z));
      to = steps.length ? steps[Math.floor(random() * steps.length)] : at;
      if (to !== at) heading = Math.atan2(to.x - at.x, to.z - at.z) + (r * Math.PI) / 2;
    }
    const u = ease((t - began) / 0.9);
    turn += Math.atan2(Math.sin(heading - turn), Math.cos(heading - turn)) * 0.15;
    const moving = u < 1;
    return {
      ...still(),
      dx: at.x + (to.x - at.x) * u - box.cx,
      dz: at.z + (to.z - at.z) * u - box.cz,
      dy: moving ? Math.sin(u * Math.PI) * 0.4 : 0,
      turn: box.wide === 1 && box.deep === 1 ? turn : 0,
    };
  };
  move.under = (x, z) => over(at, x, z) || over(to, x, z);
  return move;
}

// Up a little, then slowly round above the board, like a helicopter. When it is held it comes
// back over its own place and down again.
export function hoverer(box, size, n = 0) {
  const R = size * 0.3;
  let up = -0.3 * n,
    out = 0,
    angle = n * 2,
    clock = 0;
  return (dt, held) => {
    clock += dt;
    if (held) {
      out = Math.max(0, out - dt / 1.6);
      if (!out) up = Math.max(0, up - dt / 1.4);
    } else {
      up = Math.min(1, up + dt / 1.4);
      if (up === 1) out = Math.min(1, out + dt / 1.6);
    }
    angle += dt * 0.6 * out;
    const high = ease(up),
      wide = ease(out);
    return {
      dx: (size / 2 + Math.cos(angle) * R - box.cx) * wide,
      dy: high * 2.6 + Math.sin(clock * 2.4) * 0.14 * high,
      dz: (size / 2 + Math.sin(angle) * R - box.cz) * wide,
      turn: headingTurn(box, -Math.sin(angle), Math.cos(angle)) * wide,
    };
  };
}

// Driven by a finger: it goes to where he points, round anything in the way.
// `high` is how far off the ground it stays, and `blocked` says where it can't go. `outline` is for
// something long: see blockOutline.js. It minds its tail as it turns, and backs up if it can't get round.
export function guided(box, size, from, { high = 0, speed = 3.6, bump = 0.05, blocked = () => false, outline } = {}) {
  let x = box.cx + from.dx,
    z = box.cz + from.dz,
    y = from.dy,
    turn = from.turn,
    goal = null,
    moving = 0,
    side = 0,
    pace = speed,
    stuck = 0, // seconds without getting anywhere
    trip = 0, // seconds on the way
    back = null; // backing up, or pulling forward, without turning
  let last = { x, z };
  const far = flyRadius(size);
  return {
    to(gx, gz) {
      const r = Math.hypot(gx - size / 2, gz - size / 2) || 1,
        k = Math.min(1, far / r);
      goal = { x: size / 2 + (gx - size / 2) * k, z: size / 2 + (gz - size / 2) * k };
      side = 0;
      stuck = 0;
      trip = 0;
      back = null;
      last = { x, z };
    },
    step(dt, t) {
      const gap = goal ? Math.hypot(goal.x - x, goal.z - z) : 0;
      let went = false;
      if (gap > 0.12) {
        const want = Math.atan2(goal.z - z, goal.x - x),
          go = Math.min(gap, pace * dt * Math.max(0.25, moving));
        // Straight there; if something stands in the way, slide round one side of it.
        const ways = side ? [0, side * 0.5, side, side * 1.5, side * 2, side * 2.6] : [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2];
        const bumps = outline?.(x, z, turn);
        const turning = (a) => {
          const face = headingTurn(box, Math.cos(a), Math.sin(a));
          return Math.atan2(Math.sin(face - turn), Math.cos(face - turn));
        };
        const clear = (a, by) =>
          [go, go + 0.3].every((far) => !blocked(x + Math.cos(a) * far, z + Math.sin(a) * far)) &&
          !(
            bumps &&
            (bumps(x + Math.cos(a) * go, z + Math.sin(a) * go, turn + by * Math.min(1, dt * 7)) ||
              [0.2, 0.4, 0.6, 0.8, 1].some((k) => bumps(x + Math.cos(a) * 0.3 * k, z + Math.sin(a) * 0.3 * k, turn + by * k)))
          );
        trip += dt;
        if (back && (t > back.until || !clear(back.a, 0))) back = null;
        const open = back ? undefined : ways.find((w) => clear(want + w, turning(want + w)));
        if (open === undefined && !back && bumps) {
          const nose = noseOf(box) - turn;
          const a = [nose + Math.PI, nose].find((way) => clear(way, 0));
          if (a !== undefined) back = { a, until: t + 0.8 };
        }
        if (open !== undefined || back) {
          went = gap > 0.25;
          if (open) side = Math.sign(open);
          const a = back ? back.a : want + open;
          x += Math.cos(a) * go;
          z += Math.sin(a) * go;
          if (!back) turn += turning(a) * Math.min(1, dt * 7);
        }
      }
      // Only what really goes somewhere is moving. After a while with no way through, it forgets where it was going.
      if (Math.hypot(x - last.x, z - last.z) > 0.4) {
        last = { x, z };
        stuck = 0;
      } else if (gap > 0.25) stuck += dt;
      moving += ((went && stuck < 0.6 ? 1 : 0) - moving) * Math.min(1, dt * 6);
      if (stuck > 2 || trip > 12) goal = null;
      y += (high - y) * Math.min(1, dt * 2.5);
      return {
        dx: x - box.cx,
        dy: y + (high ? Math.sin(t * 2.4) * 0.12 : Math.abs(Math.sin(t * 9)) * bump * moving),
        dz: z - box.cz,
        turn,
        flame: high > 0,
        moving,
      };
    },
    stop() {
      goal = null;
    },
    hurry(on) {
      pace = on ? speed : speed * 0.6;
    },
    at: () => ({ x, z }),
  };
}
