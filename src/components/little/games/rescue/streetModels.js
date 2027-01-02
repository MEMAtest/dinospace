import { CanvasTexture, ExtrudeGeometry, Group, Shape, SRGBColorSpace } from 'three';
import { INK } from '../../../games/worldquest/questKit.js';
import { shelf } from '../../../shared/sculpted.js';
import { buildKid, hardHat } from '../../../games/worldquest/crewModels.js';
import { SHAPES } from './streetShapes.data.js';

// Everything on Rescue Street. The road runs along x, houses look towards +z
// and the fire engine drives towards +x.
export const HOUSE_X = [-2.3, 0, 2.3],
  HOUSE_Y = [4.35, 1.75],
  FRONT = 2;
export const FLOOR = 2.5;
export const slotAt = (slot) => [HOUSE_X[slot % 3], HOUSE_Y[slot < 3 ? 0 : 1]];
export const floorAt = (floor) => 3 + floor * FLOOR;
export const PIVOT = [0.5, 3.42, 0],
  NOZZLE = [2.2, 3.66, 0],
  LADDER = 3.3;
// Where each rescued animal sits on the back of the engine.
export const SEATS = [
  [-2.7, 1.45, 0.42],
  [-1.75, 1.45, 0.42],
  [-0.8, 1.45, 0.42],
  [-2.25, 1.45, -0.45],
  [-1.2, 1.45, -0.45],
];

const GLASS = '#8fdcff',
  WHITE = '#ffffff',
  FLOWERS = ['#ff6fa3', '#ffd23c', '#ff8a3c', '#b58cff'];
const streetPart = shelf(SHAPES);
// The sculpted things of the street (scripts/street), put where they belong.
export const sculpted = (k, g, name, colours, [x, y, z] = [0, 0, 0], snow = false) =>
  k.put(g, streetPart(name, colours, snow), WHITE, x, y, z);
const darker = { '#fca5a5': '#d8636b', '#fde68a': '#e0a63a', '#bfdbfe': '#5f93dd', '#c4b5fd': '#8a6fe0', '#bbf7d0': '#4fb877' };
const roofOf = (colour) => darker[colour] ?? '#c75b4a';

function windowAt(k, g, x, y, z, w = 1.35, h = 1.4, glass = GLASS) {
  k.box(g, w + 0.28, h + 0.28, 0.16, WHITE, x, y, z, 0.05);
  if (glass) {
    k.pane(g, w, h, 0.05, glass, x, y, z + 0.09);
    k.pane(g, 0.09, h, 0.05, WHITE, x, y, z + 0.13);
    k.pane(g, w, 0.09, 0.05, WHITE, x, y, z + 0.13);
  }
  k.box(g, w + 0.5, 0.16, 0.42, WHITE, x, y - h / 2 - 0.16, z + 0.14, 0.04);
}
const door = (k, g, x, z, colour) => {
  k.box(g, 1.3, 2.3, 0.2, WHITE, x, 1.15, z, 0.06);
  k.box(g, 1.02, 2.04, 0.2, colour, x, 1.04, z + 0.06, 0.06);
  k.ball(g, 0.09, '#ffcf2e', x + 0.34, 1, z + 0.2);
  k.box(g, 1.7, 0.16, 0.9, '#d9dfec', x, 0.08, z + 0.5, 0.03);
};
// A roof whose slope faces the road.
const gable = (k, g, w, d, y, colour) => {
  for (const s of [-1, 1]) {
    const m = k.box(g, w * 0.62, 0.34, d + 0.8, colour, s * w * 0.255, y + w * 0.17, 0, 0.08);
    m.rotation.z = -s * 0.6;
  }
  k.put(
    g,
    k.shape(`gable${w},${d}`, () => {
      const t = new Shape();
      t.moveTo(-w * 0.48, 0);
      t.lineTo(w * 0.48, 0);
      t.lineTo(0, w * 0.33);
      t.closePath();
      const e = new ExtrudeGeometry(t, { depth: d - 0.1, bevelEnabled: false });
      e.translate(0, 0, -(d - 0.1) / 2);
      return e;
    }),
    '#fff6e2',
    0,
    y,
    0,
  );
};

