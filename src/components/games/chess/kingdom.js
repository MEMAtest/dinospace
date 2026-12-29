// The map of the chess kingdom: one island in the clouds for each piece, a golden path between them, and the castle.
// Also the castle wall around the chess board. Pictures only; what he may do here is in chessPlan.js.
import { Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { slab } from '../gamestable/softShapes.js';
import { FRAME, HIGH, WIDE } from '../gamestable/tableBoard.js';
import { smooth } from '../dinos/stage.js';

const TINTS = {
  rook: ['#7fd06a', '#ff5d6c'],
  bishop: ['#8fd8a0', '#8b5cf6'],
  queen: ['#a5d95f', '#ff5fa8'],
  king: ['#6fcf97', '#ff8a1f'],
  knight: ['#8fd35c', '#2fa8ff'],
  pawn: ['#79cf85', '#ffb020'],
  check: ['#78c9b0', '#ff3d5e'],
  castle: ['#7fd06a', '#ff3d5e'],
};
const KIND = { rook: 'wr', bishop: 'wb', queen: 'wq', king: 'wk', knight: 'wn', pawn: 'wp', check: 'bk' };
const STONE = '#c9cfe8',
  DEEP = '#a4add2';

// A round tower with a pointed roof, `h` high up to the roof.
function tower(k, g, rich, x, y, z, { r = 0.42, h = 1.3, roof = '#e8394f', flag = true } = {}) {
  k.drum(g, r, r * 1.08, h, STONE, x, y + h / 2, z, 26);
  k.drum(g, r * 1.2, r * 1.06, 0.18, DEEP, x, y + h, z, 26);
  k.cone(g, r * 1.32, r * 2.1, roof, x, y + h + r * 1.05 + 0.08, z, 26);
  k.ball(rich, r * 0.2, '#ffc52e', x, y + h + r * 2.2 + 0.08, z);
  if (!flag) return;
  k.box(g, 0.05, 0.42, 0.05, '#ffffff', x, y + h + r * 2.2 + 0.26, z, 0.01);
  k.box(g, 0.36, 0.2, 0.03, '#ffd23c', x + 0.2, y + h + r * 2.2 + 0.36, z, 0.015);
}
// Around the chess board: a wall of stone with battlements and a tower in each corner. Low in front, so nothing is hidden.
export function castleWall(k, g, rich) {
  const all = WIDE + FRAME * 2,
    edge = (WIDE + FRAME) / 2;
  slab(k, g, all, 0.72, STONE, 0, HIGH - 0.02, 0, { corner: 0.3, edge: 0.08 });
  slab(k, g, all + 0.22, 0.24, DEEP, 0, HIGH - 0.56, 0, { corner: 0.36, edge: 0.08 });
  slab(k, rich, all + 0.08, 0.07, '#ffbe2e', 0, HIGH - 0.44, 0, { corner: 0.34, edge: 0.03 });
  for (let i = 0; i < 8; i += 1) {
    const at = (i - 3.5) * 0.74;
    k.box(g, 0.4, 0.3, 0.3, STONE, at, HIGH + 0.1, -edge - 0.1, 0.05);
    for (const s of [-1, 1]) k.box(g, 0.24, 0.16, 0.4, STONE, s * (edge + 0.14), HIGH + 0.04, at, 0.04);
    k.box(g, 0.4, 0.1, 0.2, STONE, at, HIGH + 0.01, edge + 0.14, 0.03);
  }
  for (const s of [-1, 1]) {
    tower(k, g, rich, s * (edge + 0.06), HIGH - 0.6, -edge - 0.06, { r: 0.36, h: 1.15, roof: '#2b68f0' });
    tower(k, g, rich, s * (edge + 0.08), HIGH - 0.62, edge + 0.1, { r: 0.32, h: 0.78, roof: '#ffb020', flag: false });
  }
}
function castle(k, g, rich) {
  k.box(g, 2.1, 1.0, 1.3, STONE, 0, 0.5, 0, 0.06);
  for (let i = 0; i < 6; i += 1) k.box(g, 0.22, 0.2, 0.2, STONE, (i - 2.5) * 0.36, 1.08, 0.56, 0.03);
  k.box(g, 0.95, 1.1, 0.8, DEEP, 0, 1.4, -0.12, 0.06);
  for (const s of [-1, 1]) {
    tower(k, g, rich, s * 1.08, 0, 0.55, { r: 0.36, h: 1.45, roof: '#ff3d5e' });
    tower(k, g, rich, s * 0.92, 0, -0.55, { r: 0.3, h: 1.95, roof: '#2b68f0', flag: false });
  }
  tower(k, g, rich, 0, 1.9, -0.12, { r: 0.44, h: 0.62, roof: '#8b5cf6' });
  // The gate, windows and a golden star over the door.
  k.drum(g, 0.34, 0.34, 0.1, '#8a4b2a', 0, 0.5, 0.64, 26).rotation.x = Math.PI / 2;
  k.box(g, 0.68, 0.52, 0.1, '#8a4b2a', 0, 0.26, 0.64, 0.02);
  k.ball(rich, 0.05, '#ffc52e', 0.16, 0.42, 0.72);
  for (const s of [-1, 1]) k.egg(g, k.paint('#fff0b0', true), [s * 0.24, 1.55, 0.29], [0.17, 0.3, 0.05]);
  k.egg(g, k.paint('#fff0b0', true), [0, 2.25, 0.32], [0.16, 0.26, 0.05]);
}
function island(k, g, rich, id) {
  const [grass, tint] = TINTS[id],
    wide = id === 'castle' ? 1.72 : 1.12;
  k.drum(g, wide, wide * 0.97, 0.26, grass, 0, -0.13, 0, 44);
  k.drum(g, wide * 0.99, wide * 0.86, 0.2, '#d6a25e', 0, -0.35, 0, 40);
  k.drum(g, wide * 0.84, wide * 0.48, 0.42, '#b97f45', 0, -0.64, 0, 32);
  k.drum(g, wide * 0.46, wide * 0.12, 0.4, '#9d6635', 0, -1.02, 0, 24);
  if (id === 'castle') {
    castle(k, g, rich);
    return;
  }
  // The piece stands on a round step in the colour of its island.
  k.drum(g, 0.62, 0.66, 0.12, tint, 0, 0.05, 0, 40);
  k.hoop(rich, 0.6, 0.035, '#ffc52e', 0, 0.11, 0).rotation.x = Math.PI / 2;
  for (const [x, z, s] of [
    [-0.82, -0.42, 1],
    [0.84, -0.36, 0.8],
  ]) {
    k.drum(g, 0.05, 0.07, 0.24 * s, '#a86a3a', x, 0.1 * s, z, 10);
    k.ball(g, 0.24, '#3fae5b', x, 0.36 * s, z).scale.setScalar(s);
    k.ball(g, 0.18, '#58c472', x + 0.06, 0.56 * s, z + 0.03).scale.setScalar(s);
  }
  for (const [x, z] of [
    [-0.62, 0.66],
    [0.74, 0.5],
    [0.9, 0.12],
    [-0.92, 0.2],
  ]) {
    k.ball(g, 0.05, tint, x, 0.05, z);
    k.ball(g, 0.026, '#fff3a8', x, 0.09, z + 0.03);
  }
}

// Where the islands are: [x, height, z]. In one winding row on a long, low screen. On a wide one four in front from left to right, then back again behind them to
// the castle. Three by three on a tablet that stands up, two by two on a phone.
export function mapPlaces(n, shape) {
  const last = n - 1;
  if (shape === 'long') {
    const mid = (last * 1.85 + 1.2) / 2;
    return Array.from({ length: n }, (_, i) =>
      i === last ? [i * 1.85 + 0.75 - mid, 0.2, -0.6] : [i * 1.85 - mid, i % 2 ? 0.35 : -0.15, i % 2 ? -1.55 : 1.35],
    );
  }
  if (shape === 'wide') {
    const step = 2.95,
      front = [-1.5, -0.5, 0.5, 1.5].map((x, i) => [x * step, i % 2 ? 0.12 : -0.1, 2.35]);
    return Array.from({ length: n }, (_, i) => {
      if (i < 4) return front[i];
      if (i === last) return [last === 6 ? -2.9 : -4.35, 0.55, -2.2];
      return [(1.5 - (i - 4)) * step + 0.25, i % 2 ? 0.2 : 0.4, -1.5];
    });
  }
  if (shape === 'square') {
    return Array.from({ length: n }, (_, i) => {
      if (i === last) return [last === 6 ? 0 : 1.75, 0.8, -4.0];
      if (i === 6) return [-2.1, 0.5, -3.2];
      const row = Math.floor(i / 3),
        x = (i % 3) - 1;
      return [(row ? -x : x) * 2.85, row * 0.2, 3.2 - row * 3.1];
    });
  }
  return Array.from({ length: n }, (_, i) => {
    if (i === last) return [0, 0.9, -6.3 - (last > 6 ? 2.3 : 0)];
    const y = Math.floor(i / 2),
      side = (i % 2 ? 1 : -1) * (y % 2 ? -1 : 1);
    return [i === 6 ? 0 : side * 1.62, y * 0.12, 4.0 - y * 3.1];
  });
}

export function buildKingdom(stage, pieces, gold, ids) {
  const { k, solid, glow, scene, reduced } = stage,
    root = new Group(),
    path = new Group(),
    isles = ids.map((id, n) => {
      const g = new Group(),
        rich = new Group(),
        all = new Group();
      island(k, g, rich, id);
      all.add(bake(g, solid, glow), bake(rich, gold));
      const one = KIND[id] ? pieces.get(KIND[id]) : null;
      if (one) {
        one.scale.setScalar(1.42);
        one.position.y = 0.11;
        all.add(one);
      }
      // A small golden crown lies on the front edge of an island that he has finished. Above the piece it would hide the island behind.
      const crown = pieces.get('crown');
      crown.visible = false;
      crown.scale.setScalar(0.62);
      all.add(crown);
      root.add(all);
      return { id, all, one, crown, home: new Vector3(), n, joy: 0, top: id === 'castle' ? 3.6 : 2.15 };
    });
  root.add(path);
  scene.add(root);
  let grown = 1,
    want = 1,
    laid = null,
    shine = null;
  const pebble = bake(
    (() => {
      const g = new Group();
      k.drum(g, 0.13, 0.15, 0.08, '#ffc52e', 0, 0, 0, 18);
      return g;
    })(),
    gold,
  );
  function lay(next) {
    if (next === laid) return;
    laid = next;
    const places = mapPlaces(ids.length, laid);
    isles.forEach((one, i) => one.home.set(...places[i]));
    path.clear();
    for (let i = 1; i < isles.length; i += 1) {
      const a = isles[i - 1].home,
        b = isles[i].home,
        far = a.distanceTo(b),
        gap = isles[i].id === 'castle' ? 1.85 : 1.25,
        many = Math.max(1, Math.floor((far - 1.25 - gap) / 0.42) + 1);
      for (let n = 0; n < many; n += 1) {
        const t = (1.25 + (many === 1 ? (far - 1.25 - gap) / 2 : (n * (far - 1.25 - gap)) / (many - 1))) / far,
          stone = pebble.clone();
        stone.position.lerpVectors(a, b, t);
        stone.position.y += -0.1 - Math.sin(t * Math.PI) * 0.25;
        path.add(stone);
      }
    }
  }
  return {
    root,
    lay,
    appear(yes, quick = false) {
      want = yes ? 1 : 0;
      if (quick) grown = want;
    },
    // Which island shines, and which have a crown.
    mark(next, crowns) {
      shine = next;
      isles.forEach((one) => (one.crown.visible = crowns.includes(one.id)));
    },
    greet(id) {
      const one = isles.find((isle) => isle.id === id);
      if (one) one.joy = 1.2;
    },
    // Where the button of an island is: its middle, and how high it reaches.
    // `front` is how far before the middle.
    spot(id, up = 0.6, front = 0) {
      const { x, y, z } = isles.find((one) => one.id === id).home;
      return new Vector3(x, y + up, z + front);
    },
    points: () =>
      isles.flatMap(({ home, top, id }) => {
        const r = id === 'castle' ? 1.75 : 1.2;
        return [
          new Vector3(home.x - r, home.y, home.z),
          new Vector3(home.x + r, home.y, home.z),
          new Vector3(home.x, home.y + top, home.z),
          new Vector3(home.x, home.y - 0.4, home.z + r),
        ];
      }),
    tick(dt, clock) {
      if (grown !== want) grown = want > grown ? Math.min(want, grown + dt * 2) : Math.max(want, grown - dt * 3.4);
      root.visible = grown > 0.01;
      root.scale.setScalar(Math.max(0.01, smooth(grown)));
      if (!root.visible) return;
      isles.forEach((one) => {
        const still = reduced ? 0 : 1,
          on = one.id === shine;
        one.joy = Math.max(0, one.joy - dt);
        one.all.position.copy(one.home);
        one.all.position.y += Math.sin(clock * 0.9 + one.n * 1.3) * 0.07 * still;
        if (one.one) {
          const hop = on || one.joy > 0 ? Math.abs(Math.sin(clock * (one.joy > 0 ? 8 : 3.2))) * (one.joy > 0 ? 0.35 : 0.16) : 0;
          one.one.position.y = 0.11 + hop * still;
          one.one.rotation.y = Math.sin(clock * 0.8 + one.n) * 0.16 * still;
        } else if (on || one.joy > 0) one.all.scale.setScalar(1 + Math.sin(clock * 4) * 0.025 * still);
        one.crown.position.set(0, 0.08 + Math.sin(clock * 1.6 + one.n) * 0.04 * still, 1.12);
        one.crown.rotation.y = clock * 0.9 * still;
      });
    },
    dispose() {
      pebble.traverse((node) => node.userData.baked && node.geometry.dispose());
    },
  };
}
