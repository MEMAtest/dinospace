// The town he drives through, seen from above and behind. `D`: from crossing to crossing.
export const D = 11;
export const ROAD = 3.6;
const WALL = ['#ffd9a8', '#ffc0b8', '#bfe3ff', '#d9ccff', '#c9f0c8', '#fff0b0'],
  ROOF = ['#e2574c', '#d9772b', '#3d7bd9', '#7b57c9', '#2f9e6b'];

const tree = (k, g, x, z, s = 1) => {
  k.drum(g, 0.14 * s, 0.18 * s, 0.7 * s, '#7a5237', x, 0.35 * s, z, 8);
  k.ball(g, 0.62 * s, '#3fae62', x, 1.1 * s, z);
};
// Low houses, so that the way ahead can always be seen.
const house = (k, g, x, z, n) => {
  const w = 1.7 + (n % 3) * 0.25,
    h = 1.15 + (n % 4) * 0.22;
  k.box(g, w, h, w, WALL[n % WALL.length], x, h / 2, z, 0.08);
  k.cone(g, w * 0.86, 0.85, ROOF[n % ROOF.length], x, h + 0.42, z, 4).rotation.y = Math.PI / 4;
  for (const s of [-1, 1]) {
    k.box(g, 0.34, 0.36, 0.06, '#fff8dc', x + s * w * 0.24, h * 0.6, z + w / 2, 0.02);
    k.box(g, 0.34, 0.36, 0.06, '#fff8dc', x + s * w * 0.24, h * 0.6, z - w / 2, 0.02);
  }
};
// `n`: so many streets to each side.
export const town = (n) => (k, g) => {
  const long = (n * 2 + 2) * D;
  k.box(g, long, 0.4, long, '#8ed67f', 0, -0.24, 0, 0.02);
  for (let i = -n; i <= n; i += 1) {
    k.box(g, ROAD, 0.05, long, '#6d7690', i * D, -0.02, 0, 0.01);
    k.box(g, long, 0.05, ROAD, '#6d7690', 0, -0.015, i * D, 0.01);
    for (let j = -n; j < n; j += 1)
      for (const t of [0.34, 0.5, 0.66]) {
        k.box(g, 0.16, 0.03, 0.8, '#ffffff', i * D, 0.02, (j + t) * D, 0.01);
        k.box(g, 0.8, 0.03, 0.16, '#ffffff', (j + t) * D, 0.025, i * D, 0.01);
      }
  }
  for (let i = -n; i < n; i += 1)
    for (let j = -n; j < n; j += 1) {
      const x = (i + 0.5) * D,
        z = (j + 0.5) * D,
        m = Math.abs(i * 7 + j * 13);
      k.box(g, D - ROAD - 0.5, 0.12, D - ROAD - 0.5, '#a6e394', x, 0.02, z, 0.05);
      house(k, g, x - 1.7, z - 1.7, m);
      house(k, g, x + 1.7, z + 1.7, m + 2);
      if (m % 3) house(k, g, x + 1.7, z - 1.7, m + 4);
      else tree(k, g, x + 1.7, z - 1.7, 1.2);
      tree(k, g, x - 1.8, z + 1.6);
      tree(k, g, x - 0.7, z + 2.3, 0.7);
    }
};

