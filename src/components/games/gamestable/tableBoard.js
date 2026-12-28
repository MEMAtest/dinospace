// One board on the table: its squares, what stands on it, and the lights on the squares.
import { Box3, BoxGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { clamp, smooth } from '../dinos/stage.js';

export const WIDE = 6; // every board is as wide as this
export const HIGH = 0.3; // the top of a board, above the table
const LOOKS = {
  row: { frame: '#ff9d3c', a: '#fff2d0', b: '#ffe3a6' },
  grid: { frame: '#8b5cf6', a: '#fdf6ff', b: '#cfc0ff' },
  stars: { frame: '#1fa67a', a: '#e8f8d8', b: '#9bd68b' },
  chess: { frame: '#8a5a2b', a: '#f1d6a2', b: '#a9683a' },
};
const LIGHTS = {
  go: ['dot', '#22c55e', 0.95],
  take: ['ring', '#ff5d3c', 0.95],
  get: ['ring', '#ff9f1a', 0.95],
  pick: ['tile', '#38bdf8', 0.8],
  near: ['tile', '#ffd84a', 0.24],
  gap: ['tile', '#facc15', 0.75],
  bad: ['tile', '#ff4d5e', 0.75],
  win: ['tile', '#ffcf2e', 0.9],
  last: ['tile', '#ffe27a', 0.55],
  at: ['ring', '#24305c', 0.9],
};

// How tall a piece is, and how far it reaches to the side: a finger must be on the piece itself.
const BODY = { p: [0.8, 0.22], r: [0.84, 0.28], n: [1.05, 0.3], b: [1.04, 0.24], q: [1.08, 0.26], k: [1.4, 0.26] };

export function createBoard(stage, pieces, id) {
  const { k, solid, glow, own, reduced } = stage,
    look = LOOKS[id],
    root = new Group(),
    floor = new Group(),
    lights = new Group(),
    here = new Map(), // place → piece
    leaving = new Set(),
    shapes = {
      dot: own(new CircleGeometry(0.2, 24)),
      ring: own(new RingGeometry(0.36, 0.46, 32)),
      tile: own(new BoxGeometry(0.94, 0.02, 0.94)),
    },
    paints = Object.fromEntries(
      Object.entries(LIGHTS).map(([name, [, color, opacity]]) => [
        name,
        own(new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })),
      ]),
    );
  shapes.dot.rotateX(-Math.PI / 2);
  shapes.ring.rotateX(-Math.PI / 2);
  root.add(floor, lights);
  const ring = new Mesh(shapes.ring, paints.at);
  ring.visible = false;
  ring.renderOrder = 3;
  root.add(ring);
  let size = 0,
    cell = 1,
    grown = 1,
    want = 1;

  const spot = (i, up = 0) =>
    new Vector3(((i % size) + 0.5) * cell - WIDE / 2, HIGH + up, (Math.floor(i / size) + 0.5) * cell - WIDE / 2);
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
    const g = new Group();
    k.box(g, WIDE + 0.6, HIGH - 0.04, WIDE + 0.6, look.frame, 0, (HIGH - 0.04) / 2, 0, 0.14);
    const between = wide ? 0.05 : id === 'row' ? 0.16 : 0.012;
    for (let i = 0; i < n * n; i += 1) {
      const x = i % n,
        y = Math.floor(i / n),
        odd = wide ? (Math.floor(x / wide) + Math.floor(y / tall)) % 2 : (x + y) % 2,
        p = spot(i);
      k.box(g, cell - between, 0.12, cell - between, odd ? look.b : look.a, p.x, HIGH - 0.06, p.z, id === 'row' ? 0.05 : 0.015);
    }
    floor.add(bake(g, solid, glow));
  }
  const put = (one, i) => {
    one.position.copy(spot(i));
    one.scale.setScalar(cell);
    one.userData.at = i;
  };
  // Shows what is on the board. What was there already goes to its new place instead of coming anew.
  function show(kinds, { move = null, hop = false, quick = false } = {}) {
    const free = new Map(here),
      next = new Map(),
      need = [];
    const send = (one, i) => {
      next.set(i, one);
      const u = one.userData;
      if (u.at !== i) Object.assign(u, { from: one.position.clone(), to: spot(i), t: quick ? 1 : 0, hop, drop: false, at: i });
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
      const one = pieces.get(kinds[i]);
      put(one, i);
      Object.assign(one.userData, { to: spot(i), from: spot(i, 2.4), t: quick ? 1 : 0, drop: true });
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
      const [shape] = LIGHTS[name],
        one = new Mesh(shapes[shape], paints[name]);
      one.position.copy(spot(i, shape === 'tile' ? 0.012 : 0.05 + n * 0.0004));
      one.scale.setScalar(cell);
      one.renderOrder = shape === 'tile' ? 1 : 2;
      one.userData.beat = name === 'go' || name === 'take' || name === 'get' || name === 'gap';
      lights.add(one);
    });
  }
  const box = new Box3(),
    inner = new Vector3();
  return {
    id,
    root,
    lay,
    show,
    light,
    spot,
    size: () => size,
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
        out = { cell: null, piece: null };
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
          Math.abs(inner.x) < WIDE / 2 + 0.35 &&
          Math.abs(inner.z) < WIDE / 2 + 0.35
        )
          out.cell = near(y) * size + near(x);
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
        if (u.t < 1) {
          u.t = Math.min(1, u.t + dt / (reduced ? 0.12 : u.drop ? 0.42 : 0.5));
          const e = u.drop ? u.t * u.t : smooth(u.t);
          one.position.lerpVectors(u.from, u.to, e);
          if (!u.drop) one.position.y += Math.sin(e * Math.PI) * cell * (u.hop ? 1.3 : 0.28);
          if (u.t === 1) {
            u.land = 0.25;
            u.done = true;
          }
        }
        u.land = Math.max(0, (u.land ?? 0) - dt);
        u.shake = Math.max(0, (u.shake ?? 0) - dt);
        u.joy = Math.max(0, (u.joy ?? 0) - dt);
        const squash = reduced ? 0 : Math.sin((u.land / 0.25) * Math.PI) * 0.16;
        one.scale.set(cell * (1 + squash * 0.6), cell * (1 - squash), cell * (1 + squash * 0.6));
        one.rotation.y = u.kind === 'star' && !reduced ? Math.sin(clock * 1.8 + u.at) * 0.5 : 0;
        one.rotation.z = u.shake > 0 && !reduced ? Math.sin(u.shake * 38) * 0.16 : 0;
        if (u.t >= 1 && u.to)
          one.position.y = u.to.y + (u.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8 + u.at)) * cell * 0.45 : 0);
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
      const beat = reduced ? 1 : 1 + Math.sin(clock * 5) * 0.09;
      lights.children.forEach((one) => one.scale.setScalar(cell * clamp(one.userData.beat ? beat : 1, 0.5, 2)));
    },
  };
}
