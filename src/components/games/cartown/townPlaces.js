import { CanvasTexture, CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildCritter } from '../critters/critters.js';
import { TAU } from '../worldquest/questKit.js';
import { DARK, GOLD, STEEL, buildTownCar, hull } from './carModels.js';
import { FRIENDS } from './cars.js';
import { boardCanvas, signCanvas } from './signArt.js';
import { BAY, STOPS, ZEBRAS, onStreet, stopAt } from './streets.js';
import { heightAt } from './townLand.js';

// The ten places of Car Town. They look towards +z, where the car stands.
const lit = (k, colour = '#fff2b8') => k.paint(colour, true);
const spin = (g, x, y, z, axis, speed) => {
  const part = new Group();
  part.position.set(x, y, z);
  part.userData.spin = [axis, speed];
  g.add(part);
  (g.userData.wheels ??= []).push(part);
  return part;
};
export const tyreRing = (k, g, x, y, z, r, flat = false) => {
  const w = new Group();
  w.position.set(x, y, z);
  if (flat) w.rotation.x = Math.PI / 2;
  g.add(w);
  k.hoop(w, r * 0.72, r * 0.3, '#2f3650', 0, 0, 0);
  k.hoop(w, r * 0.72, r * 0.1, '#4b5478', 0, 0, r * 0.26);
  return w;
};
const parked = (k, g, kind, colour, x, y, z, turn = 0) => {
  const car = buildTownCar(k, kind, colour);
  car.userData.wheels = undefined;
  car.position.set(x, y, z);
  car.rotation.y = turn;
  g.add(car);
};
const hall = (k, g, wide, high, deep, wall, roof) => {
  // Open in front, with a flat roof.
  k.box(g, wide, high, 0.4, wall, 0, high / 2, -deep / 2, 0.1);
  for (const s of [-1, 1]) k.box(g, 0.5, high, deep, wall, s * (wide / 2 - 0.25), high / 2, 0, 0.1);
  k.box(g, wide + 0.7, 0.6, deep + 0.8, roof, 0, high + 0.2, 0, 0.2);
  k.box(g, wide, 0.12, deep, '#aeb6cc', 0, 0.06, 0, 0.03);
};
const LANDMARK = {
  garage(k, g) {
    hall(k, g, 11, 5, 8, '#f4f7ff', '#ef3b45');
    k.box(g, 0.4, 5, 7.6, '#dfe6f6', 0, 2.5, -0.2, 0.06);
    // One car is up on the lift, and one rests.
    for (const x of [-4.4, -1.2]) k.box(g, 0.3, 4, 0.5, '#ffb51e', x, 2, 0.4, 0.08);
    k.box(g, 3.4, 0.2, 1, '#ffb51e', -2.8, 1.9, 0.4, 0.05);
    parked(k, g, 'mini', '#22b573', -2.8, 2, 0.4, 0);
    parked(k, g, 'jeep', '#ffb51e', 2.8, 0.1, 0.6, -Math.PI / 2);
    // A spanner as long as a car.
    const s = new Group();
    s.position.set(0, 7, 3.4);
    s.rotation.z = 0.5;
    g.add(s);
    k.box(s, 4.2, 0.62, 0.4, GOLD, 0, 0, 0, 0.2);
    for (const w of [-1, 1]) {
      const head = k.hoop(s, 0.62, 0.3, GOLD, w * 2.4, 0, 0);
      head.scale.z = 0.7;
    }
  },
  fuel(k, g) {
    // A white roof on four posts, with pumps for petrol and diesel, and two posts to plug in.
    for (const x of [-4.4, 4.4]) for (const z of [-1.8, 1.8]) k.drum(g, 0.24, 0.24, 5, STEEL, x, 2.5, z, 16);
    k.box(g, 11, 0.8, 5.6, '#ffffff', 0, 5.2, 0, 0.3);
    k.box(g, 11.1, 0.3, 5.7, '#ef3b45', 0, 5.2, 0, 0.12);
    [['#22b573', -3], ['#ffb51e', -0.6]].forEach(([c, x]) => {
      k.box(g, 1.2, 2.5, 0.9, c, x, 1.3, 0.6, 0.2);
      k.box(g, 0.86, 0.66, 0.1, lit(k, '#e8fbff'), x, 1.98, 1.06, 0.06);
      k.hose(g, DARK, [[x + 0.6, 1.8, 0.6], [x + 1.2, 1.5, 0.9], [x + 1.05, 0.5, 0.9], [x + 0.64, 1.1, 1]], [0.08, 0.08, 0.08, 0.12]);
    }); // prettier-ignore
    for (const x of [2, 3.6]) {
      k.box(g, 0.7, 2.2, 0.6, '#ffffff', x, 1.1, 0.6, 0.24);
      k.box(g, 0.4, 0.5, 0.1, lit(k, '#5ff2ff'), x, 1.66, 0.92, 0.05);
      k.hose(g, '#2f86ff', [[x, 1, 0.9], [x + 0.5, 0.4, 1.2], [x + 0.5, 1, 1.1]], [0.07, 0.07, 0.1]); // prettier-ignore
    }
    k.box(g, 7, 3, 3, '#ffe9bd', 0, 1.5, -5, 0.14);
    k.box(g, 7.4, 0.4, 3.4, '#2f86ff', 0, 3.1, -5, 0.12);
    for (const x of [-2, 0, 2]) k.box(g, 1.4, 1.3, 0.1, lit(k, '#c9f1ff'), x, 1.7, -3.48, 0.06);
  },
  wash(k, g) {
    // A tunnel with brushes that turn, and foam on its roof.
    k.box(g, 9, 4.6, 0.5, '#5cc8ff', 0, 2.3, -2.6, 0.16);
    k.box(g, 9, 0.9, 0.5, '#5cc8ff', 0, 0.45, 2.6, 0.16);
    for (const x of [-4.2, 0, 4.2]) k.box(g, 0.6, 4.6, 0.5, '#5cc8ff', x, 2.3, 2.6, 0.14);
    k.box(g, 9, 0.1, 5, lit(k, '#a8e6ff'), 0, 0.1, 0, 0.02);
    k.box(g, 9.4, 0.7, 6.2, '#2f86ff', 0, 4.8, 0, 0.26);
    for (let i = 0; i < 14; i += 1)
      k.ball(g, 0.5 + (i % 3) * 0.24, i % 4 ? '#ffffff' : '#d5f3ff', -4.2 + i * 0.66, 5.3, Math.sin(i * 1.9) * 2);
    [
      [-2.1, '#ff5fa8'],
      [2.1, '#ffcf2e'],
    ].forEach(([x, c], i) => {
      for (const z of [-1.4, 1.4]) {
        const brush = spin(g, x, 2.2, z, 'y', i ? 2.4 : -2.4);
        k.drum(brush, 0.14, 0.14, 4, STEEL, 0, 0, 0, 10);
        for (let j = 0; j < 9; j += 1)
          k.box(brush, 1.5, 3.3, 0.14, j % 2 ? c : '#ffffff', 0, 0, 0, 0.04).rotation.y = (j / 9) * Math.PI;
      }
    });
    for (const [x, y, r] of [[-6, 1.2, 0.6], [-6.8, 2.6, 0.4], [6.1, 1.6, 0.5], [6.6, 3, 0.7]]) k.ball(g, r, lit(k, '#dff6ff'), x, y, 1); // prettier-ignore
  },
  tyres(k, g) {
    hall(k, g, 10, 4.6, 6.4, '#ffe9bd', '#2b3350');
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 3; j += 1) tyreRing(k, g, -3.2 + i * 2.1, 1.2 + j * 1.3, -2.4, 0.62);
    // The tyre on the roof is the biggest one in town.
    tyreRing(k, g, 0, 7.4, 0, 2.6);
    k.drum(g, 1.3, 1.3, 0.5, STEEL, 0, 7.4, 0, 30).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i += 1) k.box(g, 1.2, 0.34, 0.6, '#ffffff', Math.cos((i / 5) * TAU) * 0.62, 7.4 + Math.sin((i / 5) * TAU) * 0.62, 0, 0.08).rotation.z = (i / 5) * TAU; // prettier-ignore
    k.drum(g, 0.36, 0.36, 0.7, GOLD, 0, 7.4, 0, 20).rotation.x = Math.PI / 2;
    for (const [x, n] of [[-6.6, 3], [6.7, 4]]) for (let i = 0; i < n; i += 1) tyreRing(k, g, x, 0.3 + i * 0.56, 1.8, 1, true); // prettier-ignore
  },
  signs(k, g) {
    k.box(g, 8.4, 3.4, 4.4, '#ffd9a0', 0, 1.7, -2, 0.16);
    k.box(g, 9, 0.5, 5, '#22b573', 0, 3.6, -2, 0.16);
    k.box(g, 1.5, 2.3, 0.14, '#7a4a2c', 0, 1.15, 0.24, 0.08);
    for (const x of [-2.8, 2.8]) {
      k.box(g, 2, 1.5, 0.12, '#ffffff', x, 1.9, 0.22, 0.08);
      k.box(g, 1.7, 1.2, 0.16, lit(k, '#c9f1ff'), x, 1.9, 0.23, 0.05);
    }
    k.drum(g, 0.1, 0.1, 2.4, STEEL, 0, 5, -2, 10);
    k.box(g, 1.9, 1.1, 0.08, '#ffffff', 1, 5.7, -2, 0.03);
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) if ((i + j) % 2) k.box(g, 0.46, 0.52, 0.1, DARK, 0.3 + i * 0.47, 5.44 + j * 0.54, -2, 0.02); // prettier-ignore
    for (let i = 0; i < 5; i += 1) k.cone(g, 0.34, 0.9, i % 2 ? '#ffffff' : '#ff8a1f', -5 + i * 2.5, 0.45, 2.6, 18);
  },
  digger(k, g) {
    for (const [x, z, r] of [[-5, -1, 2.6], [-3, -2.4, 2], [-6.4, -2.6, 1.8]]) k.cone(g, r * 1.25, r * 1.1, '#e0b066', x, r * 0.52, z, 20); // prettier-ignore
    // A yellow digger with its arm up high.
    const c = '#ffb51e';
    for (const z of [-0.8, 0.8]) {
      k.box(g, 3.2, 0.8, 0.6, DARK, 1, 0.45, z, 0.36);
      for (let i = 0; i < 4; i += 1) k.drum(g, 0.24, 0.24, 0.7, STEEL, -0.1 + i * 0.74, 0.45, z, 16).rotation.x = Math.PI / 2;
    }
    k.box(g, 2.7, 0.9, 1.9, c, 1.2, 1.4, 0, 0.2);
    k.box(g, 1.2, 1.4, 1.2, c, 0.7, 2.4, 0.2, 0.16);
    k.box(g, 1.24, 0.8, 1.24, lit(k, '#c9f1ff'), 0.7, 2.6, 0.2, 0.1);
    k.limb(g, c, [-0.1, 1.8, -0.4], [-1.9, 4.4, -0.4], 0.26);
    k.limb(g, c, [-1.9, 4.4, -0.4], [-3.4, 3, -0.4], 0.2);
    k.limb(g, STEEL, [0.2, 2.6, -0.4], [-1, 3.7, -0.4], 0.12);
    k.box(g, 1.1, 0.8, 1.2, STEEL, -3.7, 2.7, -0.4, 0.2).rotation.z = 0.5;
    // A house that is not ready yet.
    for (const y of [0.6, 2.8, 5]) k.box(g, 5, 0.3, 4, '#c98645', 6.8, y, -2.6, 0.05);
    for (const x of [4.5, 6.8, 9.1]) for (const z of [-4.3, -0.9]) k.box(g, 0.28, 5, 0.28, '#e0a052', x, 2.6, z, 0.04);
    for (let i = 0; i < 5; i += 1) k.box(g, 0.9, 0.5, 0.5, '#e2643f', 5.2 + i * 0.95, 1, -0.9, 0.06);
    for (let i = 0; i < 4; i += 1) k.box(g, 0.9, 0.5, 0.5, '#d5573a', 5.7 + i * 0.95, 1.52, -0.9, 0.06);
  },
  bus(k, g) {
    // A long shelter, with two buses behind it.
    for (const x of [-4.6, 0, 4.6]) k.drum(g, 0.16, 0.16, 3.6, '#2f86ff', x, 1.8, 1, 14);
    k.box(g, 10.4, 0.36, 3.2, '#2f86ff', 0, 3.7, 0.6, 0.16);
    k.box(g, 9.4, 2.2, 0.12, lit(k, '#d9f4ff'), 0, 1.7, -0.6, 0.06);
    for (const x of [-2.4, 2.4]) {
      k.box(g, 3, 0.2, 0.8, '#c98645', x, 0.8, 0.1, 0.06);
      for (const s of [-1, 1]) k.box(g, 0.16, 0.8, 0.6, STEEL, x + s * 1.2, 0.4, 0.1, 0.04);
    }
    parked(k, g, 'bus', '#ef3b45', -3.6, 0.05, -3.4, 0);
    parked(k, g, 'bus', '#22b573', 3.6, 0.05, -3.4, 0);
    k.box(g, 1, 6.4, 1, '#ffffff', 6.8, 3.2, 0, 0.14);
    k.drum(g, 1.2, 1.2, 1.1, GOLD, 6.8, 6.8, 0, 34).rotation.x = Math.PI / 2;
    k.drum(g, 1, 1, 1.2, '#ffffff', 6.8, 6.8, 0, 34).rotation.x = Math.PI / 2;
    k.box(g, 0.14, 0.7, 1.26, DARK, 6.8, 7.1, 0, 0.03);
    k.box(g, 0.5, 0.14, 1.26, DARK, 7, 6.8, 0, 0.03);
  },
  ramp(k, g) {
    // The slope, and the arch with the flags at the end.
    hull(
      k,
      g,
      'slope',
      [
        [-6.4, 0],
        [-6.4, 3.2],
        [-5.2, 3.2],
        [0.4, 0],
      ],
      3,
      '#ff8a1f',
      { sharp: true, edge: 0.08 },
    );
    for (const s of [-1, 1]) k.box(g, 1.6, 0.8, 0.12, '#ffffff', -5.7, 3.6, s * 1.4, 0.05);
    for (let i = 0; i < 4; i += 1)
      k.box(g, 0.24, 0.02, 2.6, '#ffffff', -4.4 + i * 1.2, 2.82 - i * 0.69, 0, 0.01).rotation.z = -0.52;
    k.box(g, 7, 0.08, 3, '#69718f', 3.8, 0.05, 0, 0.02);
    parked(k, g, 'sports', '#ef3b45', 1.8, 0.1, 0, 0);
    for (const s of [-1, 1]) k.drum(g, 0.2, 0.2, 5, '#ffffff', 6.2, 2.5, s * 2, 14);
    for (let i = 0; i < 8; i += 1) for (let j = 0; j < 3; j += 1) k.box(g, 0.24, 0.5, 0.52, (i + j) % 2 ? DARK : '#ffffff', 6.2, 4.4 + j * 0.5, -1.84 + i * 0.525, 0.02); // prettier-ignore
  },
  parking(k, g) {
    // Three floors full of cars.
    for (let y = 0; y < 3; y += 1) {
      k.box(g, 11, 0.4, 7, '#dfe6f6', 0, 0.2 + y * 3, 0, 0.08);
      k.box(g, 11.1, 0.8, 0.24, ['#2f86ff', '#22b573', '#ffb51e'][y], 0, 0.8 + y * 3, 3.5, 0.1);
      for (const x of [-5.2, 0, 5.2])
        for (const z of [-3, 3]) if (y < 2) k.box(g, 0.44, 2.8, 0.44, '#c3cddf', x, 1.7 + y * 3, z, 0.08);
      ['#ef3b45', '#8b5cf6', '#ffb51e', '#22b573'].forEach((c, i) => {
        if ((i + y) % 4 !== 3)
          parked(k, g, ['mini', 'electric', 'sports'][(i + y) % 3], c, -3.8 + i * 2.5, 0.4 + y * 3, 0.6, -Math.PI / 2);
      });
    }
    k.box(g, 2.8, 2.8, 0.5, '#2f5fe0', 0, 9, -1, 0.3);
    // A big white P.
    k.box(g, 0.44, 2, 0.2, '#ffffff', -0.5, 9, -0.7, 0.06);
    k.hoop(g, 0.5, 0.2, '#ffffff', 0, 9.5, -0.7);
  },
  beach(k, g) {
    ['#ef3b45', '#ffcf2e', '#2f86ff', '#22b573'].forEach((c, i) => {
      const x = -5.4 + i * 3.1;
      k.box(g, 2.3, 2.6, 2.2, '#ffffff', x, 1.3, -1, 0.1);
      for (const q of [-0.8, 0, 0.8]) k.box(g, 0.42, 2.5, 2.26, c, x + q, 1.3, -1, 0.05);
      k.cone(g, 2, 1.3, c, x, 3.2, -1, 4).rotation.y = Math.PI / 4;
      k.box(g, 0.9, 1.7, 0.1, '#7a4a2c', x, 0.9, 0.16, 0.05);
    });
    // Parasols, a sandcastle and a ball.
    for (const [x, c] of [
      [-4, '#ff5fa8'],
      [3.4, '#5cc8ff'],
    ]) {
      k.drum(g, 0.07, 0.07, 2.8, '#ffffff', x, 1.4, 2.4, 10);
      for (let i = 0; i < 8; i += 1) {
        const part = k.egg(g, i % 2 ? c : '#ffffff', [x, 2.7, 2.4], [3, 0.8, 0.9]);
        part.rotation.y = (i / 8) * Math.PI;
      }
    }
    for (const [x, z] of [
      [-0.8, 1.6],
      [0.8, 1.6],
      [0, 2.6],
    ]) {
      k.drum(g, 0.44, 0.56, 1, '#e8c07a', x, 0.5, z, 14);
      k.cone(g, 0.5, 0.6, '#e0b066', x, 1.3, z, 14);
    }
    k.ball(g, 0.5, '#ef3b45', 5.4, 0.5, 2.6);
  },
};
// How far from the middle of the street it stands, and how much room it takes.
const PLACE = { garage: [17.5, 9], fuel: [17, 9], wash: [16.5, 8], tyres: [16.5, 9], signs: [17, 8], digger: [17, 10], bus: [16, 9], ramp: [16, 9], parking: [18, 9], beach: [16.5, 8] }; // prettier-ignore