const window2 = (k, g, x, y, z) => k.box(g, 0.5, 0.5, 0.06, k.paint('#c4ecff', true), x, y, z, 0.03);
// Where he is driving to. Each is about 4 wide, stands on y = 0 and looks towards +z.
const PLACE = {
  Haus(k, g) {
    k.box(g, 2.8, 2, 2, '#ffe2b0', 0, 1, 0, 0.1);
    k.cone(g, 2.35, 1.4, '#e2463f', 0, 2.65, 0, 4).rotation.y = Math.PI / 4;
    k.box(g, 0.6, 1.1, 0.08, '#8a5a34', 0, 0.55, 1.02, 0.04);
    for (const s of [-1, 1]) window2(k, g, s * 0.92, 1.15, 1.02);
    k.box(g, 0.4, 0.9, 0.4, '#c4574c', 0.9, 2.9, 0, 0.04);
  },
  Park(k, g) {
    k.drum(g, 2.2, 2.2, 0.12, '#7fd08a', 0, 0.06, 0, 34);
    k.drum(g, 1.05, 1.15, 0.4, '#dfe6f0', 0, 0.26, 0, 30);
    k.drum(g, 0.9, 0.9, 0.06, k.paint('#6fd0ff', true), 0, 0.46, 0, 30);
    k.drum(g, 0.12, 0.2, 1, '#dfe6f0', 0, 0.9, 0, 14);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      k.limb(g, k.paint('#bfeaff', true), [0, 1.4, 0], [Math.cos(a) * 0.62, 0.7, Math.sin(a) * 0.62], 0.06);
    }
    for (const [x, z] of [[-1.8, -0.7], [1.8, -0.7], [0, -1.8]]) tree(k, g, x, z, 1.5); // prettier-ignore
    k.box(g, 1.1, 0.14, 0.4, '#b9783c', 0, 0.42, 1.65, 0.04);
  },
  Zoo(k, g) {
    for (const s of [-1, 1]) k.box(g, 0.6, 2.6, 0.7, '#d9a45a', s * 1.6, 1.3, 0, 0.1);
    k.box(g, 4.2, 0.8, 0.6, '#2f9e6b', 0, 2.75, 0, 0.14);
    // A giraffe looks over the gate.
    k.limb(g, '#ffce57', [0.2, 1, -0.9], [0.2, 4.1, -0.5], 0.24);
    k.egg(g, '#ffce57', [0.2, 4.3, -0.25], [0.62, 0.56, 0.95]);
    k.egg(g, '#fff0cc', [0.2, 4.18, 0.2], [0.46, 0.36, 0.42]);
    for (const [y, x] of [[2.2, 0.36], [2.8, 0.05], [3.4, 0.36]]) k.ball(g, 0.13, '#c98122', x, y, -0.45); // prettier-ignore
    for (const s of [-1, 1]) {
      k.ball(g, 0.09, '#24305c', 0.2 + s * 0.22, 4.44, 0.1);
      k.limb(g, '#c98122', [0.2 + s * 0.14, 4.5, -0.3], [0.2 + s * 0.16, 4.86, -0.3], 0.05);
    }
    for (let i = -2; i <= 2; i += 1) k.box(g, 0.1, 1.5, 0.1, '#8a5a34', i * 0.5, 0.75, 0, 0.03);
  },
  Schule(k, g) {
    k.box(g, 4, 1.9, 1.8, '#ff9f6b', 0, 0.95, 0, 0.08);
    k.box(g, 1.3, 3, 2, '#ffb98f', 0, 1.5, 0.05, 0.08);
    k.cone(g, 1.1, 0.8, '#3d7bd9', 0, 3.4, 0.05, 4).rotation.y = Math.PI / 4;
    k.drum(g, 0.36, 0.36, 0.08, '#ffffff', 0, 2.4, 1.08, 24).rotation.x = Math.PI / 2;
    k.box(g, 0.05, 0.26, 0.05, '#24305c', 0, 2.5, 1.14, 0.01);
    k.box(g, 0.2, 0.05, 0.05, '#24305c', 0.08, 2.4, 1.14, 0.01);
    k.box(g, 0.7, 1.1, 0.08, '#7a4a2c', 0, 0.55, 1.08, 0.04);
    for (const x of [-1.5, -0.95, 0.95, 1.5]) window2(k, g, x, 1.1, 0.92);
  },
  Strand(k, g) {
    k.drum(g, 2.4, 2.5, 0.14, '#ffe2a0', 0, 0.07, 0, 34);
    k.egg(g, k.paint('#5cc8ff', true), [0, 0.12, -1.3], [4.4, 0.16, 1.8]);
    k.limb(g, '#ffffff', [-0.6, 0.1, 0.4], [-0.4, 2.4, 0.2], 0.06);
    k.cone(g, 1.35, 0.7, '#ff5a6e', -0.4, 2.5, 0.2, 10);
    k.limb(g, '#a9713d', [1.4, 0, -0.2], [1.15, 2.7, -0.3], 0.14);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      k.limb(g, '#2f9e6b', [1.15, 2.7, -0.3], [1.15 + Math.cos(a) * 1.1, 2.3, -0.3 + Math.sin(a) * 1.1], 0.13);
    }
    k.ball(g, 0.34, '#ffcf2e', 0.5, 0.45, 1.3);
  },
  Wald(k, g) {
    k.drum(g, 2.4, 2.4, 0.1, '#5fae62', 0, 0.05, 0, 34);
    for (const [x, z, s] of [
      [-1.5, -0.6, 1],
      [-0.5, 0.3, 1.25],
      [0.6, -0.7, 1.4],
      [1.5, 0.2, 1.05],
      [0.3, 1.2, 0.8],
    ]) {
      // prettier-ignore
      k.drum(g, 0.16 * s, 0.2 * s, 0.7, '#7a5237', x, 0.35, z, 10);
      for (let i = 0; i < 3; i += 1)
        k.cone(g, (0.95 - i * 0.22) * s, 1.1 * s, ['#2f8f55', '#37a262', '#43b56f'][i], x, (1.1 + i * 0.68) * s, z, 14);
    }
  },
  Bahnhof(k, g) {
    k.box(g, 4.2, 1.8, 1.6, '#c9d6ee', 0, 0.9, -0.5, 0.08);
    k.box(g, 4.6, 0.24, 2.2, '#5b6fa8', 0, 1.95, -0.3, 0.06);
    k.box(g, 1.2, 1, 1.6, '#dfe8fa', 0, 2.4, -0.5, 0.08);
    k.drum(g, 0.36, 0.36, 0.08, '#ffffff', 0, 2.5, 0.34, 24).rotation.x = Math.PI / 2;
    k.box(g, 0.05, 0.26, 0.05, '#24305c', 0, 2.6, 0.4, 0.01);
    for (const x of [-1.4, 1.4]) window2(k, g, x, 1, 0.32);
    // The train waits in front.
    k.box(g, 1.5, 0.8, 0.8, '#ef3b45', 0.6, 0.62, 1.1, 0.16);
    k.box(g, 1.3, 0.7, 0.8, '#ffcf2e', -1, 0.57, 1.1, 0.1);
    k.drum(g, 0.13, 0.17, 0.4, '#24305c', 1, 1.18, 1.1, 14);
    for (const x of [-1.4, -0.6, 0.2, 1]) k.drum(g, 0.2, 0.2, 0.1, '#24305c', x, 0.2, 1.54, 16).rotation.x = Math.PI / 2;
  },
  Feuerwehr(k, g) {
    k.box(g, 3.9, 2.1, 1.8, '#e2463f', 0, 1.05, -0.4, 0.08);
    k.box(g, 0.9, 3.4, 0.9, '#c93a35', 1.5, 1.7, -0.7, 0.08);
    k.cone(g, 0.75, 0.6, '#ffffff', 1.5, 3.7, -0.7, 4).rotation.y = Math.PI / 4;
    for (const x of [-1.05, 0.35]) {
      k.box(g, 1.2, 1.4, 0.08, '#ffffff', x, 0.72, 0.52, 0.04);
      for (const y of [0.4, 0.75, 1.1]) k.box(g, 1.1, 0.05, 0.1, '#c9d6ee', x, y, 0.54, 0.01);
    }
    k.ball(g, 0.2, k.paint('#5cc8ff', true), -0.35, 2.25, 0.3);
    // The fire engine is out already.
    k.box(g, 1.9, 0.7, 0.8, '#ff5a4d', -0.5, 0.6, 1.35, 0.12);
    k.box(g, 1.5, 0.08, 0.3, '#ffffff', -0.6, 1.06, 1.35, 0.02);
    for (const x of [-1.1, 0.1]) k.drum(g, 0.24, 0.24, 0.12, '#24305c', x, 0.24, 1.78, 16).rotation.x = Math.PI / 2;
  },
};
export const PLACES = Object.freeze(Object.keys(PLACE));
export const place = (word) => (k, g) => PLACE[word](k, g);
