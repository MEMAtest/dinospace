import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { ground, wild } from '../../shared/texture.js';
import { buildCritter } from '../critters/critters.js';
import { odd } from '../dinos/stage.js';
import { buildWhole } from '../town/townModels.js';
import { TAU } from '../worldquest/questKit.js';
import { GROUND, band, bandMesh, clearOf, heightAt, many } from './railLand.js';
import { LINE_IDS, MAP, PEAK, STOPS, spot, stopAt } from './railMap.js';
import { STOP_PIC } from './railWords.js';
import { drawBridge } from './bridgePic.js';
import { CROSSING, RINGS, ROAD, roadSpot } from './roads.js';
import { FRIENDS } from './trainKinds.js';
import { DARK, GOLD, STEEL, buildVehicle, container, toothed } from './trainModels.js';

// What stands on the island: the ten stations with their landmarks, the shops, the roads and the woods.
export const DECK = 0.62; // how high the platforms are
export const WAIT = -0.1; // where a friend waits, seen from the front of the train
const lit = (k, colour) => k.paint(colour, true);

// ---- what each stop is known by. They look towards +z, where the train is. ------------------------------------------------
const spin = (g, x, y, z, axis, speed) => {
  const part = new Group();
  part.position.set(x, y, z);
  part.userData.spin = [axis, speed];
  g.add(part);
  (g.userData.wheels ??= []).push(part);
  return part;
};
const arch = (k, g, wide, high, long, colour) => {
  // A long hall with a round roof, open in front.
  const n = 14;
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * Math.PI,
      plate = k.box(g, (wide * Math.PI) / 2 / n + 0.14, 0.24, long, i % 2 ? colour : '#ffffff', -Math.cos(a) * (wide / 2), high + Math.sin(a) * (wide / 2) * 0.8, 0, 0.04); // prettier-ignore
    plate.rotation.z = Math.atan2(Math.cos(a) * 0.8, Math.sin(a)) * 1;
  }
};
const LANDMARK = {
  shed(k, g) {
    arch(k, g, 11, 4, 11, '#e2463f');
    for (const s of [-1, 1]) k.box(g, 0.5, 4.4, 11, '#c98a62', s * 5.4, 2, 0, 0.1);
    k.box(g, 11, 6, 0.4, '#b9754f', 0, 3, -5.3, 0.1);
    for (const x of [-3.2, 0, 3.2]) k.box(g, 1.7, 2.2, 0.2, lit(k, '#ffe9a8'), x, 3.4, -5.08, 0.08);
    k.box(g, 10.6, 0.2, 11, '#8d95ad', 0, 0, 0, 0.05);
    toothed(k, g, 0, 7.4, 5.5, 1.3, 12, GOLD, 0.5);
    // Two engines rest inside.
    for (const [id, x, c] of [
      ['diesel', -2.6, '#ffa21f'],
      ['steam', 2.6, '#2f86ff'],
    ]) {
      // prettier-ignore
      const one = buildVehicle(k, id, c);
      one.userData.wheels = undefined;
      one.position.set(x, 0.1, 1.2);
      one.rotation.y = -Math.PI / 2;
      g.add(one);
    }
  },
  town(k, g) {
    // The big station: a long house with a clock tower.
    k.box(g, 13, 4, 4.4, '#e88b64', 0, 2, -0.6, 0.12);
    k.box(g, 13.6, 0.5, 5, '#3b5fc0', 0, 4.2, -0.6, 0.12);
    k.box(g, 3.4, 9, 3.4, '#f0a27c', 0, 4.5, -0.8, 0.14);
    k.box(g, 3.9, 0.4, 3.9, '#ffffff', 0, 9, -0.8, 0.1);
    k.cone(g, 3, 3, '#3b5fc0', 0, 10.6, -0.8, 4).rotation.y = Math.PI / 4;
    k.ball(g, 0.34, GOLD, 0, 12.2, -0.8);
    k.drum(g, 1.24, 1.24, 0.2, GOLD, 0, 7.2, 0.94, 40).rotation.x = Math.PI / 2;
    k.drum(g, 1.06, 1.06, 0.24, '#ffffff', 0, 7.2, 0.96, 40).rotation.x = Math.PI / 2;
    k.box(g, 0.12, 0.7, 0.06, DARK, 0, 7.5, 1.12, 0.02);
    k.box(g, 0.5, 0.12, 0.06, DARK, 0.22, 7.2, 1.12, 0.02);
    for (const x of [-5.2, -3.3, 3.3, 5.2]) {
      k.box(g, 1.3, 2, 0.16, '#ffffff', x, 2.3, 1.64, 0.08);
      k.box(g, 1.02, 1.7, 0.2, lit(k, '#ffe9a8'), x, 2.3, 1.65, 0.06);
    }
    k.box(g, 1.9, 2.6, 0.2, '#7a4a2c', 0, 1.3, 0.96, 0.1);
  },
  bridge(k, g) {
    // A lighthouse.
    for (let i = 0; i < 5; i += 1)
      k.drum(g, 1.62 - i * 0.16, 1.78 - i * 0.16, 1.8, i % 2 ? '#ffffff' : '#ef3b45', 0, 0.9 + i * 1.8, 0, 26);
    k.drum(g, 1.4, 1.2, 0.3, '#ffffff', 0, 9.1, 0, 26);
    k.drum(g, 0.8, 0.8, 1.2, lit(k, '#ffe98a'), 0, 9.8, 0, 20);
    k.cone(g, 1.2, 1, '#ef3b45', 0, 10.9, 0, 22);
    k.box(g, 0.9, 1.6, 0.3, '#7a4a2c', 0, 0.8, 1.7, 0.1);
    k.box(g, 4, 2.4, 3, '#fff4dc', 3.6, 1.2, 0, 0.1);
    k.cone(g, 3, 1.5, '#3b82f6', 3.6, 3.1, 0, 4).rotation.y = Math.PI / 4;
  },
  peak(k, g) {
    // A wooden house for the mountain, and the great cog.
    k.box(g, 6, 2.6, 4, '#b9783c', -1, 1.3, 0, 0.1);
    for (const y of [0.6, 1.2, 1.8, 2.4]) k.box(g, 6.1, 0.08, 4.1, '#8a5a34', -1, y, 0, 0.02);
    for (const s of [-1, 1]) {
      const roof = k.box(g, 7.2, 0.3, 3.4, '#e2463f', -1, 3.5, s * 1.34, 0.08);
      roof.rotation.x = s * 0.66;
    }
    k.box(g, 1.1, 1.8, 0.16, '#6b3f22', -1, 0.9, 2.04, 0.05);
    for (const x of [-3, 1]) k.box(g, 1, 0.9, 0.16, lit(k, '#ffe9a8'), x, 1.5, 2.04, 0.05);
    k.box(g, 0.7, 5, 0.7, '#7f8db0', 4.4, 2.5, 0, 0.1);
    toothed(k, spin(g, 4.4, 5, 0.6, 'z', 0.7), 0, 0, 0, 1.7, 14, GOLD, 0.5);
    toothed(k, spin(g, 6.86, 3.9, 0.6, 'z', -1.225), 0, 0, 0, 0.96, 8, '#ef3b45', 0.5);
  },
  steam(k, g) {
    // The water tower and the coal.
    for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) k.limb(g, '#8a5a34', [x * 1.25, 0, z * 1.25], [x, 5, z], 0.2);
    k.drum(g, 2.4, 2.4, 3.2, '#c98a4b', 0, 6.6, 0, 30);
    for (const y of [5.3, 6.6, 7.9]) k.hoop(g, 2.42, 0.1, DARK, 0, y, 0).rotation.x = Math.PI / 2;
    k.cone(g, 2.9, 1.7, '#3b5fc0', 0, 9, 0, 30);
    k.ball(g, 0.3, GOLD, 0, 9.9, 0);
    k.limb(g, STEEL, [0, 5.6, 2.2], [0, 5.2, 4.4], 0.26);
    k.limb(g, STEEL, [0, 5.2, 4.4], [0, 4.2, 4.6], 0.22);
    for (let i = 0; i < 30; i += 1)
      k.rock(g, 0.5 + odd(i) * 0.4, i % 3 ? '#262a3a' : '#3b4158', 5.6 + Math.cos(i * 2.4) * (1.9 - i * 0.055), 0.3 + i * 0.055, Math.sin(i * 2.4) * (1.9 - i * 0.055)); // prettier-ignore
    k.box(g, 5, 3, 3.6, '#e88b64', -6, 1.5, -0.4, 0.1);
    k.cone(g, 3.7, 1.9, '#5b6fa8', -6, 3.9, -0.4, 4).rotation.y = Math.PI / 4;
    for (const x of [-7.4, -4.6]) k.box(g, 0.9, 1, 0.16, lit(k, '#ffe9a8'), x, 1.7, 1.44, 0.05);
    k.box(g, 1, 1.9, 0.16, '#7a4a2c', -6, 0.95, 1.44, 0.05);
  },
  signals(k, g) {
    // The signal box: a glass room up high.
    k.box(g, 4, 3, 3, '#b9754f', 0, 1.5, 0, 0.1);
    k.box(g, 4.8, 0.3, 3.8, '#ffffff', 0, 3.1, 0, 0.06);
    k.box(g, 4.4, 1.9, 3.4, lit(k, '#c8f0ff'), 0, 4.2, 0, 0.06);
    for (const x of [-2.2, -0.75, 0.75, 2.2]) for (const z of [-1.7, 1.7]) k.box(g, 0.18, 1.9, 0.18, '#ffffff', x, 4.2, z, 0.03);
    k.cone(g, 3.9, 1.8, '#22a565', 0, 6.05, 0, 4).rotation.y = Math.PI / 4;
    for (let i = 0; i < 6; i += 1)
      k.limb(g, ['#ef3b45', '#ffcf2e', '#2f86ff'][i % 3], [-1.6 + i * 0.64, 3.3, 1], [-1.6 + i * 0.64, 4.5, 1.15], 0.08);
    for (const [x, on] of [
      [4.6, 0],
      [6.4, 2],
    ]) {
      // prettier-ignore
      k.drum(g, 0.14, 0.2, 5, DARK, x, 2.5, 0, 12);
      k.box(g, 1, 2.7, 0.6, DARK, x, 5.8, 0, 0.18);
      ['#ff3b3b', '#ffc91f', '#2fe06a'].forEach((c, i) => k.drum(g, 0.32, 0.32, 0.2, i === on ? lit(k, c) : '#4a5270', x, 6.6 - i * 0.8, 0.28, 20).rotation.x = Math.PI / 2); // prettier-ignore
    }
  },
  power(k, g) {
    // Wind, sun, and the house where the current comes together.
    [
      [-6.5, -5, 11],
      [0.5, -9, 13],
      [7.5, -4, 10.5],
    ].forEach(([x, z, high], i) => {
      // prettier-ignore
      k.drum(g, 0.3, 0.6, high, '#ffffff', x, high / 2, z, 18);
      k.box(g, 0.9, 0.8, 1.6, '#e8eefb', x, high, z + 0.2, 0.2);
      const sails = spin(g, x, high, z + 1.1, 'z', 1.1 + i * 0.25);
      k.ball(sails, 0.42, '#ef3b45', 0, 0, 0);
      for (let j = 0; j < 3; j += 1) {
        const a = (j / 3) * TAU,
          wing = k.box(sails, 0.62, 4.6, 0.12, '#ffffff', Math.sin(a) * 2.5, Math.cos(a) * 2.5, 0, 0.06);
        wing.rotation.z = -a;
      }
    });
    k.box(g, 5, 3, 3.4, '#dfe6fb', 0, 1.5, 0, 0.12);
    k.box(g, 5.4, 0.4, 3.8, '#2f86ff', 0, 3.1, 0, 0.1);
    k.box(g, 1.2, 2, 0.16, '#2f5fc0', -1.4, 1, 1.74, 0.05);
    const bolt = [[0.4, 1.4], [-0.5, 0.05], [0.3, 0.05], [-0.4, -1.4]]; // prettier-ignore
    for (let i = 0; i < 3; i += 1) k.limb(g, lit(k, '#ffd21f'), [1 + bolt[i][0], 1.7 + bolt[i][1] * 0.8, 1.86], [1 + bolt[i + 1][0], 1.7 + bolt[i + 1][1] * 0.8, 1.86], 0.14); // prettier-ignore
    for (const x of [-5.4, 5.4]) {
      const pane = k.box(g, 3, 0.16, 2.2, '#28408f', x, 1.3, 1, 0.04);
      pane.rotation.x = 0.7;
      for (const dx of [-0.75, 0.75]) k.box(g, 0.06, 0.2, 2.2, '#9fc0ff', x + dx, 1.32, 1.02, 0.01).rotation.x = 0.7;
      k.limb(g, STEEL, [x, 0, 0.8], [x, 1.2, 0.8], 0.12);
    }
  },
  harbour(k, g) {
    // The great crane, and boxes waiting for a ship.
    for (const x of [-3, 3]) for (const z of [-3.4, 1]) k.limb(g, '#ffb51e', [x * 1.2, 0, z], [x * 0.7, 9, z * 0.7], 0.3);
    k.box(g, 5.4, 0.7, 5, '#ffb51e', 0, 9.2, -0.8, 0.12);
    k.box(g, 1, 1, 17, '#ffb51e', 0, 10.2, -2.2, 0.1);
    k.limb(g, DARK, [0, 13, -1], [0, 10.6, -10], 0.1);
    k.limb(g, DARK, [0, 13, -1], [0, 10.6, 5.8], 0.1);
    k.limb(g, '#ffb51e', [0, 9.4, -1], [0, 13.2, -1], 0.26);
    k.box(g, 1.7, 1.6, 1.7, '#ffffff', 1.6, 8.2, 1.2, 0.12);
    k.box(g, 1.5, 0.8, 0.1, lit(k, '#bfe9ff'), 1.6, 8.4, 2.08, 0.05);
    for (const s of [-0.6, 0.6]) k.limb(g, DARK, [s, 10, -7], [s, 6.4, -7], 0.05);
    container(k, g, '#22b573', 3.4, 0, 4.7);
    g.children.slice(-1); // the box on the hook hangs over the ship
    [['#ef3b45', -7, 0], ['#2f86ff', -7, 1.6], ['#ffb51e', 7.4, 0], ['#8b5cf6', 7.4, 1.6], ['#22b573', 11, 0]].forEach(([c, x, y]) => container(k, g, c, 3.4, x, y)); // prettier-ignore
  },
  fuel(k, g) {
    for (const [x, c] of [
      [-4.6, '#ffffff'],
      [0, '#ffd23c'],
      [4.6, '#ffffff'],
    ]) {
      // prettier-ignore
      k.drum(g, 2, 2, 4, c, x, 2.1, -1.6, 34);
      k.hoop(g, 2.02, 0.1, '#ef3b45', x, 3.3, -1.6).rotation.x = Math.PI / 2;
      k.ball(g, 2, c, x, 4.1, -1.6).scale.y = 0.36;
      k.drum(g, 0.4, 0.4, 0.4, DARK, x, 4.9, -1.6, 18);
    }
    k.limb(g, STEEL, [-6, 0.6, 1.2], [6, 0.6, 1.2], 0.18);
    for (const x of [-4.6, 0, 4.6]) k.limb(g, STEEL, [x, 0.6, 1.2], [x, 0.6, 0.3], 0.18);
    // Two pumps with their hoses.
    for (const x of [-2.4, 2.4]) {
      k.box(g, 1.3, 2.4, 0.9, '#ef3b45', x, 1.2, 2.4, 0.16);
      k.box(g, 1, 0.7, 0.1, lit(k, '#e8fbff'), x, 1.8, 2.88, 0.06);
      k.hose(g, DARK, [[x + 0.6, 1.7, 2.4], [x + 1.4, 1.5, 2.7], [x + 1.2, 0.5, 2.7], [x + 0.7, 0.9, 2.8]], [0.09, 0.09, 0.09, 0.12]); // prettier-ignore
    }
  },
  magnets(k, g) {
    // A magnet as tall as a house, with red and blue ends.
    for (let i = 0; i < 16; i += 1) {
      const a = ((i + 0.5) / 16) * Math.PI,
        r = 3.1,
        one = k.box(g, 1.7, 0.78, 1.7, i < 8 ? '#2f7dff' : '#ff4040', Math.cos(a) * r, 4.4 + Math.sin(a) * r, 0, 0.1);
      one.rotation.z = a;
    }
    for (const [s, c] of [
      [1, '#2f7dff'],
      [-1, '#ff4040'],
    ]) {
      // prettier-ignore
      k.box(g, 1.7, 2.9, 1.7, c, s * 3.1, 3, 0, 0.12);
      k.box(g, 1.74, 1.3, 1.74, '#e8edf8', s * 3.1, 0.95, 0, 0.12);
      for (let i = 0; i < 3; i += 1) k.hoop(g, 1.5 + i * 0.5, 0.07, lit(k, i % 2 ? '#8ff4ff' : '#ffffff'), 0, 1.2, (i - 1) * 0.9);
    }
    // The stairs up to the train in the sky.
    for (let i = 0; i < 9; i += 1) k.box(g, 2.4, 0.3, 1.1, '#dfe6fb', -8, 0.5 + i * 0.66, 3 - i * 0.9, 0.05);
  },
};
// How far from the line it stands, how far back along it, and how much room it takes.
const PLACE = {
  shed: [15, -13, 9],
  town: [9, -13, 9],
  bridge: [12, -10, 6],
  peak: [9, -9, 7],
  steam: [11, -12, 9],
  signals: [10, -12, 7],
  power: [13, -13, 12],
  harbour: [13, -14, 13],
  fuel: [12, -13, 9],
  magnets: [14, -13, 9],
};

