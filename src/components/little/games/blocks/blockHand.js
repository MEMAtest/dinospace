// What his finger does with each tool: build, draw a line, pick, turn, paint or take off.
// `now()` gives the board as it is; `change(blocks, more)` puts a new one in its place.
import { PIECE } from './blockCatalog.js';
import { canPlace, tall, turnFor } from './blockLogic.js';
import { bundle, mates, withMates } from './blockBundles.js';
import { moved, painted, removed, spun } from './blockPick.js';
import { add, close, facing, lay } from './blockTracks.js';

export const LINES = new Set(['track', 'road', 'water', 'fence']);
const sameCell = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

// Where a finger's line crosses the level y.
const crossing = ({ origin, dir }, y) => {
  const t = (y - origin[1]) / (Math.abs(dir[1]) < 1e-6 ? -1e-6 : dir[1]);
  return [origin[0] + dir[0] * t, origin[2] + dir[2] * t];
};
const cellAt = (line, y, size) => {
  const [x, z] = crossing(line, y + 0.05).map(Math.floor);
  return x >= 0 && z >= 0 && x < size && z < size ? [x, y, z] : null;
};

// How far along his finger's line it meets this box, or Infinity.
const meets = ({ origin, dir }, [x, y, z], high = 1, more = 0) => {
  let near = -Infinity,
    far = Infinity;
  [x, y, z].forEach((low, i) => {
    const d = Math.abs(dir[i]) < 1e-6 ? 1e-6 : dir[i];
    const a = (low - more - origin[i]) / d,
      b = (low + (i === 1 ? high : 1) + more - origin[i]) / d;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  });
  return near <= far && far > 0 ? near : Infinity;
};

// A hole he has to mend, or the place the bulb shows: pointing at it means that place, and not what is behind it.
function meant({ blocks, piece, gaps = [], shown }, hit, line, make) {
  const under = blocks[hit?.index];
  const first = under ? meets(line, [under.x, under.y, under.z], tall(under.k)) : Infinity;
  if (shown?.k === piece) {
    const at = [shown.x, shown.y, shown.z];
    // Even when something stands in front of it: the bulb shines through.
    const b = meets(line, at, tall(piece), 0.25) < Infinity && make(at);
    if (b) return b;
  }
  const [near] = gaps
    .map((at) => [meets(line, at), at])
    .filter(([far]) => far < Infinity && far <= first)
    .sort((a, z) => a[0] - z[0]);
  if (!near) return null;
  // What is in the middle of a hole has nothing to hold on to yet, so the nearest one that has comes first.
  const away = (at) => Math.hypot(...at.map((v, i) => v - near[1][i]));
  for (const at of [...gaps].sort((a, z) => away(a) - away(z))) {
    const b = make(at);
    if (b) return b;
  }
  return null;
}

// What would go down here: one block, or all the blocks of a bigger piece.
export function laying(state, hit, line) {
  const { blocks, size, piece, colour, hand } = state;
  if (!PIECE[piece].cells) {
    const b = landing(state, hit, line);
    return b && [b];
  }
  const first = landing({ ...state, piece: 'block' }, hit, line);
  return first && bundle(blocks, piece, [first.x, first.y, first.z], colour, size, hand?.k === piece ? hand.r : 0);
}
// The block that would go down here. If it does not fit where he points, it goes on top.
export function landing(state, hit, line) {
  const { blocks, size, piece, colour, hand } = state;
  if (!hit && !line) return null;
  const kind = PIECE[piece];
  // Put on something that goes, a friend looks the way it goes.
  const ride = kind.friend && hit?.index >= 0 && PIECE[blocks[hit.index].k].rides ? (blocks[hit.index].r + 3) % 4 : null;
  const make = ([x, y, z]) => {
    const b = { k: piece, x, y, z, c: kind.fixed ?? colour, r: 0, ...(kind.flat && piece !== 'water' ? { l: 0 } : {}) };
    const turned = hand?.k === piece ? hand.r : null;
    b.r = (kind.rides ? facing(blocks, b) : null) ?? turned ?? ride ?? turnFor(blocks, piece, x, y, z, size);
    return canPlace(blocks, b, size) ? b : null;
  };
  const close = line && meant(state, hit, line, make);
  if (close || !hit) return close || null;
  const first = make(hit.cell);
  if (first || hit.index < 0) return first;
  const under = blocks[hit.index];
  let y = under.y + tall(under.k);
  if (PIECE[under.k].flat) return null;
  for (let i = 0; i < 3; i += 1, y += 1) {
    const b = make([under.x, y, under.z]);
    if (b) return b;
  }
  return null;
}