// A few bricks show through the plaster.
const bricks = (k, g, colour, spots, z) =>
  spots.forEach(([x, y], i) => {
    k.box(g, 0.42, 0.17, 0.1, colour, x, y, z, 0.04);
    k.box(g, 0.34, 0.17, 0.1, colour, x + (i % 2 ? 0.3 : -0.28), y - 0.23, z, 0.04);
  });
// Flowers in front of a window.
const PETALS = ['#ff6fa3', '#ffd23c', '#ffffff', '#ff8a3c'];
const flowerBox = (k, g, x, y, z, wide) => {
  k.box(g, wide, 0.26, 0.34, '#b9703f', x, y, z, 0.07);
  const n = Math.round(wide / 0.28);
  for (let i = 0; i < n; i += 1) {
    const at = x + ((i + 0.5) / n - 0.5) * (wide - 0.1);
    k.ball(g, 0.15, '#4fae55', at, y + 0.17, z, false);
    k.ball(g, 0.085, PETALS[(i + Math.round(x * 2) + 8) % 4], at + (i % 2 ? 0.04 : -0.04), y + 0.3, z + 0.09);
  }
};
// Two floors, six windows and a door at the side.
export function buildHouse(k, colour, busy = []) {
  const g = new Group(),
    roof = roofOf(colour);
  k.box(g, 7.4, 5.9, 3.8, colour, 0, 2.95, 0, 0.3);
  k.box(g, 7.56, 0.5, 3.96, '#b9a79a', 0, 0.2, 0, 0.16);
  bricks(
    k,
    g,
    roof,
    [
      [-3.3, 5.2],
      [3.28, 4.9],
      [-1.15, 3.55],
      [1.2, 5.45],
      [-3.35, 2.3],
      [3.3, 2.5],
      [1.1, 0.85],
    ],
    1.91,
  );
  k.box(g, 7.6, 0.24, 4, WHITE, 0, 3.05, 0, 0.05);
  gable(k, g, 7.8, 3.8, 5.9, roof);
  k.box(g, 0.8, 1.9, 0.8, roof, 2.3, 7.7, -0.4, 0.08);
  k.box(g, 1, 0.24, 1, WHITE, 2.3, 8.6, -0.4, 0.05);
  k.box(g, 2, 3.2, 3, colour, 4.5, 1.6, -0.2, 0.1);
  k.box(g, 2.3, 0.3, 3.4, roof, 4.55, 3.3, -0.2, 0.08);
  door(k, g, 4.55, 1.3, roof);
  // A round window under the roof.
  k.drum(g, 0.62, 0.62, 0.16, WHITE, 0, 7.05, 1.98, 32).rotation.x = Math.PI / 2;
  k.drum(g, 0.46, 0.46, 0.18, GLASS, 0, 7.05, 1.99, 32).rotation.x = Math.PI / 2;
  for (const [w, h] of [
    [0.08, 0.92],
    [0.92, 0.08],
  ])
    k.pane(g, w, h, 0.06, WHITE, 0, 7.05, 2.08);
  for (let slot = 0; slot < 6; slot += 1) {
    const [x, y] = slotAt(slot);
    windowAt(k, g, x, y, 1.9, 1.35, 1.4, busy.includes(slot) ? null : GLASS);
  }
  for (const x of HOUSE_X) flowerBox(k, g, x, HOUSE_Y[1] - 1.02, 2.2, 1.5);
  for (const x of [-3, -1.2, 1.2, 3]) {
    sculpted(k, g, 'bush', { flower: x % 2 ? '#ff6fa3' : '#ffd23c' }, [x, 0, 2.35]).scale.setScalar(0.68);
  }
  return g;
}
// The inside of a window: dark while it burns, bright again afterwards.
export const buildPaneIn = (k, colour) => {
  const g = new Group();
  k.pane(g, 1.35, 1.4, 0.05, colour, 0, 0, 0);
  if (colour === GLASS) {
    k.pane(g, 0.09, 1.4, 0.05, WHITE, 0, 0, 0.04);
    k.pane(g, 1.35, 0.09, 0.05, WHITE, 0, 0, 0.04);
  }
  return g;
};
export const GLASS_COLOUR = GLASS;

