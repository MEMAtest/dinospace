// Everything a child can put on a square of their own railway, built from the
// same toy kit as the engines. Each one fits inside a square two units wide and
// faces +z, towards whoever is looking.

import { ConeGeometry } from 'three';

const WALLS = ['#e8896b', '#5e93d6', '#f2c14e', '#6fbf8f', '#b48fe0', '#ff8fa8'];
const pick = (list, seed) => list[Math.floor(seed * 997) % list.length];

export function makeThingKit(k, { plant, landmark }) {
  const lit = k.paint('#ffe58a', true);
  // A flat slab, for lawns, pavements and water.
  const mat = (g, w, d, colour, y = 0.02, x = 0, z = 0) => k.pane(g, w, 0.04, d, colour, x, y, z);
  const disc = (g, r, colour, x, y, z, high = 0.04) => k.drum(g, r, r, high, colour, x, y, z, 10);
  // Flat faces, so that a roof still looks pointed from above.
  const roof = (g, size, high, colour, y, x = 0, z = 0) => {
    const shape = k.shape(`roof${size},${high}`, () => { const cone = new ConeGeometry(size, high, 4).toNonIndexed(); cone.computeVertexNormals(); return cone; });
    const r = k.put(g, shape, colour, x, y + high / 2, z); r.rotation.y = Math.PI / 4; return r;
  };
  const windows = (g, w, x, y, z) => { for (const side of [-1, 1]) k.pane(g, w, 0.22, 0.04, lit, x + side * w * 0.9, y, z); };
  const eye = (g, x, y, z, r = 0.07) => { k.ball(g, r, '#ffffff', x, y, z); k.ball(g, r * 0.55, '#24305c', x, y, z + r * 0.75); };
  const person = (g, x, z, colour) => { k.drum(g, 0.07, 0.1, 0.26, colour, x, 0.33, z, 8); k.ball(g, 0.09, '#ffd2a8', x, 0.55, z); };

  const make = {
    tower(g, land, seed) {
      const wall = pick(WALLS, seed), tall = 1.7 + (seed * 13 % 1) * 0.9;
      mat(g, 1.86, 1.86, '#c9ced8');
      k.box(g, 1.2, tall, 1.2, wall, 0, tall / 2, 0);
      for (let y = 0.5; y < tall - 0.2; y += 0.42) { k.pane(g, 1.23, 0.2, 0.92, lit, 0, y, 0); k.pane(g, 0.92, 0.2, 1.23, lit, 0, y, 0); }
      for (const x of [-0.2, 0.2]) { k.pane(g, 0.07, tall - 0.4, 1.25, wall, x, tall / 2 + 0.1, 0); k.pane(g, 1.25, tall - 0.4, 0.07, wall, 0, tall / 2 + 0.1, x); }
      k.box(g, 1.34, 0.12, 1.34, '#ffffff', 0, tall, 0);
      if (seed > 0.5) { k.drum(g, 0.24, 0.24, 0.3, '#a86a36', -0.2, tall + 0.25, -0.15, 10); k.cone(g, 0.3, 0.2, '#5d6478', -0.2, tall + 0.5, -0.15); } else { k.pane(g, 0.5, 0.22, 0.5, '#8d96ab', 0.2, tall + 0.15, -0.1); k.drum(g, 0.02, 0.02, 0.55, '#5d6478', -0.3, tall + 0.3, 0.2, 6); k.ball(g, 0.06, '#ff4f55', -0.3, tall + 0.6, 0.2); }
      k.pane(g, 0.34, 0.36, 0.05, '#2d3a5e', 0, 0.18, 0.61);
    },
    house(g, land, seed) {
      const wall = land === 'snow' ? pick(['#e5483f', '#3d8fe0', '#8a5a34'], seed) : pick(['#ffe3a3', '#ffd0c2', '#cfe8ff', '#e2f4c7'], seed);
      mat(g, 1.86, 1.86, land === 'snow' ? '#eef6ff' : land === 'city' ? '#8fcf6a' : '#9ed774');
      k.box(g, 1.25, 0.8, 1, wall, 0, 0.4, 0);
      roof(g, 1.06, 0.62, pick(['#e5483f', '#8a4bb8', '#2f7fc1', '#c96a2e'], seed), 0.8);
      if (land === 'snow') roof(g, 0.5, 0.3, '#ffffff', 1.17);
      k.box(g, 0.2, 0.46, 0.2, '#b5563f', 0.34, 1.22, -0.12);
      k.pane(g, 0.28, 0.46, 0.05, '#8a4b2d', 0, 0.23, 0.51);
      windows(g, 0.26, 0, 0.5, 0.51);
      k.pane(g, 0.04, 0.24, 0.3, lit, 0.63, 0.46, 0); k.pane(g, 0.04, 0.24, 0.3, lit, -0.63, 0.46, 0);
      for (const x of [-0.7, -0.42, 0.42, 0.7]) k.pane(g, 0.06, 0.2, 0.06, '#ffffff', x, 0.12, 0.84);
      for (const x of [-0.56, 0.56]) k.pane(g, 0.36, 0.05, 0.04, '#ffffff', x, 0.17, 0.84);
    },
    shop(g, land, seed) {
      const wall = pick(WALLS, seed), stripe = pick(['#e5483f', '#2f9bff', '#12a37f'], seed + 0.31);
      mat(g, 1.86, 1.86, '#c9ced8');
      k.box(g, 1.6, 0.95, 1.1, wall, 0, 0.48, -0.18);
      k.box(g, 1.7, 0.14, 1.2, '#ffffff', 0, 0.98, -0.18);
      k.pane(g, 0.7, 0.46, 0.05, lit, -0.33, 0.33, 0.38);
      k.pane(g, 0.34, 0.56, 0.05, '#2d3a5e', 0.45, 0.28, 0.38);
      for (let i = 0; i < 6; i += 1) { const a = k.pane(g, 0.27, 0.07, 0.48, i % 2 ? '#ffffff' : stripe, -0.675 + i * 0.27, 0.72, 0.56); a.rotation.x = 0.38; }
      // The sign on the roof says what is sold: an ice cream, an apple or bread.
      const what = Math.floor(seed * 30) % 3;
      if (what === 0) { k.cone(g, 0.19, 0.42, '#e9b266', 0, 1.27, -0.1).rotation.x = Math.PI; k.ball(g, 0.22, '#ff8fb8', 0, 1.54, -0.1); k.ball(g, 0.07, '#e53935', 0, 1.78, -0.1); }
      else if (what === 1) { k.ball(g, 0.3, '#e53935', 0, 1.34, -0.1); k.drum(g, 0.03, 0.03, 0.18, '#8a5a34', 0, 1.68, -0.1, 6); k.ball(g, 0.1, '#43a047', 0.12, 1.66, -0.1); }
      else { const loaf = k.ball(g, 0.3, '#e2a457', 0, 1.26, -0.1); loaf.scale.set(1.5, 0.85, 0.85); for (const x of [-0.2, 0, 0.2]) k.pane(g, 0.06, 0.04, 0.42, '#fbe0a8', x, 1.5, -0.1); }
      for (const [x, colour] of [[-0.6, '#ff8a3d'], [-0.38, '#e53935'], [-0.16, '#ffd23c']]) k.ball(g, 0.1, colour, x, 0.14, 0.66);
    },
    park(g, land, seed) {
      mat(g, 1.9, 1.9, '#7fd05c');
      mat(g, 0.34, 1.9, '#f0dcae', 0.035, 0.1);
      for (const [x, z, s] of [[-0.55, -0.5, 1], [0.62, -0.55, 0.8]]) { k.drum(g, 0.07, 0.09, 0.4 * s, '#9a6233', x, 0.2 * s, z, 8); k.ball(g, 0.34 * s, '#3fa544', x, 0.6 * s, z); k.ball(g, 0.22 * s, '#56bd52', x + 0.16, 0.52 * s, z + 0.12); }
      disc(g, 0.34, '#ffffff', -0.5, 0.07, 0.45, 0.12); disc(g, 0.26, '#45b9f2', -0.5, 0.14, 0.45); k.drum(g, 0.05, 0.05, 0.36, '#ffffff', -0.5, 0.3, 0.45, 8); k.ball(g, 0.11, '#9fdcff', -0.5, 0.52, 0.45);
      k.box(g, 0.56, 0.06, 0.2, '#c9763a', 0.56, 0.2, 0.3); k.box(g, 0.56, 0.18, 0.05, '#c9763a', 0.56, 0.35, 0.2);
      for (const x of [0.34, 0.78]) k.pane(g, 0.06, 0.18, 0.18, '#5a6478', x, 0.1, 0.3);
      for (let i = 0; i < 6; i += 1) k.ball(g, 0.065, pick(['#ff6f9f', '#ffd23c', '#b57bff'], i / 997), 0.4 + (i % 3) * 0.2, 0.08, 0.66 + (i % 2) * 0.16);
      if (seed > 0.45) person(g, 0.12, 0.05, '#e53935');
    },
    lights(g) {
      mat(g, 1.86, 1.86, '#c9ced8');
      for (let i = 0; i < 4; i += 1) mat(g, 1.3, 0.16, '#ffffff', 0.045, 0, 0.15 + i * 0.22);
      for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35]]) {
        k.drum(g, 0.06, 0.08, 1.1, '#48526b', x, 0.55, z, 8);
        k.box(g, 0.34, 0.82, 0.26, '#24305c', x, 1.45, z);
        for (const [y, colour] of [[1.71, '#ff3b4e'], [1.45, '#ffc928'], [1.19, '#2dff7a']]) k.ball(g, 0.105, k.paint(colour, true), x, y, z + 0.13);
      }
    },
    road(g, land, seed, { joins = 0, rails = false } = {}) {
      const ways = joins || 0b1010, ends = [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]];
      mat(g, 1.3, 1.3, '#5b6275', 0.012);
      ends.forEach(([x, z], side) => {
        if (!(ways & (1 << side))) return;
        mat(g, x ? 0.36 : 1.3, z ? 0.36 : 1.3, '#5b6275', 0.012, x * 1.65, z * 1.65);
        mat(g, x ? 0.34 : 0.08, z ? 0.34 : 0.08, '#ffffff', 0.02, x * 1.2, z * 1.2);
      });
      if (rails) for (const [x, z] of [[-0.82, -0.82], [0.82, 0.82]]) { k.drum(g, 0.05, 0.05, 0.7, '#ffffff', x, 0.35, z, 8); k.box(g, 0.32, 0.09, 0.07, '#e5483f', x, 0.66, z).rotation.z = 0.7; k.box(g, 0.32, 0.09, 0.07, '#ffffff', x, 0.66, z).rotation.z = -0.7; }
      else if (seed > 0.62) { const colour = pick(WALLS, seed); k.box(g, 0.62, 0.22, 0.38, colour, -0.05, 0.22, 0.24); k.box(g, 0.34, 0.2, 0.34, colour, -0.1, 0.42, 0.24); k.pane(g, 0.36, 0.11, 0.35, lit, -0.1, 0.43, 0.24); for (const x of [-0.24, 0.16]) for (const z of [0.05, 0.43]) k.ball(g, 0.09, '#2d3450', x, 0.1, z); }
    },
    tree(g, land, seed) {
      plant(land, g, land === 'candy' ? 0.45 + seed * 0.5 : land === 'beach' ? 0.45 + seed * 0.5 : land === 'dino' ? 0.6 + seed * 0.4 : seed);
      if (land === 'dino') for (let i = 0; i < 5; i += 1) k.cone(g, 0.09, 0.9, '#3f9b45', Math.cos(i * 1.3) * 0.3, 0.45, Math.sin(i * 1.3) * 0.3, 5).rotation.set(Math.sin(i * 1.3) * 0.5, 0, -Math.cos(i * 1.3) * 0.5);
    },
    flowers(g, land, seed) {
      mat(g, 1.7, 1.7, land === 'jungle' ? '#3f9b45' : '#7fd05c');
      for (let i = 0; i < 5; i += 1) {
        const a = i * 2.4 + seed * 6, r = 0.2 + (i % 2) * 0.34, x = Math.cos(a) * r, z = Math.sin(a) * r, petal = pick(['#ff6f9f', '#ffd23c', '#b57bff', '#ff8a3d', '#ffffff'], i / 997 + seed);
        k.drum(g, 0.025, 0.025, 0.36, '#2f8f3e', x, 0.18, z, 5);
        for (let p = 0; p < 4; p += 1) k.ball(g, 0.09, petal, x + Math.cos(p * 1.57) * 0.11, 0.38, z + Math.sin(p * 1.57) * 0.11);
        k.ball(g, 0.08, '#ffd23c', x, 0.42, z);
      }
    },
    mill(g) {
      mat(g, 1.86, 1.86, '#e4c768');
      k.drum(g, 0.34, 0.55, 1.45, '#fff3df', 0, 0.72, 0, 10); roof(g, 0.55, 0.45, '#c0473a', 1.45);
      k.pane(g, 0.26, 0.42, 0.05, '#8a4b2d', 0, 0.21, 0.52); k.ball(g, 0.1, lit, 0, 0.85, 0.42);
      for (let i = 0; i < 4; i += 1) { const a = i * Math.PI / 2 + 0.5, sail = k.pane(g, 0.24, 0.82, 0.04, '#ffffff', Math.sin(a) * 0.45, 1.3 + Math.cos(a) * 0.45, 0.5); sail.rotation.z = -a; }
      k.ball(g, 0.11, '#8a4b2d', 0, 1.3, 0.54);
    },
    sheep(g, land, seed) {
      mat(g, 1.86, 1.86, '#9ed774');
      for (const [x, z, s] of seed > 0.5 ? [[-0.3, 0.1, 1], [0.5, -0.4, 0.75]] : [[0.1, 0, 1.15]]) {
        for (const [dx, dy, dz, r] of [[0, 0, 0, 0.33], [-0.22, 0.05, 0.05, 0.26], [0.2, 0.02, -0.06, 0.25]]) k.ball(g, r * s, '#ffffff', x + dx * s, (0.45 + dy) * s, z + dz * s);
        k.ball(g, 0.2 * s, '#3b3346', x + 0.3 * s, 0.6 * s, z + 0.22 * s); eye(g, x + 0.26 * s, 0.66 * s, z + 0.38 * s, 0.05 * s); eye(g, x + 0.4 * s, 0.66 * s, z + 0.36 * s, 0.05 * s);
        for (const dx of [-0.2, 0.18]) k.drum(g, 0.05 * s, 0.05 * s, 0.3 * s, '#3b3346', x + dx * s, 0.15 * s, z, 6);
      }
    },
    volcano(g) {
      mat(g, 1.9, 1.9, '#c98f4e');
      k.drum(g, 0.3, 0.95, 1.35, '#8a5a3c', 0, 0.68, 0, 8); disc(g, 0.28, k.paint('#ff7a2f', true), 0, 1.37, 0, 0.06);
      for (const [a, long] of [[1.2, 0.6], [2.2, 0.85], [0.3, 0.45]]) { const flow = k.pane(g, 0.14, long, 0.05, k.paint('#ff8f2f', true), Math.cos(a) * 0.5, 1.25 - long / 2, Math.sin(a) * 0.5); flow.rotation.set(-Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45); }
      for (const [x, y, r] of [[0.05, 1.65, 0.2], [0.22, 1.92, 0.15]]) k.ball(g, r, '#e8e4ee', x, y, 0);
    },
    dinosaur(g, land, seed) {
      const skin = pick(['#6bbf59', '#5aa9e0', '#b98ae0'], seed);
      mat(g, 1.86, 1.86, '#b3cc62');
      const belly = k.ball(g, 0.45, skin, -0.1, 0.62, 0); belly.scale.set(1.3, 0.9, 0.9);
      for (let i = 0; i < 4; i += 1) k.ball(g, 0.2 - i * 0.015, skin, 0.36 + i * 0.09, 0.82 + i * 0.2, 0.05 * i);
      k.ball(g, 0.23, skin, 0.7, 1.62, 0.2); eye(g, 0.62, 1.7, 0.38, 0.07); eye(g, 0.82, 1.7, 0.36, 0.07);
      for (const x of [-0.45, 0.22]) for (const z of [-0.25, 0.25]) k.drum(g, 0.11, 0.13, 0.42, skin, x, 0.21, z, 8);
      for (let i = 0; i < 4; i += 1) k.ball(g, 0.18 - i * 0.035, skin, -0.68 - i * 0.09, 0.55 - i * 0.1, 0);
      for (let i = 0; i < 4; i += 1) k.cone(g, 0.11, 0.24, '#ffb13d', -0.45 + i * 0.24, 1.08 - Math.abs(i - 1.5) * 0.06, 0, 4);
    },
    rocks(g, land, seed) { for (const [x, z, r, colour] of [[-0.2, 0, 0.55, '#c98a5b'], [0.45, 0.25, 0.32, '#dda376'], [0.3, -0.45, 0.26, '#b97a4d']]) k.rock(g, r, colour, x, r * 0.55, z).rotation.y = seed * 6; },
    eggs(g) {
      mat(g, 1.6, 1.6, '#d8a869');
      for (let i = 0; i < 12; i += 1) { const stick = k.drum(g, 0.06, 0.06, 0.55, '#9a6233', Math.cos(i * 0.524) * 0.62, 0.1, Math.sin(i * 0.524) * 0.62, 5); stick.rotation.set(Math.PI / 2, 0, -i * 0.524); }
      for (const [x, z, colour] of [[-0.25, 0.08, '#fff7e2'], [0.25, 0.15, '#cfeeff'], [0.02, -0.25, '#ffe1ee']]) { const egg = k.ball(g, 0.23, colour, x, 0.3, z); egg.scale.y = 1.35; k.ball(g, 0.05, '#7ab85a', x - 0.05, 0.42, z + 0.2); }
    },
    igloo(g) {
      mat(g, 1.86, 1.86, '#eef6ff');
      const dome = k.ball(g, 0.75, '#cfe6ff', 0, 0, -0.05); dome.scale.y = 0.95;
      for (const [r, y] of [[0.74, 0.14], [0.66, 0.37], [0.48, 0.55]]) k.hoop(g, r, 0.022, '#5f93cf', 0, y, -0.05).rotation.x = Math.PI / 2;
      const door = k.drum(g, 0.33, 0.33, 0.45, '#a9cbee', 0, 0.02, 0.7, 10); door.rotation.x = Math.PI / 2;
      disc(g, 0.22, '#3c4d86', 0, 0.02, 0.93).rotation.x = Math.PI / 2;
    },
    snowman(g) { disc(g, 0.62, '#9fc3ea', 0, 0.02, 0); landmark('snow', g); },
    penguin(g, land, seed) {
      mat(g, 1.86, 1.86, '#eef6ff'); disc(g, 0.6, '#9fd3f5', 0.1, 0.05, 0.1);
      for (const [x, z, s] of seed > 0.4 ? [[-0.3, 0, 1], [0.45, 0.3, 0.7]] : [[0, 0, 1.15]]) {
        const body = k.ball(g, 0.32 * s, '#2d3450', x, 0.48 * s, z); body.scale.y = 1.35;
        const tum = k.ball(g, 0.24 * s, '#ffffff', x, 0.43 * s, z + 0.14 * s); tum.scale.y = 1.3;
        k.ball(g, 0.24 * s, '#2d3450', x, 0.98 * s, z); eye(g, x - 0.09 * s, 1.03 * s, z + 0.18 * s, 0.06 * s); eye(g, x + 0.09 * s, 1.03 * s, z + 0.18 * s, 0.06 * s);
        k.cone(g, 0.07 * s, 0.18 * s, '#ff9f3d', x, 0.93 * s, z + 0.28 * s).rotation.x = Math.PI / 2;
        for (const side of [-1, 1]) k.ball(g, 0.1 * s, '#ff9f3d', x + side * 0.13 * s, 0.06, z + 0.12 * s);
      }
    },
    umbrella(g, land, seed) {
      const colour = pick(['#ff5d7a', '#2f9bff', '#ffc928'], seed);
      k.drum(g, 0.035, 0.035, 1.3, '#ffffff', 0, 0.65, 0, 8); k.cone(g, 0.85, 0.34, colour, 0, 1.35, 0); k.cone(g, 0.5, 0.25, '#ffffff', 0, 1.45, 0); k.ball(g, 0.08, colour, 0, 1.62, 0);
      mat(g, 0.5, 1, '#4fc3ff', 0.03, -0.45, 0.25); mat(g, 0.5, 1, '#ff8fb8', 0.03, 0.45, 0.15); k.ball(g, 0.18, '#ffffff', 0.5, 0.2, 0.75); k.ball(g, 0.1, '#e53935', 0.55, 0.28, 0.88);
    },
    castle(g) {
      k.box(g, 1.2, 0.4, 1.2, '#f0c878', 0, 0.2, 0); k.box(g, 0.7, 0.45, 0.7, '#f5d38c', 0, 0.6, 0);
      for (const x of [-0.58, 0.58]) for (const z of [-0.58, 0.58]) { k.drum(g, 0.2, 0.23, 0.75, '#f5d38c', x, 0.38, z, 9); k.cone(g, 0.24, 0.32, '#ff5d7a', x, 0.91, z); }
      k.drum(g, 0.02, 0.02, 0.6, '#8a5426', 0, 1.1, 0, 5); k.pane(g, 0.34, 0.22, 0.03, '#2f9bff', 0.17, 1.28, 0); k.pane(g, 0.24, 0.26, 0.05, '#8a5426', 0, 0.13, 0.61);
    },
    hut(g, land) {
      mat(g, 1.8, 1.8, land === 'jungle' ? '#5ea04c' : '#ffe8b1');
      for (const x of [-0.45, 0.45]) for (const z of [-0.35, 0.35]) k.drum(g, 0.06, 0.06, 0.4, '#8a5426', x, 0.2, z, 6);
      k.box(g, 1.15, 0.65, 0.95, land === 'jungle' ? '#c49a5a' : '#6fd3e0', 0, 0.72, 0);
      roof(g, 1.05, 0.6, land === 'jungle' ? '#d9b04c' : '#ff7a3d', 1.04);
      k.pane(g, 0.3, 0.44, 0.05, '#5d3a22', -0.18, 0.62, 0.48); k.pane(g, 0.26, 0.24, 0.05, lit, 0.28, 0.76, 0.48);
      if (land !== 'jungle') { const board = k.ball(g, 0.14, '#ff5d7a', 0.72, 0.55, 0.35); board.scale.set(0.7, 4, 0.35); }
    },
    boat(g, land, seed) {
      disc(g, 0.92, '#2cc3dd', 0, 0.025, 0, 0.05);
      const hull = k.ball(g, 0.4, pick(['#e53935', '#2f7fc1', '#8a5426'], seed), 0, 0.2, 0); hull.scale.set(1.7, 0.6, 0.85);
      k.box(g, 1, 0.08, 0.45, '#f5d38c', 0, 0.36, 0); k.drum(g, 0.03, 0.03, 1.05, '#8a5426', 0, 0.9, 0, 6);
      const sail = k.cone(g, 0.45, 0.8, '#ffffff', 0.18, 0.95, 0, 3); sail.scale.z = 0.15; k.pane(g, 0.26, 0.15, 0.03, '#ff5d7a', -0.14, 1.38, 0);
    },
    temple(g) { landmark('jungle', g); },
    tiger(g) {
      mat(g, 1.86, 1.86, '#5ea04c');
      const body = k.ball(g, 0.36, '#ff9a2e', -0.1, 0.5, 0); body.scale.set(1.5, 0.95, 0.95);
      for (const x of [-0.4, -0.15, 0.1]) k.hoop(g, 0.345, 0.03, '#3b2a1a', x, 0.5, 0).rotation.y = Math.PI / 2;
      k.ball(g, 0.32, '#ff9a2e', 0.42, 0.8, 0.12); k.ball(g, 0.16, '#fff3df', 0.45, 0.72, 0.38); k.ball(g, 0.05, '#3b2a1a', 0.45, 0.76, 0.53);
      for (const x of [0.3, 0.58]) eye(g, x, 0.9, 0.36, 0.065);
      for (const x of [0.2, 0.66]) { k.ball(g, 0.11, '#ff9a2e', x, 1.1, 0.1); k.ball(g, 0.055, '#3b2a1a', x, 1.11, 0.19); }
      for (const x of [-0.45, 0.25]) for (const z of [-0.2, 0.2]) k.drum(g, 0.09, 0.11, 0.3, '#ff9a2e', x, 0.15, z, 8);
      for (let i = 0; i < 4; i += 1) k.ball(g, 0.09, i % 2 ? '#3b2a1a' : '#ff9a2e', -0.66 - i * 0.07, 0.55 + i * 0.14, 0);
    },
    crater(g) { const rim = k.hoop(g, 0.62, 0.17, '#d2d2e2', 0, 0.04, 0); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.7; disc(g, 0.55, '#77778f', 0, 0.02, 0); for (const [x, z, r] of [[-0.15, 0.1, 0.14], [0.22, -0.15, 0.09]]) disc(g, r, '#5d5d78', x, 0.05, z, 0.02); k.rock(g, 0.14, '#a3a3bd', 0.72, 0.12, 0.45); },
    dome(g) {
      disc(g, 0.9, '#5d6288', 0, 0.04, 0, 0.08);
      k.ball(g, 0.68, '#bfe6ff', 0, 0.06, 0).scale.y = 0.95; k.hoop(g, 0.68, 0.07, '#ffffff', 0, 0.12, 0).rotation.x = Math.PI / 2; k.hoop(g, 0.69, 0.025, '#ffffff', 0, 0.08, 0);
      for (let i = 0; i < 6; i += 1) k.ball(g, 0.11, lit, Math.cos(i * 1.05) * 0.56, 0.42, Math.sin(i * 1.05) * 0.56);
      k.drum(g, 0.02, 0.02, 0.4, '#ffffff', 0, 0.9, 0, 5); k.ball(g, 0.07, k.paint('#ff4f6d', true), 0, 1.12, 0);
    },
    rocket(g) {
      disc(g, 0.85, '#5d6288', 0, 0.06, 0, 0.12); k.drum(g, 0.32, 0.38, 1.3, '#ffffff', 0, 0.98, 0, 10); k.cone(g, 0.32, 0.65, '#ff4f6d', 0, 1.95, 0); k.drum(g, 0.2, 0.3, 0.24, '#39425f', 0, 0.24, 0, 10);
      for (let i = 0; i < 3; i += 1) { const a = i * 2.09 + 0.5, fin = k.cone(g, 0.22, 0.65, '#ff4f6d', Math.cos(a) * 0.38, 0.5, Math.sin(a) * 0.38, 4); fin.scale.z = 0.4; fin.rotation.y = -a; }
      k.ball(g, 0.15, lit, 0, 1.2, 0.27); k.hoop(g, 0.16, 0.035, '#39425f', 0, 1.2, 0.36);
    },
    crystal(g, land, seed) { for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + seed * 6, c = k.cone(g, 0.2, 1.15 - i * 0.14, k.paint(['#8ef0ff', '#c9a2ff', '#8effc7'][i % 3], true), Math.cos(a) * 0.3 * (i > 0), 0.5 - i * 0.04, Math.sin(a) * 0.3 * (i > 0), 5); if (i) c.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); } disc(g, 0.6, '#77778f', 0, 0.03, 0, 0.06); },
    rover(g) {
      k.box(g, 1.1, 0.24, 0.6, '#f2f4fb', 0, 0.38, 0); k.box(g, 0.46, 0.2, 0.46, '#ffc928', -0.2, 0.6, 0); k.drum(g, 0.03, 0.03, 0.5, '#5d6288', 0.32, 0.75, 0, 6); k.ball(g, 0.16, '#f2f4fb', 0.32, 1.06, 0); eye(g, 0.27, 1.09, 0.13, 0.055); eye(g, 0.4, 1.09, 0.13, 0.055);
      for (const x of [-0.42, 0, 0.42]) for (const z of [-0.36, 0.36]) { k.drum(g, 0.17, 0.17, 0.14, '#39425f', x, 0.17, z, 9).rotation.x = Math.PI / 2; k.ball(g, 0.07, '#c9d2ea', x, 0.17, z * 1.2); }
    },
    gumdrops(g, land, seed) { for (const [x, z, r] of [[-0.25, -0.1, 0.48], [0.45, 0.2, 0.34], [-0.15, 0.55, 0.26]]) { const colour = pick(['#ff5d8f', '#5fd08a', '#ffc928', '#9a6bff', '#4fc3ff'], seed + r); k.ball(g, r, colour, x, r * 0.55, z).scale.y = 1.2; for (let i = 0; i < 5; i += 1) k.ball(g, 0.04, '#ffffff', x + Math.cos(i * 2.4) * r * 0.75, r * (0.9 + (i % 3) * 0.14), z + Math.sin(i * 2.4) * r * 0.75); } },
    gingerbread(g) {
      mat(g, 1.86, 1.86, '#ffd9ea');
      k.box(g, 1.2, 0.8, 0.95, '#c47a3d', 0, 0.4, 0); roof(g, 1.05, 0.7, '#8a4b2d', 0.8); roof(g, 0.45, 0.3, '#ffffff', 1.23); k.ball(g, 0.11, '#e53935', 0, 1.6, 0);
      k.pane(g, 0.28, 0.46, 0.05, '#ff5d8f', 0, 0.23, 0.49); windows(g, 0.24, 0, 0.5, 0.49);
      for (let i = 0; i < 7; i += 1) k.ball(g, 0.075, pick(['#ff5d8f', '#4fc3ff', '#ffc928', '#5fd08a'], i / 997), -0.6 + i * 0.2, 0.82, 0.52);
    },
    icecream(g, land, seed) {
      mat(g, 1.6, 1.6, '#ffd9ea'); k.cone(g, 0.42, 0.95, '#e9b266', 0, 0.48, 0).rotation.x = Math.PI;
      k.ball(g, 0.45, pick(['#ff8fb8', '#8ee0c4', '#c9a2ff'], seed), 0, 1.1, 0); k.ball(g, 0.34, '#fff3c4', 0, 1.55, 0); k.ball(g, 0.12, '#e53935', 0, 1.94, 0);
    },
    cane(g) {
      for (const [x, turn] of [[-0.4, 0], [0.4, Math.PI]]) {
        for (let i = 0; i < 6; i += 1) k.drum(g, 0.11, 0.11, 0.24, i % 2 ? '#ffffff' : '#e53945', x, 0.12 + i * 0.23, 0, 9);
        for (let i = 1; i < 5; i += 1) { const a = i / 4 * Math.PI, bend = Math.cos(turn); k.ball(g, 0.115, i % 2 ? '#e53945' : '#ffffff', x + bend * (0.24 - Math.cos(a) * 0.24), 1.38 + Math.sin(a) * 0.24, 0); }
      }
    },
    barn(g) {
      mat(g, 1.86, 1.86, '#e4c768');
      k.box(g, 1.3, 0.85, 1.05, '#d9443c', 0, 0.43, 0); roof(g, 1.08, 0.6, '#7a2f2a', 0.85);
      k.pane(g, 0.56, 0.58, 0.05, '#ffffff', 0, 0.29, 0.53); k.pane(g, 0.46, 0.5, 0.06, '#8a3a2c', 0, 0.26, 0.54);
      for (const turn of [0.78, -0.78]) k.pane(g, 0.66, 0.06, 0.06, '#ffffff', 0, 0.26, 0.56).rotation.z = turn;
      for (const [x, z] of [[0.75, 0.55], [-0.74, 0.62]]) k.drum(g, 0.17, 0.17, 0.26, '#ffd23c', x, 0.17, z, 9).rotation.z = Math.PI / 2;
    },
    lighthouse(g) {
      mat(g, 1.86, 1.86, '#ffe8b1'); k.rock(g, 0.5, '#a9a4b8', 0, 0.12, 0).scale.y = 0.45;
      for (let i = 0; i < 5; i += 1) k.drum(g, 0.36 - i * 0.035 - 0.035, 0.36 - i * 0.035, 0.36, i % 2 ? '#e5483f' : '#ffffff', 0, 0.42 + i * 0.36, 0, 10);
      k.drum(g, 0.27, 0.27, 0.07, '#39425f', 0, 2.04, 0, 10); k.drum(g, 0.17, 0.17, 0.3, lit, 0, 2.22, 0, 10); roof(g, 0.3, 0.26, '#e5483f', 2.37);
    },
    monkey(g) {
      mat(g, 1.86, 1.86, '#5ea04c');
      const body = k.ball(g, 0.3, '#9a6233', 0, 0.46, 0); body.scale.y = 1.15; k.ball(g, 0.18, '#f2cf98', 0, 0.43, 0.2);
      k.ball(g, 0.29, '#9a6233', 0, 1.02, 0.04); k.ball(g, 0.19, '#f2cf98', 0, 0.98, 0.21);
      for (const side of [-1, 1]) { k.ball(g, 0.13, '#9a6233', side * 0.3, 1.1, 0); k.ball(g, 0.07, '#f2cf98', side * 0.31, 1.1, 0.09); eye(g, side * 0.1, 1.08, 0.33, 0.06); k.drum(g, 0.07, 0.07, 0.42, '#9a6233', side * 0.32, 0.55, 0.06, 6).rotation.z = side * 0.7; k.ball(g, 0.11, '#9a6233', side * 0.2, 0.12, 0.12); }
      for (let i = 0; i < 6; i += 1) k.ball(g, 0.065, '#9a6233', 0.3 + Math.sin(i * 0.7) * 0.22, 0.3 + i * 0.11, -0.2);
      k.ball(g, 0.13, '#ffd23c', -0.55, 0.14, 0.45).scale.set(1.8, 0.6, 0.6);
    },
    alien(g) {
      disc(g, 0.7, '#5d6288', 0, 0.04, 0, 0.08);
      const body = k.ball(g, 0.3, '#7ee081', 0, 0.45, 0); body.scale.y = 1.15;
      k.ball(g, 0.36, '#7ee081', 0, 1.02, 0); eye(g, 0, 1.08, 0.3, 0.15);
      for (const side of [-1, 1]) { k.drum(g, 0.025, 0.025, 0.34, '#7ee081', side * 0.18, 1.42, 0, 5).rotation.z = -side * 0.4; k.ball(g, 0.08, k.paint('#ffd23c', true), side * 0.26, 1.6, 0); k.drum(g, 0.06, 0.06, 0.36, '#7ee081', side * 0.33, 0.55, 0, 6).rotation.z = side * 0.9; k.ball(g, 0.1, '#7ee081', side * 0.14, 0.14, 0.08); }
    },
    // A road over the rails, which run along x. The barriers move, so they are
    // drawn apart from the square.
    crossing(g) {
      mat(g, 1.2, 2, '#5b6275', 0.03);
      // The road carries on over the sleepers, level with the rails.
      mat(g, 1.2, 0.48, '#5b6275', 0.125); for (const z of [-0.45, 0.45]) mat(g, 1.2, 0.18, '#5b6275', 0.1, 0, z);
      for (const z of [-0.84, -0.56, 0.56, 0.84]) mat(g, 0.1, 0.16, '#ffffff', 0.056, 0, z);
      for (const z of [-0.72, 0.72]) { const x = -Math.sign(z) * 0.68; k.drum(g, 0.07, 0.09, 0.62, '#48526b', x, 0.31, z, 8); k.box(g, 0.2, 0.46, 0.14, '#24305c', x, 0.86, z); }
    },
    // A platform on the side of the rails which faces +z, with people waiting.
    station(g, land, seed, { empty = false } = {}) {
      const colour = pick(['#ff4f6d', '#2f9bff', '#f5a300', '#8e44ad'], seed);
      k.box(g, 1.8, 0.2, 0.55, '#f4ecdd', 0, 0.1, 0); k.pane(g, 1.82, 0.06, 0.1, colour, 0, 0.19, -0.24);
      // Out on the board, a small shelter leaves room to see who is waiting.
      const [wide, middle, posts] = empty ? [0.62, -0.62, [-0.84, -0.4]] : [1.85, 0, [-0.72, 0.72]];
      for (const x of posts) k.drum(g, 0.04, 0.04, 1.2, '#ffffff', x, 0.75, 0.08, 8);
      k.box(g, wide, 0.1, 0.55, colour, middle, 1.38, 0.06); k.box(g, wide * 0.75, 0.09, 0.3, '#ffffff', middle, 1.46, 0.06);
      if (empty) return;
      k.box(g, 0.34, 0.34, 0.08, '#ffffff', 0, 1.7, 0.1); disc(g, 0.11, colour, 0, 1.7, 0.15).rotation.x = Math.PI / 2;
      person(g, -0.35, 0.05, '#2f9bff'); person(g, 0.05, 0.1, '#e53935'); person(g, 0.42, 0.02, '#43a047');
    },
  };
  // Small creatures and ornaments are drawn larger, to be seen from above.
  const LARGER = { monkey: 1.2, alien: 1.15, sheep: 1.35, penguin: 1.4, tiger: 1.35, dinosaur: 1.15, snowman: 1.3, igloo: 1.15, rocks: 1.2, eggs: 1.2, volcano: 1.15, flowers: 1.1, crystal: 1.15, rover: 1.25, umbrella: 1.15, boat: 1.1, tree: 1.2 };
  return (kind, land, group, seed, how) => {
    make[kind]?.(group, land, seed, how);
    group.scale.multiplyScalar(LARGER[kind] ?? 1);
    return group;
  };
}