const plate = (stage, canvas) => {
  const map = stage.own(new CanvasTexture(canvas));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return stage.own(new MeshBasicMaterial({ map, transparent: true, side: DoubleSide }));
};
export const FRIEND_OUT = 11.4; // from the middle of the street to where a friend waits
export function buildPlaces(stage) {
  const { k, low, solid, glow, scene, own } = stage,
    turning = [],
    taken = [], // [x, z, r]: where nothing else may stand
    friends = [];
  STOPS.forEach((stop, n) => {
    const { id, street, side } = stop,
      s = stopAt(stop, `${street}+`),
      [out, room] = PLACE[id],
      p = onStreet(street, s, side * out),
      face = Math.atan2(p.dz * side, -p.dx * side),
      g = new Group();
    LANDMARK[id](['garage', 'parking', 'bus', 'digger'].includes(id) ? low : k, g);
    bake(g, solid, glow);
    g.position.set(p.x, Math.max(0, heightAt(p.x, p.z)) - 0.02, p.z);
    g.rotation.y = face;
    scene.add(g);
    (g.userData.wheels ?? []).forEach((part) => part.userData.spin && turning.push(part));
    taken.push([p.x, p.z, room]);
    // Nothing tall on the other side: from there he is looked at.
    for (const along of [-11, 0, 11]) {
      const free = onStreet(street, s + along, side * -11);
      taken.push([free.x, free.z, 7]);
    }
    const near = onStreet(street, s, side * BAY);
    taken.push([near.x, near.z, 9]);
    // The round board with the picture, one towards each way he can come from.
    // Behind the car when it stands on the left, as cars do.
    const at = onStreet(street, s + side * 8.6, side * 11.6),
      sign = new Group();
    low.drum(sign, 0.1, 0.14, 3.2, '#ffffff', 0, 1.6, 0, 10);
    low.drum(sign, 1.34, 1.34, 0.2, GOLD, 0, 4.1, 0, 40).rotation.x = Math.PI / 2;
    bake(sign, solid, glow);
    sign.position.set(at.x, 0, at.z);
    // It stands a little towards the street, so that he can read it from the car and when he is there.
    sign.rotation.y = Math.atan2(at.dz * side - at.dx * side * 0.5, -at.dx * side - at.dz * side * 0.5);
    scene.add(sign);
    const paper = plate(stage, boardCanvas(id));
    for (const way of [-1, 1]) {
      const one = new Mesh(own(new CircleGeometry(1.2, 34)), paper);
      one.position.set(0, 4.1, way * 0.12);
      one.rotation.y = way < 0 ? Math.PI : 0;
      sign.add(one);
    }
    if (id === 'signs')
      ['children', 'round', 'stop', 'cow'].forEach((name, i) => {
        const one = new Mesh(own(new PlaneGeometry(2, 2)), plate(stage, signCanvas(name)));
        one.position.set([-6.4, -4.4, 4.4, 6.4][i], 3.2, 1.4);
        const post = low.drum(new Group(), 0.09, 0.09, 2.6, '#8a93ad', 0, 0, 0, 8);
        post.position.set(one.position.x, 1.2, 1.34);
        g.add(one, post);
      });
    // Two friends. The first one would like to come along.
    for (let i = 0; i < 2; i += 1) {
      // Fifteen friends for twenty places: nobody stands about twice near himself.
      const who = FRIENDS[(n + i * 10) % FRIENDS.length],
        spot = onStreet(street, s + (i ? -side * 5.8 : 0), side * (i ? 11.8 : FRIEND_OUT)),
        friend = bake(buildCritter(low, who), solid, glow);
      friend.position.set(spot.x, 0.07, spot.z);
      // Animals look along x, houses along z.
      friend.rotation.y = face - Math.PI / 2;
      friend.scale.setScalar(1.05);
      scene.add(friend);
      friends.push(Object.assign(friend, { stop: id, who }));
    }
  });
  // Who walks over the stripes: one friend for each, on its pavement.
  const walkers = Object.fromEntries(
    ZEBRAS.map(({ id }, i) => {
      const who = ['duck', 'sheep', 'pig'][i],
        g = bake(buildCritter(low, who), solid, glow);
      scene.add(g);
      return [id, Object.assign(g, { who })];
    }),
  );
  return {
    taken,
    friends,
    walkers,
    tick(dt, clock) {
      turning.forEach(({ rotation, userData }) => (rotation[userData.spin[0]] += userData.spin[1] * dt));
      [...friends, ...Object.values(walkers)].forEach((friend, i) =>
        friend.userData.wheels?.forEach((part) => {
          const { swing: q } = part.userData;
          if (q && !stage.reduced) part.rotation[q[0]] = Math.sin(clock * q[2] * (friend.busy ? 1.6 : 0.7) + q[3] + i) * q[1];
        }),
      );
    },
  };
}