const signs = new Map();
function board(stage, pic) {
  if (!signs.has(pic)) {
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    const p = c.getContext('2d');
    p.fillStyle = '#ffffff';
    p.arc(80, 80, 78, 0, 7);
    p.fill();
    p.font = '96px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    if (pic === STOP_PIC.bridge) drawBridge(p, 80, 80, 112);
    else p.fillText(pic, 80, 88);
    signs.set(pic, c);
  }
  const map = stage.own(new CanvasTexture(signs.get(pic)));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return stage.own(new MeshBasicMaterial({ map, transparent: true, side: DoubleSide }));
}

export function buildPlaces(stage) {
  const { k, low, solid, glow, scene, own } = stage,
    taken = [], // [x, z, r]: where no tree may stand
    turning = [],
    friends = [],
    add = (g, x, y, z, turn, big = 1) => {
      bake(g, solid, glow);
      g.position.set(x, y, z);
      g.rotation.y = turn;
      g.scale.setScalar(big);
      scene.add(g);
      (g.userData.wheels ?? []).forEach((part) => part.userData.spin && turning.push(part));
      return g;
    };
  STOPS.forEach((stop, n) => {
    const { id, line, side } = stop,
      s = stopAt(stop),
      from = Math.max(1, s - 27),
      to = Math.min(MAP[line].long, s + 4),
      right = (a, b) => (side > 0 ? [a, b] : [-b, -a]),
      [inner, outer] = right(1.36, 4.9);
    // The platform follows the line, also round a bend.
    const top = bandMesh(stage, band(line, from, to, [[inner, -2.4], [inner, DECK], [outer, DECK], [outer, -5]], 1.2), '#d9cfc0'); // prettier-ignore
    ground(own, top.material);
    const [ea, eb] = right(1.42, 1.72);
    bandMesh(
      stage,
      band(
        line,
        from,
        to,
        [
          [ea, DECK + 0.02],
          [eb, DECK + 0.02],
        ],
        1.2,
      ),
      GOLD,
    );
    for (const end of [from, to]) {
      const a = spot(line, end, inner, DECK),
        b = spot(line, end, outer, DECK),
        wall = shape([a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y - 3, a.z, b.x, b.y - 3, b.z], [0, 1, 2, 1, 3, 2]);
      bandMesh(stage, wall, '#c3b7a6');
    }
    // A roof on posts, benches, lamps and the round board with the picture.
    const g = new Group();
    for (let q = from + 5; q < to - 4; q += 4.6) {
      const p = spot(line, q, side * 3.9, DECK),
        turn = Math.atan2(-p.dz, p.dx),
        cell = new Group();
      low.drum(cell, 0.11, 0.13, 3.2, '#ffffff', 0, 1.6, 0, 10);
      low.box(cell, 4.8, 0.18, 3, n % 2 ? '#2f86ff' : '#e2463f', 0, 3.3, side * -0.5, 0.04);
      low.box(cell, 4.8, 0.12, 0.16, '#ffffff', 0, 3.22, side * -2, 0.02);
      cell.position.set(p.x, p.y, p.z);
      cell.rotation.y = turn;
      g.add(cell);
    }
    for (const q of [from + 2, s - 4]) {
      const p = spot(line, q, side * 4.2, DECK);
      low.drum(g, 0.08, 0.12, 3.4, DARK, p.x, p.y + 1.7, p.z, 8);
      low.ball(g, 0.32, lit(low, '#fff0b8'), p.x, p.y + 3.5, p.z);
    }
    bake(g, solid, glow);
    scene.add(g);
    const p = spot(line, s + 1.5, side * 4.4, DECK),
      sign = new Group(),
      face = Math.atan2(-p.dx, -p.dz);
    low.drum(sign, 0.1, 0.14, 3, '#ffffff', 0, 1.5, 0, 10);
    low.drum(sign, 1.34, 1.34, 0.2, GOLD, 0, 4, 0, 40).rotation.x = Math.PI / 2;
    add(sign, p.x, p.y, p.z, face);
    for (const way of [-1, 1]) {
      const plate = new Mesh(own(new CircleGeometry(1.2, 34)), board(stage, STOP_PIC[id]));
      plate.position.set(0, 4, way * 0.12);
      plate.rotation.y = way < 0 ? Math.PI : 0;
      sign.add(plate);
    }
    // Nothing stands between the train and the one who looks at it from the other side.
    for (const back of [2, -8, -18]) {
      const free = spot(line, s + back, side * -8);
      taken.push([free.x, free.z, 6]);
    }
    // Its landmark, looking at the train.
    const [out, along, room] = PLACE[id],
      q = spot(line, s + along, side * out),
      one = new Group();
    LANDMARK[id](id === 'power' || id === 'harbour' ? low : k, one);
    add(one, q.x, id === 'peak' ? q.y - 0.4 : Math.max(-1.2, Math.min(heightAt(q.x, q.z), heightAt(q.x + 3, q.z + 3))), q.z, Math.atan2(q.dz * side, -q.dx * side)); // prettier-ignore
    taken.push([q.x, q.z, room]);
    // Friends who watch the trains.
    for (let i = 0; i < 2; i += 1) {
      // The one who would like to come along stands beside the front of the train, where he can be seen.
      const at = spot(line, i ? s - 14.5 : s + WAIT, side * (i ? 3.4 : 2.5), DECK),
        friend = bake(buildCritter(low, FRIENDS[(n * 2 + i) % FRIENDS.length]), solid, glow);
      friend.position.set(at.x, at.y, at.z);
      friend.rotation.y = Math.atan2(at.dx * side, at.dz * side);
      friend.scale.setScalar(1.05);
      scene.add(friend);
      friends.push(Object.assign(friend, { stop: id, who: FRIENDS[(n * 2 + i) % FRIENDS.length] }));
    }
  });

  // ---- the roads ------------------------------------------------------------------------------------------------------------
  const tar = own(ground(own, bandMesh(stage, roadBand(1.85), '#6b7391', { roughness: 1 }).material)),
    dash = new Group();
  tar.color.set('#6b7391');
  RINGS.forEach(({ x, z, r, id }, n) => {
    const isle = new Group();
    low.drum(isle, r + 0.8, r + 0.8, 0.1, '#6b7391', 0, 0.03, 0, 48);
    low.drum(isle, r - 3.4, r - 3.2, 0.34, '#ffffff', 0, 0.16, 0, 40);
    low.drum(isle, r - 3.8, r - 3.7, 0.4, '#7ecb5c', 0, 0.2, 0, 40);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * TAU;
      flowers(low, isle, Math.cos(a) * (r - 4.7), 0.4, Math.sin(a) * (r - 4.7), i + n);
    }
    if (id === 'town') {
      // A fountain.
      low.drum(isle, 2, 2.2, 0.7, '#e8edf8', 0, 0.7, 0, 30);
      low.drum(isle, 1.7, 1.7, 0.1, lit(low, '#7fd8ff'), 0, 1.04, 0, 30);
      low.drum(isle, 0.3, 0.5, 2, '#e8edf8', 0, 1.6, 0, 16);
      for (let i = 0; i < 9; i += 1) low.hose(isle, lit(low, '#c9f1ff'), [[0, 2.5, 0], [Math.cos(i * 0.7) * 0.8, 2.9, Math.sin(i * 0.7) * 0.8], [Math.cos(i * 0.7) * 1.5, 1.1, Math.sin(i * 0.7) * 1.5]], [0.08, 0.13, 0.08], 5, 8); // prettier-ignore
    } else {
      low.drum(isle, 0.5, 0.8, 3, '#8a5a34', 0, 1.7, 0, 12);
      for (let i = 0; i < 6; i += 1)
        low.ball(isle, 1.7, i % 2 ? '#3fae58' : '#57c25f', Math.cos(i * 1.05) * 1.3, 4 + (i % 3) * 0.7, Math.sin(i * 1.05) * 1.3);
    }
    add(isle, x, GROUND, z, 0);
    taken.push([x, z, r + 2]);
  });
  for (let z = 68; z < 108; z += 2.4)
    if (Math.abs(z - CROSSING.z) > 4) low.pane(dash, 0.18, 0.03, 1.2, '#ffffff', CROSSING.x, GROUND + 0.12, z);
  for (const s of [-1, 1]) low.pane(dash, 7.2, 0.05, 2.4, '#59617d', CROSSING.x, -0.05, CROSSING.z + s * 1.95);
  low.pane(dash, 7.2, 0.05, 1.2, '#59617d', CROSSING.x, -0.03, CROSSING.z);
  bake(dash, solid, glow);
  scene.add(dash);

  // ---- shops and houses, along the outside of the roads ------------------------------------------------------------------------
  const kinds = ['bakery', 'toys', 'school', 'music', 'library', 'clinic', 'hotel', 'flats'],
    roofs = ['point', 'dome', 'garden', 'star', 'castle'],
    whole = new Group();
  let shops = 0;
  for (let s = 0; s < ROAD.long && shops < 24; s += 2) {
    const p = roadSpot(s);
    if (Math.abs(p.x - CROSSING.x) < 6 || RINGS.some((ring) => Math.hypot(p.x - ring.x, p.z - ring.z) < ring.r + 3)) continue;
    for (const side of [-1, 1]) {
      const out = side < 0 ? 6.4 : 7.2,
        x = p.x - p.dz * side * out,
        z = p.z + p.dx * side * out;
      if (heightAt(x, z) < GROUND - 0.4 || clearOf(x, z) < 5.6 || taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 3.4))
        continue;
      const kind = kinds[shops % kinds.length],
        house = buildWhole(low, { k: kind, n: 1 + (shops % 3), r: roofs[(shops * 2) % roofs.length] }),
        g = new Group();
      g.add(house);
      g.position.set(x, heightAt(x, z) - 0.05, z);
      // Its front looks at the road.
      g.rotation.y = Math.atan2(p.x - x, p.z - z);
      g.scale.setScalar(1.12);
      whole.add(g);
      taken.push([x, z, 3.6]);
      shops += 1;
    }
  }
  bake(whole, solid, glow);
  scene.add(whole);

  woods(stage, taken);
  return {
    friends,
    tick(dt, clock) {
      turning.forEach(({ rotation, userData }) => (rotation[userData.spin[0]] += userData.spin[1] * dt));
      friends.forEach((friend, i) =>
        friend.userData.wheels?.forEach((part) => {
          const { swing: q } = part.userData;
          if (q && !stage.reduced) part.rotation[q[0]] = Math.sin(clock * q[2] * 0.7 + q[3] + i) * q[1];
        }),
      );
    },
  };

  // The way of the cars as a band of tar. It rises to the rails at the crossing.
  function roadBand(half) {
    const { list } = ROAD,
      at = [],
      index = [],
      n = list.length;
    list.forEach((_, i) => {
      const [x, z] = list[i],
        [x2, z2] = list[(i + 1) % n],
        [x0, z0] = list[(i + n - 1) % n],
        long = Math.hypot(x2 - x0, z2 - z0) || 1,
        [dx, dz] = [(x2 - x0) / long, (z2 - z0) / long],
        y = roadHeight(x, z) + 0.05;
      // To the middle of the road it goes a little further, so that the two lanes touch.
      at.push(x - dz * half, y, z + dx * half, x + dz * half, y + 0.01, z - dx * half);
    });
    for (let i = 0; i < n; i += 1) {
      const a = i * 2,
        b = ((i + 1) % n) * 2;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
    return shape(at, index);
  }
}
const shape = (at, index) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};
// How high the road is: on the grass, but level with the rails where it crosses them.
export const roadHeight = (x, z) => {
  const far = Math.abs(x - CROSSING.x) < 6 ? Math.abs(z - CROSSING.z) : 99;
  return GROUND + 0.04 + (0 - GROUND - 0.09) * Math.max(0, Math.min(1, (6.5 - far) / 3.4));
};
const flowers = (k, g, x, y, z, seed) => {
  const colour = ['#ff5d8f', '#ffd23c', '#a76bff', '#ff7043', '#ffffff'][seed % 5];
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2.1 + seed;
    k.ball(g, 0.2, colour, x + Math.cos(a) * 0.36, y + 0.36, z + Math.sin(a) * 0.36);
    k.ball(g, 0.24, '#3fae58', x + Math.cos(a) * 0.36, y + 0.12, z + Math.sin(a) * 0.36);
  }
};
const TREES = {
  round(k, g) {
    k.drum(g, 0.26, 0.42, 2.4, '#7d5a3c', 0, 1.2, 0, 8);
    for (const [x, y, z, r, c] of [[0, 4, 0, 1.7, '#4bb45c'], [1, 3.2, 0.4, 1.2, '#3da552'], [-1, 3.3, -0.3, 1.25, '#5cc468'], [0.1, 3.2, -1, 1.1, '#45ad57'], [-0.2, 3.3, 1, 1.1, '#54bd62']]) k.ball(g, r, c, x, y, z); // prettier-ignore
  },
  pine(k, g) {
    k.drum(g, 0.22, 0.36, 1.4, '#6e4a30', 0, 0.7, 0, 8);
    [[1.9, 2.4, 2.2], [1.5, 2.1, 3.6], [1.05, 1.9, 4.9]].forEach(([r, h, y], i) => k.cone(g, r, h, ['#237a4b', '#2c8d57', '#37a264'][i], 0, y, 0, 12)); // prettier-ignore
  },
  snowy(k, g) {
    TREES.pine(k, g);
    [[1.45, 0.8, 3.1], [1.1, 0.7, 4.4], [0.66, 0.9, 5.5]].forEach(([r, h, y]) => k.cone(g, r, h, '#ffffff', 0, y, 0, 12)); // prettier-ignore
  },
  poplar(k, g) {
    k.drum(g, 0.2, 0.3, 1.4, '#8b6b4a', 0, 0.7, 0, 8);
    k.egg(g, '#7ccf5a', [0, 3.9, 0], [1.9, 5.4, 1.9]);
    k.egg(g, '#8fdc68', [0.3, 4.4, 0.3], [1.3, 3.6, 1.3]);
  },
  bush(k, g) {
    for (const [x, z, r, c] of [[0, 0, 0.9, '#4bb45c'], [0.8, 0.2, 0.66, '#5cc468'], [-0.7, 0.3, 0.7, '#3da552']]) k.ball(g, r, c, x, r * 0.7, z); // prettier-ignore
  },
  bed: (k, g) => [0, 1, 2, 3].forEach((i) => flowers(k, g, Math.cos(i * 1.57) * 0.8, 0, Math.sin(i * 1.57) * 0.8, i)),
  stone(k, g) {
    k.rock(g, 1, '#a49c98', 0, 0.4, 0);
    k.rock(g, 0.6, '#948c8a', 1, 0.2, 0.4);
  },
};
// Tall trees keep away from the rails, so that he always sees his train.
const RAILS = LINE_IDS.filter((id) => id !== 'sky').flatMap((id) =>
  Array.from({ length: Math.ceil(MAP[id].long / 3) }, (_, i) => spot(id, i * 3)),
);
const railFar = (x, z) => RAILS.reduce((far, p) => Math.min(far, Math.hypot(p.x - x, p.z - z)), 99);
function woods(stage, taken) {
  const paint = (stage.wild ??= wild(stage.own)),
    beds = new Map(),
    many2 = stage.light ? 520 : 900;
  for (let i = 0; i < many2; i += 1) {
    const x = -10 + (odd(i) - 0.5) * 330,
      z = 6 + (odd(i + 4000) - 0.5) * 290,
      y = heightAt(x, z),
      far = Math.hypot(x - PEAK.x, z - PEAK.z),
      mount = far < PEAK.r,
      steep = Math.hypot(heightAt(x + 1.5, z) - y, heightAt(x, z + 1.5) - y) / 1.5;
    if (y < GROUND - 0.2 || y > 24 || steep > 0.95 || clearOf(x, z) < 6.2) continue;
    if (taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 1.5)) continue;
    // Groves here, open meadow there.
    const thick = Math.sin(x * 0.045 + 2) * Math.cos(z * 0.05 + 1),
      roll = odd(i + 900);
    if (!mount && thick < -0.1 && roll < 0.6) continue;
    const free = railFar(x, z) > 10.5;
    const wish = mount ? (y > 15 ? 'snowy' : roll < 0.8 ? 'pine' : 'stone') : roll < 0.34 ? 'round' : roll < 0.48 ? 'poplar' : roll < 0.62 ? (thick > 0.2 ? 'pine' : 'round') : roll < 0.8 ? 'bush' : roll < 0.95 ? 'bed' : 'stone', // prettier-ignore
      kind = free || ['bush', 'bed', 'stone'].includes(wish) ? wish : roll < 0.4 ? 'bush' : 'bed',
      where = `${kind}|${Math.floor((x + 200) / 85)},${Math.floor((z + 200) / 85)}`;
    if (!beds.has(where)) beds.set(where, []);
    beds.get(where).push({ x, y: y - 0.12, z, dx: Math.cos(i), dz: Math.sin(i), big: 0.8 + odd(i + 77) * 0.7 });
  }
  const shapes = {};
  beds.forEach((places, where) => {
    const kind = where.split('|')[0];
    if (!shapes[kind]) {
      const g = new Group();
      TREES[kind](stage.low, g);
      bake(g, stage.solid, stage.glow);
      shapes[kind] = stage.own(g.children[0].geometry);
    }
    many(stage, shapes[kind], kind === 'bed' ? stage.solid : paint, places, kind !== 'bed');
  });
}