// A tall thin tower with one big open window on each floor.
export function buildTower(k, colour, floors) {
  const g = new Group(),
    roof = roofOf(colour),
    high = floors * FLOOR + 1.95;
  k.box(g, 5, high, 3.8, colour, 0, high / 2, 0, 0.42);
  k.box(g, 5.16, 0.6, 3.96, '#b9a79a', 0, 0.24, 0, 0.2);
  k.box(g, 5.5, 0.4, 4.3, WHITE, 0, high - 0.02, 0, 0.18);
  k.box(g, 5.2, 0.34, 4, roof, 0, high + 0.26, 0, 0.16);
  k.box(g, 3, 0.9, 2.4, roof, 0, high + 0.75, 0, 0.36);
  // A garden on the roof
  for (const [x, z, n] of [
    [-2.05, 1.35, 0],
    [2.05, 1.35, 1],
    [-2.05, -1.2, 2],
    [2.05, -1.2, 3],
  ])
    sculpted(k, g, 'bush', { flower: FLOWERS[n] }, [x, high + 0.4, z]).scale.setScalar(0.62);
  k.drum(g, 0.05, 0.05, 1.5, WHITE, 0, high + 1.7, 0, 10);
  k.box(g, 0.8, 0.46, 0.05, '#ef3b45', 0.42, high + 2.15, 0, 0.02);
  for (let i = 0; i < floors; i += 1) {
    const y = floorAt(i);
    k.box(g, 5.2, 0.18, 4, WHITE, 0, y - 1.4, 0, 0.04);
    k.box(g, 2.5, 2.1, 0.2, WHITE, 0.55, y, 1.86, 0.09);
    // A little striped roof over every window
    for (let s = 0; s < 7; s += 1)
      k.box(g, 0.4, 0.1, 0.72, s % 2 ? WHITE : roof, 0.55 + (s - 3) * 0.385, y + 1.16, 2.16, 0.04).rotation.x = 0.46;
    k.pane(g, 2.15, 1.75, 0.08, '#6a5690', 0.55, y, 1.94);
    k.box(g, 2.8, 0.22, 0.85, WHITE, 0.55, y - 0.98, 2.2, 0.06);
  }
  bricks(
    k,
    g,
    roof,
    [
      [-2, 2.1],
      [2.05, 1.05],
      [-2.05, high - 1],
      [2.1, high - 2.6],
    ],
    1.91,
  );
  k.box(g, 2, 3, 3, colour, -3.4, 1.5, -0.2, 0.26);
  k.box(g, 2.3, 0.34, 3.4, roof, -3.4, 3.1, -0.2, 0.15);
  flowerBox(k, g, -3.4, 2.62, 1.42, 1.4);
  door(k, g, -3.4, 1.3, roof);
  return g;
}
export function numberPlate(n) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const p = c.getContext('2d');
  p.fillStyle = '#ffcf2e';
  p.beginPath();
  p.arc(64, 64, 62, 0, Math.PI * 2);
  p.fill();
  p.strokeStyle = '#ffffff';
  p.lineWidth = 8;
  p.beginPath();
  p.arc(64, 64, 57, 0, Math.PI * 2);
  p.stroke();
  p.fillStyle = INK;
  p.font = '900 88px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.fillText(n, 64, 69);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function buildStation(k) {
  const g = new Group(),
    red = '#e5483f';
  k.box(g, 13, 5.4, 4.4, red, 0, 2.7, 0, 0.34);
  k.box(g, 13.2, 0.5, 4.6, '#b9a79a', 0, 0.2, 0, 0.16);
  k.box(g, 13.4, 0.4, 4.8, WHITE, 0, 5.5, 0, 0.1);
  k.box(g, 4.4, 2.6, 3.6, red, 0, 6.8, 0, 0.14);
  k.box(g, 4.8, 0.36, 4, WHITE, 0, 8.2, 0, 0.1);
  k.drum(g, 0.9, 0.9, 0.3, '#ffcf2e', 0, 6.9, 1.85, 30).rotation.x = Math.PI / 2;
  const bell = k.turned(
    g,
    'bell',
    '#e5483f',
    [
      [0, 0.44],
      [0.2, 0.4],
      [0.28, 0],
      [0.42, -0.2],
      [0, -0.2],
    ],
    20,
  );
  bell.position.set(0, 6.85, 2.05);
  bell.scale.setScalar(1.1);
  for (const x of [-3.4, 3.4]) {
    k.box(g, 5, 4.2, 0.3, WHITE, x, 2.1, 2.12, 0.08);
    k.pane(g, 4.4, 3.8, 0.1, '#4a5474', x, 1.9, 2.26);
  }
  k.box(g, 13.4, 0.3, 0.3, '#ffcf2e', 0, 4.7, 2.3, 0.06);
  return g;
}
// It rolls up from the bottom, so it hangs from the top.
export function buildShutter(k) {
  const g = new Group();
  for (let i = 0; i < 6; i += 1) k.box(g, 4.4, 0.6, 0.12, i % 2 ? '#fff3d9' : '#f3dcae', 0, -3.47 + i * 0.63, 0, 0.04);
  return g;
}