export function createHand({ now, change, setPicks, sound, touched }) {
  let stroke = null;

  const build = {
    down: (hit, line) => {
      const list = laying(now(), hit, line) ?? [],
        [b] = list;
      if (b && LINES.has(b.k)) stroke = { cell: [b.x, b.y, b.z], laid: false, piece: b };
      return { ghosts: list };
    },
    move: (hit, line) => {
      if (!stroke) return build.down(hit, line);
      const { blocks, size } = now();
      const under = blocks[hit?.index];
      let to = cellAt(line, stroke.cell[1], size);
      // Over a block it climbs up; it never slips round behind one.
      if (stroke.piece.k !== 'fence' && under) {
        const top = PIECE[under.k].flat || PIECE[under.k].rides ? under.y : under.y + tall(under.k);
        to = Math.abs(top - stroke.cell[1]) <= 1 ? [under.x, top, under.z] : null;
      } else if (!under && stroke.cell[1] === 1) to = hit?.cell; // and down again on the other side
      if (!to || sameCell(to, stroke.cell)) return { ghosts: stroke.laid ? [] : [stroke.piece] };
      let board = blocks;
      if (!stroke.laid) board = lay(board, stroke.piece, null, stroke.cell, size)?.blocks ?? board;
      const next = lay(board, stroke.piece, stroke.cell, to, size);
      if (!next) return { ghosts: [] };
      const end = next.blocks[next.at];
      change(next.blocks, { same: stroke.laid });
      sound('clack');
      stroke.laid = true;
      stroke.cell = [end.x, end.y, end.z];
      return { ghosts: [] };
    },
    up: (hit, line) => {
      const state = now();
      if (stroke?.laid) {
        const [x, y, z] = stroke.cell;
        const end = state.blocks.findIndex((o) => o.k === stroke.piece.k && o.x === x && o.y === y && o.z === z);
        const joined = end < 0 ? state.blocks : close(state.blocks, end);
        if (joined !== state.blocks) change(joined, { same: true });
        return null;
      }
      const list = stroke ? [stroke.piece] : laying(state, hit, line),
        b = list?.[0];
      const next = b && (LINES.has(b.k) ? add(state.blocks, b, state.size) : [...state.blocks, ...list]);
      if (!next) {
        sound('oops');
        return null;
      }
      sound('clack');
      change(next, { last: next.length - 1 });
      return null;
    },
  };

  // One tap on a block, for the tools that change what is already there.
  const marked = (hit) => ({ marks: hit?.index >= 0 ? mates(now().blocks, hit.index) : [] });
  const onOne = (act) => ({
    down: marked,
    move: marked,
    up: (hit) => {
      if (hit) act(hit, now());
      return null;
    },
  });

  const tools = {
    add: build,
    off: onOne((hit, { blocks }) => {
      if (hit.index < 0) return;
      sound('pop');
      change(removed(blocks, mates(blocks, hit.index)).blocks);
    }),
    paint: onOne((hit, { blocks, colour }) => {
      const next = hit.index >= 0 && painted(blocks, mates(blocks, hit.index), colour);
      if (!next) return;
      sound('chime');
      change(next.blocks);
    }),
    turn: onOne((hit, { blocks, size }) => {
      // Tapping the empty board goes back to building.
      if (hit.index < 0) {
        build.up(hit);
        return;
      }
      const next = spun(blocks, hit.index, size);
      sound(next ? 'swish' : 'oops');
      if (next) change(next, { last: hit.index, turned: true });
    }),
    pick: {
      down: (hit, line) => {
        const { picks } = now();
        const on = hit && hit.index >= 0 ? hit.index : -1;
        stroke = { on, was: picks.includes(on), line, level: 0, dx: 0, dz: 0, swept: new Set(picks) };
        if (on < 0) return null;
        if (stroke.was) stroke.level = now().blocks[on].y + 0.5;
        else {
          stroke.swept.add(on);
          sound('tap');
          setPicks([...stroke.swept]);
        }
        return null;
      },
      move: (hit, line) => {
        const { blocks, picks, size } = now();
        if (!stroke) return null;
        if (!stroke.was) {
          // Sweeping over blocks picks them all.
          if (stroke.on >= 0 && hit && hit.index >= 0 && !stroke.swept.has(hit.index)) {
            stroke.swept.add(hit.index);
            sound('tap');
            setPicks([...stroke.swept]);
          }
          return null;
        }
        const [x0, z0] = crossing(stroke.line, stroke.level),
          [x1, z1] = crossing(line, stroke.level);
        stroke.dx = Math.round(x1 - x0);
        stroke.dz = Math.round(z1 - z0);
        if (stroke.dx || stroke.dz) stroke.carried = true;
        const next = moved(blocks, picks, stroke.dx, stroke.dz, size);
        return next ? { ghosts: next.picks.map((i) => next.blocks[i]) } : null;
      },
      up: () => {
        const { blocks, picks, size } = now();
        const s = stroke;
        if (!s) return null;
        if (s.on < 0) setPicks([]);
        else if (s.was && !s.carried) {
          sound('tap');
          const off = withMates(blocks, [s.on]);
          setPicks(picks.filter((i) => !off.includes(i)));
        } else if (s.was && (s.dx || s.dz)) {
          const next = moved(blocks, picks, s.dx, s.dz, size);
          sound(next ? 'clack' : 'oops');
          if (next) change(next.blocks, { picks: next.picks });
        }
        return null;
      },
    },
  };

  return (phase, hit, line) => {
    const { tool, locked, next, blocks } = now();
    if (phase === 'cancel') {
      stroke = null;
      return next ? { ghosts: [next] } : null;
    }
    if (phase === 'down') stroke = null;
    // Building together: the next block glows, and a tap anywhere adds it.
    if (next) {
      if (phase !== 'up') return { ghosts: [next] };
      sound('clack');
      change([...blocks, next]);
      return null;
    }
    if (phase === 'up') touched();
    if (locked) {
      if (phase === 'up') sound('boing');
      return null;
    }
    const preview = tools[tool][phase](hit, line);
    if (phase === 'up') stroke = null;
    return preview;
  };
}
