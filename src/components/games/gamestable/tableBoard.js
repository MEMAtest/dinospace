// One board on the table: its squares, what stands on it, and the lights on the squares.
import {
  Box3,
  BoxGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { clamp, smooth } from '../dinos/stage.js';
import { paper } from '../../shared/fine/stuff.js';
import { slab } from './softShapes.js';

export const WIDE = 6; // every board is as wide as this
export const HIGH = 0.3; // the top of a board, above the table
export const FRAME = 0.62; // how wide the frame is around the squares
const LOOKS = {
  row: { frame: '#2446b8', a: '#4a76ee', b: '#3c66e0', gap: 0.2, corner: 0.28 },
  grid: { frame: '#6d3fd6', a: '#ffffff', b: '#d9ccff', gap: 0.075, corner: 0.16 },
  chess: { frame: '#1f3a9e', a: '#fdf3dc', b: '#45a88d', gap: 0.02, corner: 0.05 },
};
// The lights on a board of stone: gold.
export const GOLDEN = Object.freeze({
  go: ['dot', '#e2b04e', 1],
  take: ['ring', '#d8572f', 0.95],
  pick: ['glow', '#ffffff', 1],
  tip: ['glow', '#ffffff', 1],
  last: ['tile', '#dca94a', 0.42],
  bad: ['tile', '#d0412c', 0.72],
  win: ['tile', '#e6b752', 0.75],
});
const RICH = '#ffbe2e';
const LIGHTS = {
  go: ['dot', '#22c55e', 0.95],
  take: ['ring', '#ff5d3c', 0.95],
  get: ['ring', '#ff9f1a', 0.95],
  pick: ['tile', '#38bdf8', 0.8],
  near: ['tile', '#ffd84a', 0.24],
  gap: ['tile', '#facc15', 0.75],
  bad: ['tile', '#ff4d5e', 0.75],
  win: ['tile', '#ffcf2e', 0.9],
  last: ['tile', '#ffe27a', 0.72],
  melt: ['ring', '#38bdf8', 0.95], // the next one to melt away
  same: ['tile', '#ffb02e', 0.8], // two that are the same
  at: ['ring', '#24305c', 0.9],
  tip: ['tile', '#39d873', 0.85], // where the owl points
  watch: ['tile', '#ff4d5e', 0.84], // somebody is looking at this place
};

// How tall a piece is, and how far it reaches to the side: a finger must be on the piece itself.
const BODY = { p: [0.92, 0.26], r: [0.9, 0.3], n: [1, 0.32], b: [0.99, 0.27], q: [1.03, 0.29], k: [1.15, 0.3] };
// The tall ones are a little shorter on a board, so that the square behind them can be seen.
const LOW = { r: 0.92, n: 0.9, b: 0.86, q: 0.84, k: 0.82 };

// `dress` may put more around the frame of a board: walls and towers. `skin`: other colours for its frame and squares, or
// `make`, which builds the whole board in another way, with pieces that stay `true` to their size.
export function createBoard(stage, pieces, id, gold, dress = null, skin = null) {
  const { k, solid, glow, own, reduced } = stage,
    look = { ...LOOKS[id], ...skin },
    lit = { ...LIGHTS, ...skin?.lights },
    root = new Group(),
    floor = new Group(),
    lights = new Group(),
    here = new Map(), // place → piece
    leaving = new Set(),
    shapes = {
      dot: own(new CircleGeometry(skin?.lights ? 0.15 : 0.2, 32)),
      ring: own(new RingGeometry(0.36, 0.46, 32)),
      tile: own(new BoxGeometry(skin?.lights ? 1 : 0.94, 0.02, skin?.lights ? 1 : 0.94)),
      glow: own(new PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2)),
    },
    paints = Object.fromEntries(
      Object.entries(lit).map(([name, [shape, color, opacity]]) => [
        name,
        own(
          new MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
            depthWrite: false,
            map: shape === 'glow' ? glowing() : null,
          }),
        ),
      ]),
    );
  paints.way = own(new MeshBasicMaterial({ color: look.way ?? '#19c35a', transparent: true, opacity: 0.86, depthWrite: false }));
  paints.wayTile = own(
    new MeshBasicMaterial({
      color: look.way ? '#e8bb5c' : '#5fe08c',
      transparent: true,
      opacity: look.way ? 0.6 : 0.78,
      depthWrite: false,
    }),
  );
  let way = null;
  // A square of gold that shines a little over its edge.
  function glowing() {
    return own(
      paper(256, 256, (g, w) => {
        const e = w * (0.15 / 1.3);
        g.shadowColor = 'rgba(255,205,96,1)';
        g.shadowBlur = e * 0.95;
        g.fillStyle = 'rgba(226,168,62,.86)';
        g.fillRect(e, e, w - e * 2, w - e * 2);
        g.shadowBlur = 0;
        const soft = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * 0.55);
        soft.addColorStop(0, 'rgba(120,74,16,.55)');
        soft.addColorStop(1, 'rgba(255,214,120,.5)');
        g.fillStyle = soft;
        g.fillRect(e, e, w - e * 2, w - e * 2);
        g.lineWidth = 5;
        g.strokeStyle = '#ffe9ae';
        g.strokeRect(e + 2, e + 2, w - e * 2 - 4, w - e * 2 - 4);
      }),
    );
  }
  shapes.dot.rotateX(-Math.PI / 2);
  shapes.ring.rotateX(-Math.PI / 2);
  root.add(floor, lights);
  const ring = new Mesh(shapes.ring, paints.at);
  ring.visible = false;
  ring.renderOrder = 3;
  root.add(ring);
  let size = 0,
    cell = 1,
    grown = 0,
    want = 0,
    held = null, // the piece that he has picked up
    carried = null; // the piece under his finger

  const spot = (i, up = 0) =>
    new Vector3(((i % size) + 0.5) * cell - WIDE / 2, HIGH + 0.035 + up, (Math.floor(i / size) + 0.5) * cell - WIDE / 2);
  // `box` is how wide and tall a small box inside the board is, for the toy puzzle.
  function lay(n, { wide = 0, tall = 0 } = {}) {
    if (size === n) return;
    size = n;
    cell = WIDE / n;
    here.forEach((one) => one.removeFromParent());
    leaving.forEach((one) => one.removeFromParent());
    here.clear();
    leaving.clear();
    floor.traverse((node) => node.userData.baked && node.geometry.dispose());
    floor.clear();
    if (look.make) {
      floor.add(...look.make());
      return;
    }
    const g = new Group(),
      rich = new Group(),
      all = WIDE + FRAME * 2;
    // A thick frame, a gold line around its foot, and gold under the squares that shows between them.
    if (dress) dress(k, g, rich);
    else {
      slab(k, g, all, 0.62, look.frame, 0, HIGH - 0.02, 0, { corner: 0.55, edge: 0.17 });
      slab(k, rich, all + 0.1, 0.16, RICH, 0, HIGH - 0.32, 0, { corner: 0.6, edge: 0.07 });
    }
    slab(k, rich, WIDE + 0.2, 0.1, RICH, 0, HIGH + 0.015, 0, { corner: 0.16, edge: 0.04 });
    for (const x of dress ? [] : [-1, 1])
      for (const z of [-1, 1]) {
        const stud = k.ball(rich, 0.15, RICH, (x * (WIDE + FRAME)) / 2, HIGH - 0.02, (z * (WIDE + FRAME)) / 2);
        stud.scale.y = 0.6;
      }
    // Wider gaps between the boxes of the toy puzzle.
    const gap = look.gap * Math.min(1, cell * 0.8);
    for (let i = 0; i < n * n; i += 1) {
      const x = i % n,
        y = Math.floor(i / n),
        odd = wide ? (Math.floor(x / wide) + Math.floor(y / tall)) % 2 : (x + y) % 2,
        p = spot(i);
      slab(k, g, cell - gap, 0.09, odd ? look.b : look.a, p.x, HIGH + 0.035, p.z, {
        corner: look.corner * Math.min(1, cell),
        edge: Math.min(0.03, cell * 0.03),
      });
    }
    floor.add(bake(g, solid, glow), bake(rich, gold));
  }
  const put = (one, i) => {
    one.position.copy(spot(i));
    one.scale.setScalar(cell);
    one.userData.at = i;
  };
  // Shows what is on the board. What was there already goes to its new place instead of coming anew.
  // `fresh` is a new board: everything comes from above.
  function show(kinds, { move = null, hop = false, quick = false, fresh = false } = {}) {
    if (fresh) {
      [...here.values(), ...leaving].forEach((one) => one.removeFromParent());
      here.clear();
      leaving.clear();
      carried = null;
    }
    const free = new Map(here),
      next = new Map(),
      need = [];
    const send = (one, i) => {
      next.set(i, one);
      const u = one.userData;
      if (u.at !== i)
        Object.assign(u, { from: one.position.clone(), to: spot(i), t: quick ? 1 : 0, hop, drop: false, at: i, back: null });
    };
    const moved = move && free.get(move.from);
    if (moved && moved.userData.kind === kinds[move.to]) {
      free.delete(move.from);
      send(moved, move.to);
    }
    kinds.forEach((kind, i) => {
      if (!kind || next.has(i)) return;
      const one = free.get(i);
      if (one?.userData.kind === kind) {
        free.delete(i);
        next.set(i, one);
      } else need.push(i);
    });
    need.forEach((i) => {
      const old = [...free].find(([, one]) => one.userData.kind === kinds[i]);
      // Only chess pieces walk by themselves: the rook when a king castles, and all of them when a move is taken back.
      if (old && /^[wb].$/.test(kinds[i])) {
        free.delete(old[0]);
        send(old[1], i);
        return;
      }
      const one = pieces.get(kinds[i], size === 8);
      put(one, i);
      Object.assign(one.userData, {
        to: spot(i),
        from: spot(i, 2.4),
        t: quick ? 1 : fresh ? -(next.size % 40) * 0.03 : 0,
        drop: true,
      });
      if (!quick) one.position.copy(one.userData.from);
      root.add(one);
      next.set(i, one);
    });
    free.forEach((one) => {
      if (quick) one.removeFromParent();
      else {
        // It waits until the other piece is there.
        one.userData.bye = moved ? -0.28 : 0;
        leaving.add(one);
      }
    });
    here.clear();
    next.forEach((one, i) => here.set(i, one));
  }
  // `list` is [[place, light], …].
  function light(list) {
    lights.clear();
    list.forEach(([i, name], n) => {
      const [shape] = lit[name],
        one = new Mesh(shapes[shape], paints[name]);
      one.position.copy(spot(i, shape === 'tile' || shape === 'glow' ? 0.012 : 0.05 + n * 0.0004));
      one.scale.setScalar(cell);
      one.renderOrder = shape === 'tile' || shape === 'glow' ? 1 : 2;
      one.userData.beat =
        name === 'go' || name === 'take' || name === 'get' || name === 'gap' || name === 'melt' || name === 'tip';
      lights.add(one);
    });
  }
  // The pieces that were taken stand on the frame, small: his on the left, the other one's on the right.
  const shelf = new Group(),
    taken = new Map(); // place on the frame → piece
  root.add(shelf);
  function lost(left, right, quick) {
    const next = new Map();
    [left, right].forEach((kinds, side) =>
      kinds.forEach((kind, n) =>
        next.set(`${side}-${n}`, { kind, x: (side ? 1 : -1) * (WIDE + FRAME) * 0.5, z: WIDE / 2 - 0.2 - n * 0.4 }),
      ),
    );
    taken.forEach((one, id) => {
      if (next.get(id)?.kind === one.userData.kind) return;
      one.removeFromParent();
      taken.delete(id);
    });
    next.forEach(({ kind, x, z }, id) => {
      if (taken.has(id)) return;
      const one = pieces.get(kind, size === 8);
      one.position.set(x, HIGH - 0.02, z);
      one.userData.big = quick ? 1 : -0.6; // it comes when the piece on the board has gone
      one.scale.setScalar(0.001);
      shelf.add(one);
      taken.set(id, one);
    });
  }
  const box = new Box3(),
    inner = new Vector3();
  return {
    lost,
    id,
    root,
    lay,
    show,
    light,
    spot,
    size: () => size,
    hold(i) {
      held = i;
    },
    // The piece at `i` follows his finger over the board, until it is let go.
    carry(i, ray) {
      const one = here.get(i),
        far = (HIGH + 0.35 - ray.origin.y) / ray.direction.y;
      if (!one || far <= 0) return;
      carried = { one, at: i, p: ray.direction.clone().multiplyScalar(far).add(ray.origin) };
      const edge = WIDE / 2 + FRAME;
      carried.p.x = clamp(carried.p.x, -edge, edge);
      carried.p.z = clamp(carried.p.z, -edge, edge);
    },
    letGo() {
      if (!carried) return;
      const { one, at } = carried,
        u = one.userData;
      carried = null;
      // It was not a place where it can go: back to its own.
      if (u.at === at && u.t >= 1) Object.assign(u, { from: one.position.clone(), to: spot(at), t: 0, hop: false, drop: false });
    },
    // It goes to a place and is chased away again.
    bounce(from, to) {
      const one = here.get(from);
      if (one)
        Object.assign(one.userData, { from: one.position.clone(), to: spot(to), t: 0, hop: true, drop: false, back: spot(from) });
    },
    // A green arrow from one square to another: the owl shows a move. Without squares it goes away.
    arrow(from = null, to = null) {
      if (way) {
        way.removeFromParent();
        way.children.forEach((one) => one.geometry.dispose());
        way = null;
      }
      if (from === null) return;
      const a = spot(from),
        b = spot(to),
        long = Math.hypot(b.x - a.x, b.z - a.z),
        s = new Shape(),
        w = cell * 0.1,
        neck = long - cell * 0.42;
      s.moveTo(cell * 0.12, -w);
      s.lineTo(neck, -w);
      s.lineTo(neck, -w * 2.7);
      s.lineTo(long - cell * 0.02, 0);
      s.lineTo(neck, w * 2.7);
      s.lineTo(neck, w);
      s.lineTo(cell * 0.12, w);
      s.absarc(cell * 0.12, 0, w, Math.PI / 2, Math.PI * 1.5);
      way = new Group();
      const line = new Mesh(new ShapeGeometry(s, 10).rotateX(-Math.PI / 2), paints.way);
      line.position.copy(spot(from, 0.075));
      line.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      line.renderOrder = 4;
      way.add(line);
      // Both squares shine too, so that a piece which stands there hides nothing.
      for (const i of [from, to]) {
        const tile = new Mesh(new PlaneGeometry(cell, cell).rotateX(-Math.PI / 2), paints.wayTile);
        tile.position.copy(spot(i, 0.066));
        tile.renderOrder = 3;
        way.add(tile);
      }
      root.add(way);
    },
    // The ring that the arrow keys move.
    cursor(i) {
      ring.visible = i !== null;
      if (i === null) return;
      ring.position.copy(spot(i, 0.07));
      ring.scale.setScalar(cell);
    },
    kindAt: (i) => here.get(i)?.userData.kind ?? null,
    // A little shake, for something that cannot be done.
    shake(i) {
      const one = here.get(i);
      if (one) one.userData.shake = 0.5;
    },
    jump(list) {
      list.forEach((i, n) => {
        const one = here.get(i);
        if (one) one.userData.joy = 1.6 + n * 0.12;
      });
    },
    appear(yes, quick = false) {
      want = yes ? 1 : 0;
      if (quick) grown = want;
    },
    busy: () => leaving.size > 0 || [...here.values()].some((one) => one.userData.t < 1),
    // Where a finger points: the square, and the piece whose body is there.
    touch(ray) {
      const top = root.position.y + HIGH,
        far = (top - ray.origin.y) / ray.direction.y,
        out = { cell: null, piece: null, off: 0 }; // `off`: how far from the middle of the square
      if (far > 0) {
        inner.copy(ray.direction).multiplyScalar(far).add(ray.origin).sub(root.position);
        const x = Math.floor((inner.x + WIDE / 2) / cell),
          y = Math.floor((inner.z + WIDE / 2) / cell);
        // A finger on the frame means the square beside it.
        const near = (v) => (v === -1 ? 0 : v === size ? size - 1 : v);
        if (
          near(x) >= 0 &&
          near(x) < size &&
          near(y) >= 0 &&
          near(y) < size &&
          Math.abs(inner.x) < WIDE / 2 + 0.25 &&
          Math.abs(inner.z) < WIDE / 2 + 0.25
        ) {
          out.cell = near(y) * size + near(x);
          const c = spot(out.cell);
          out.off = Math.hypot(inner.x - c.x, inner.z - c.z) / cell;
        }
      }
      let best = Infinity;
      here.forEach((one, i) => {
        const c = one.userData.to ?? one.position,
          [h, r] = (/^[wb].$/.test(one.userData.kind) && BODY[one.userData.kind[1]]) || [0.8, 0.3];
        box.min.set(c.x - cell * r, HIGH, c.z - cell * r).add(root.position);
        box.max.set(c.x + cell * r, HIGH + cell * h, c.z + cell * r).add(root.position);
        if (!ray.intersectBox(box, inner)) return;
        const d = inner.distanceTo(ray.origin);
        if (d < best) {
          best = d;
          out.piece = i;
        }
      });
      return out;
    },
    tick(dt, clock) {
      if (grown !== want) grown = want > grown ? Math.min(want, grown + dt * 2.6) : Math.max(want, grown - dt * 3.4);
      root.visible = grown > 0.01;
      root.scale.setScalar(Math.max(0.01, smooth(grown)));
      here.forEach((one) => {
        const u = one.userData;
        if (carried?.one === one) {
          one.position.lerp(carried.p, Math.min(1, dt * 26));
          one.scale.setScalar(cell * 1.18);
          one.rotation.z = clamp((carried.p.x - one.position.x) * -0.7, -0.35, 0.35);
          return;
        }
        if (u.t < 1) {
          u.t = Math.min(1, u.t + dt / (reduced ? 0.12 : u.drop ? 0.42 : 0.5));
          one.visible = u.t > 0;
          const e = u.t <= 0 ? 0 : u.drop ? u.t * u.t : smooth(u.t);
          one.position.lerpVectors(u.from, u.to, e);
          if (!u.drop) one.position.y += Math.sin(e * Math.PI) * cell * (u.hop ? 1.3 : 0.28);
          if (u.t === 1) {
            u.land = 0.25;
            u.done = true;
            if (u.back) Object.assign(u, { from: one.position.clone(), to: u.back, t: 0, back: null });
          }
        }
        u.land = Math.max(0, (u.land ?? 0) - dt);
        u.shake = Math.max(0, (u.shake ?? 0) - dt);
        u.joy = Math.max(0, (u.joy ?? 0) - dt);
        const squash = reduced ? 0 : Math.sin((u.land / 0.25) * Math.PI) * 0.16;
        const man = /^[wb].$/.test(u.kind),
          wide = cell * (u.wide ??= man && !look.make ? 1.1 : 1),
          low = (u.low ??= (man && !look.make && LOW[u.kind[1]]) || 1);
        one.scale.set(wide * (1 + squash * 0.6), wide * low * (1 - squash), wide * (1 + squash * 0.6));
        one.rotation.y = u.kind === 'star' && !reduced ? Math.sin(clock * 1.8 + u.at) * 0.5 : 0;
        one.rotation.z = u.shake > 0 && !reduced ? Math.sin(u.shake * 38) * 0.16 : 0;
        u.up = (u.up ?? 0) + ((held !== null && u.at === held ? 1 : 0) - (u.up ?? 0)) * Math.min(1, dt * 12);
        if (u.t >= 1 && u.to)
          one.position.y =
            u.to.y +
            u.up * cell * (0.24 + (reduced ? 0 : Math.sin(clock * 4) * 0.04)) +
            (u.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8 + u.at)) * cell * 0.45 : 0);
      });
      leaving.forEach((one) => {
        const u = one.userData;
        u.bye += dt * 2.6;
        if (u.bye <= 0) return;
        one.scale.setScalar(cell * Math.max(0.001, 1 - u.bye));
        one.position.y += dt * 4;
        one.rotation.y += dt * 9;
        if (u.bye >= 1) {
          one.removeFromParent();
          leaving.delete(one);
        }
      });
      taken.forEach((one) => {
        const u = one.userData;
        if (u.big < 1) u.big = Math.min(1, u.big + dt * 2.4);
        one.scale.setScalar(0.43 * Math.max(0.001, smooth(clamp(u.big, 0, 1))));
      });
      const beat = reduced ? 1 : 1 + Math.sin(clock * 5) * 0.09;
      lights.children.forEach((one) => one.scale.setScalar(cell * clamp(one.userData.beat ? beat : 1, 0.5, 2)));
    },
  };
}