const wheel = (k, g, x, z) => {
  const w = k.part(g, [x, 0.62, z], null);
  w.userData.roll = 0.62;
  sculpted(k, w, 'wheel', { tyre: '#2b3046', rim: '#ffcf2e', hub: '#dfe6f5' });
};
// One engine for everything: it drives, sprays, and carries the ladder.
export function buildEngine(k, driver) {
  const g = new Group();
  sculpted(k, g, 'engine', { red: '#ec2f27', white: WHITE, dark: '#39425f', steel: '#cfd8ea', yellow: '#ffcb2b' });
  for (const s of [-1, 1]) {
    k.egg(g, k.paint('#fff7b8', true), [3.13, 1.24, s * 0.74], [0.14, 0.34, 0.34]);
    for (const x of [2.05, -2.2, -0.75]) wheel(k, g, x, s * 0.86);
  }
  const kids = driver === 'askia' ? ['askia', 'amari'] : ['amari', 'askia'];
  kids.forEach((who, i) => {
    const kid = buildKid(k, who, i ? 'along' : true);
    kid.scale.setScalar(1.02);
    kid.position.set(i ? 1.4 : 2.05, 1.62, i ? -0.4 : 0.42);
    kid.rotation.y = -0.5;
    hardHat(k, kid, '#ffcf2e', '#e5483f');
    g.add(kid);
  });
  k.hoop(g, 0.26, 0.05, INK, 2.43, 2.02, 0.3).rotation.y = Math.PI / 2;
  // The rack which holds the ladder.
  for (const x of [-2.9, -0.4]) for (const s of [-1, 1]) k.limb(g, '#dfe6f5', [x, 1.85, s * 0.88], [x, 3.3, s * 0.42], 0.06);
  return g;
}
export function buildLamp(k, colour) {
  const g = new Group();
  k.drum(g, 0.2, 0.24, 0.12, '#39425f', 0, 0, 0, 16);
  k.ball(g, 0.2, k.paint(colour, true), 0, 0.12, 0);
  return g;
}
export function buildCannon(k) {
  const g = new Group();
  k.drum(g, 0.2, 0.26, 0.2, '#8a94ad', 0, -0.04, 0, 16);
  const b = k.drum(g, 0.1, 0.17, 0.9, '#dfe6f5', 0.4, 0.06, 0, 16);
  b.rotation.z = -Math.PI / 2;
  const t = k.drum(g, 0.16, 0.13, 0.16, '#ffcf2e', 0.86, 0.06, 0, 16);
  t.rotation.z = -Math.PI / 2;
  return g;
}
// Ladders lie along +x from their foot.
export function buildLadder(k, colour, long = LADDER, wide = 0.62) {
  const g = new Group();
  for (const s of [-1, 1]) k.box(g, long, 0.13, 0.1, colour, long / 2, 0, (s * wide) / 2, 0.04);
  const n = Math.round(long / 0.42);
  for (let i = 0; i < n; i += 1) k.box(g, 0.08, 0.08, wide, colour, 0.22 + (i * (long - 0.4)) / (n - 1), 0, 0, 0.02);
  return g;
}

// Beside the road.
const WALLS = ['#ffe3b0', '#ffc9b5', '#cfe6ff', '#d9ccff', '#c9f0d4'],
  ROOFS = ['#d9533f', '#4f86d6', '#8467d8', '#3f9d8a'],
  DOORS = ['#2f7f86', '#8a4b2d', '#c8453b', '#3f62b5'];
export const SIDE = {
  tree(k, g, snow, n = 0) {
    sculpted(k, g, ['tree', 'tree2', 'pine'][snow ? 2 - (n % 3) : n % 5 === 4 ? 2 : n % 2], {}, [0, 0, 0], snow);
  },
  bush(k, g, snow, n = 0) {
    sculpted(k, g, 'bush', { flower: snow ? null : FLOWERS[n % 4] }, [0, 0, 0], snow);
  },
  lamp(k, g) {
    k.turned(
      g,
      'post',
      '#39425f',
      [
        [0.24, 0],
        [0.2, 0.16],
        [0.11, 0.3],
        [0.08, 0.6],
        [0.07, 3.3],
      ],
      12,
    );
    k.hose(
      g,
      '#39425f',
      [
        [0, 3.2, 0],
        [0.06, 3.6, 0],
        [0.4, 3.78, 0],
        [0.8, 3.66, 0],
      ],
      [0.07, 0.06, 0.055, 0.05],
      8,
      12,
    );
    k.cone(g, 0.3, 0.26, '#39425f', 0.8, 3.62, 0, 16);
    k.ball(g, 0.2, k.paint('#fff3b0', true), 0.8, 3.44, 0);
  },
  hydrant(k, g, snow) {
    sculpted(k, g, 'hydrant', { red: '#ef3b45', yellow: '#ffcf2e' }, [0, 0, 0], snow);
  },
  fence(k, g) {
    for (let i = 0; i < 6; i += 1) k.pill(g, 0.1, 0.72, WHITE, -1.25 + i * 0.5, 0.44, 0).scale.z = 0.5;
    for (const y of [0.3, 0.64]) k.box(g, 3, 0.11, 0.06, WHITE, 0, y, -0.05, 0.02);
  },
  cottage(k, g, snow, s = 0) {
    const n = Math.floor(s / 2) * 7 + Math.floor(s / 20) * 3,
      look = {
        wall: WALLS[n % 5],
        roof: ROOFS[(n + 1) % 4],
        white: WHITE,
        glass: GLASS,
        door: DOORS[(n + 1) % 4],
        knob: '#ffcf2e',
        step: '#d9dfec',
        wood: '#a9703f',
        flower: snow ? WHITE : FLOWERS[n % 4],
        brick: '#c0674c',
      };
    sculpted(k, g, 'cottage', look, [0, 0, 0], snow);
  },
};
