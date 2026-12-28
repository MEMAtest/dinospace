import { Group } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { buildAny } from '../critters/things.js';
import { thing } from './daySets.js';

// What there is to do at each moment of the day. Three things wait for a finger; each of them then
// flies from `at` to `to` and changes from the size `s0` to `s1`. `after` is what it has become.
// `chain`: they come one after the other, because the second one stands on the first.
const OUT = -Math.PI / 2, // looking at whoever is playing
  LEFT = OUT - 0.5,
  RIGHT = OUT + 0.5;
const of = (id, size, turn) => (k, g) => g.add(thing(k, id, size, turn));
const bit = (build, at, to, more) => ({ build, at, to: to ?? at, s0: 1, s1: 1, ...more });
const eat = (build, x, mouth) => bit(build, [x, 1, 0.3], mouth, { s1: 0 });

const parts = {
  pancakes(k, g) {
    k.drum(g, 0.62, 0.62, 0.06, '#ffffff', 0, 0.03, 0, 28);
    for (let i = 0; i < 4; i += 1) k.drum(g, 0.44, 0.46, 0.12, i % 2 ? '#e9ad5a' : '#d8923f', 0, 0.13 + i * 0.12, 0, 26);
    k.box(g, 0.26, 0.1, 0.26, '#ffe27a', 0, 0.6, 0, 0.03);
  },
  sandwich(k, g) {
    k.drum(g, 0.6, 0.6, 0.06, '#ffffff', 0, 0.03, 0, 28);
    k.box(g, 0.86, 0.16, 0.7, '#f3cf95', 0, 0.15, 0, 0.06);
    k.box(g, 0.92, 0.07, 0.76, '#5ec26a', 0, 0.26, 0, 0.03);
    k.box(g, 0.88, 0.08, 0.72, '#ff6b5d', 0, 0.33, 0, 0.03);
    k.box(g, 0.86, 0.16, 0.7, '#f3cf95', 0, 0.44, 0, 0.06);
  },
  curtain(k, g) {
    for (let i = 0; i < 5; i += 1) k.egg(g, i % 2 ? '#ff8fbb' : '#ffb3d0', [-0.44 + i * 0.22, 0, 0], [0.3, 2, 0.2]);
  },
  alarm(k, g) {
    const face = k.drum(g, 0.4, 0.4, 0.2, '#ef3b3b', 0, 0.48, 0, 26);
    face.rotation.x = Math.PI / 2;
    k.drum(g, 0.32, 0.32, 0.22, '#ffffff', 0, 0.48, 0, 26).rotation.x = Math.PI / 2;
    k.limb(g, '#24305c', [0, 0.48, 0.13], [0, 0.7, 0.13], 0.025);
    k.limb(g, '#24305c', [0, 0.48, 0.13], [-0.13, 0.42, 0.13], 0.025);
    for (const s of [-1, 1]) {
      k.ball(g, 0.16, '#ffd23c', s * 0.27, 0.9, 0);
      k.limb(g, '#24305c', [s * 0.2, 0.12, 0], [s * 0.28, 0, 0], 0.04);
    }
  },
  blanket(k, g) {
    k.box(g, 2.1, 0.5, 2.5, '#ff9326', 0, 0, 0, 0.22);
    for (const x of [-0.6, 0, 0.6]) k.box(g, 0.2, 0.52, 2.52, '#ffd23c', x, 0.01, 0, 0.08);
  },
  lampOn(k, g) {
    k.drum(g, 0.2, 0.24, 0.1, '#4a90f0', 0, 0.05, 0, 18);
    k.limb(g, '#4a90f0', [0, 0.1, 0], [0, 0.5, 0], 0.05);
    k.drum(g, 0.26, 0.42, 0.45, k.paint('#fff0a0', true), 0, 0.7, 0, 22);
  },
  lampOff(k, g) {
    k.drum(g, 0.2, 0.24, 0.1, '#4a90f0', 0, 0.05, 0, 18);
    k.limb(g, '#4a90f0', [0, 0.1, 0], [0, 0.5, 0], 0.05);
    k.drum(g, 0.26, 0.42, 0.45, '#9a93a8', 0, 0.7, 0, 22);
  },
  marshmallow(k, g) {
    k.drum(g, 0.25, 0.25, 0.32, '#ffd9e6', 0, 0.16, 0, 18);
    k.drum(g, 0.22, 0.22, 0.34, '#fff4f8', 0, 0.17, 0, 18);
  },
  mug(k, g) {
    k.drum(g, 0.62, 0.55, 0.9, '#4a90f0', 0, 0.45, 0, 28);
    k.drum(g, 0.53, 0.53, 0.06, '#7a4a2c', 0, 0.9, 0, 28);
    k.hoop(g, 0.26, 0.07, '#4a90f0', 0.68, 0.46, 0);
  },
  bowl(k, g) {
    k.drum(g, 0.85, 0.42, 0.62, '#4a90f0', 0, 0.31, 0, 30);
    k.drum(g, 0.76, 0.7, 0.08, '#fff0c9', 0, 0.6, 0, 30);
    k.limb(g, '#c98d52', [0.2, 0.6, 0], [0.85, 1.25, 0], 0.05);
  },
  basket(k, g) {
    k.drum(g, 0.72, 0.52, 0.55, '#c98d52', 0, 0.28, 0, 22);
    k.hoop(g, 0.7, 0.07, '#a8703f', 0, 0.55, 0).rotation.x = Math.PI / 2;
    k.hoop(g, 0.62, 0.05, '#a8703f', 0, 0.56, 0);
  },
  strawberry(k, g) {
    const red = k.cone(g, 0.3, 0.56, '#ef3b4b', 0, 0.3, 0, 18);
    red.rotation.x = Math.PI;
    k.ball(g, 0.29, '#ef3b4b', 0, 0.52, 0);
    for (let i = 0; i < 5; i += 1)
      k.egg(g, '#4fae57', [Math.cos((i / 5) * TAU) * 0.16, 0.77, Math.sin((i / 5) * TAU) * 0.16], [0.26, 0.06, 0.14]);
  },
  basecastle(k, g) {
    k.box(g, 2.4, 0.9, 1.5, '#e8bd6a', 0, 0.45, 0, 0.08);
    for (let i = 0; i < 5; i += 1) k.box(g, 0.3, 0.24, 1.5, '#e8bd6a', -1 + i * 0.5, 1, 0, 0.03);
    k.box(g, 0.6, 0.62, 0.1, '#a87a35', 0, 0.32, 0.74, 0.08);
  },
  towers(k, g) {
    for (const x of [-1.15, 1.15]) {
      k.drum(g, 0.45, 0.52, 1.8, '#f0c97c', x, 0.9, 0, 20);
      k.cone(g, 0.6, 0.7, '#e8a552', x, 2.12, 0, 20);
    }
  },
  flag(k, g) {
    k.limb(g, '#ffffff', [0, 0, 0], [0, 1.4, 0], 0.04);
    k.box(g, 0.75, 0.46, 0.05, '#ef3b4b', 0.4, 1.14, 0, 0.02);
  },
  snowball(k, g) {
    k.ball(g, 0.7, '#ffffff', 0, 0, 0);
    for (const y of [-0.15, 0.2]) k.ball(g, 0.07, '#24305c', -0.02, y, 0.68);
    for (const s of [-1, 1]) k.limb(g, '#8a5a34', [s * 0.6, 0.1, 0], [s * 1.25, 0.5, 0], 0.05);
  },
  snowhead(k, g) {
    k.ball(g, 0.5, '#ffffff', 0, 0, 0);
    for (const s of [-1, 1]) k.ball(g, 0.07, '#24305c', s * 0.17, 0.12, 0.45);
    k.cone(g, 0.09, 0.5, '#ff9326', 0, -0.02, 0.66, 12).rotation.x = Math.PI / 2;
  },
  tophat(k, g) {
    k.drum(g, 0.55, 0.55, 0.08, '#2c3350', 0, 0.04, 0, 26);
    k.drum(g, 0.36, 0.36, 0.55, '#2c3350', 0, 0.32, 0, 26);
    k.drum(g, 0.37, 0.37, 0.12, '#ef3b4b', 0, 0.16, 0, 26);
  },
  sledge(k, g) {
    for (const z of [-0.55, 0.55]) k.box(g, 3.2, 0.12, 0.14, '#ef3b4b', 0, 0.1, z, 0.05);
    for (const x of [-1, 0, 1]) for (const z of [-0.55, 0.55]) k.box(g, 0.12, 0.4, 0.12, '#ef3b4b', x, 0.3, z, 0.03);
    for (const z of [-0.42, 0, 0.42]) k.box(g, 3, 0.1, 0.36, '#d79a5b', 0, 0.54, z, 0.03);
    k.limb(g, '#ef3b4b', [1.6, 0.12, 0.55], [1.85, 0.6, 0], 0.06);
    k.limb(g, '#ef3b4b', [1.6, 0.12, -0.55], [1.85, 0.6, 0], 0.06);
  },
  mitten(k, g) {
    k.egg(g, '#4a90f0', [0, 0.36, 0], [0.5, 0.66, 0.26]);
    k.egg(g, '#4a90f0', [0.27, 0.3, 0], [0.2, 0.36, 0.2]);
    k.drum(g, 0.2, 0.2, 0.18, '#ffffff', 0, 0.06, 0, 16);
  },
  tractor(k, g) {
    const wheel = (x, z, r) => {
      const t = k.drum(g, r, r, 0.34, '#37405c', x, r, z, 24);
      t.rotation.x = Math.PI / 2;
      k.drum(g, r * 0.5, r * 0.5, 0.38, '#ffd23c', x, r, z, 18).rotation.x = Math.PI / 2;
    };
    k.box(g, 1.7, 0.75, 0.9, '#2f9e44', 1, 1, 0, 0.14);
    k.box(g, 1.2, 0.5, 1.1, '#2f9e44', -0.35, 0.85, 0, 0.1);
    k.limb(g, '#37405c', [1.4, 1.3, 0], [1.4, 1.95, 0], 0.08);
    k.eyes(g, 1.85, 1.1, 0.2, 0.12);
    k.smile(g, 0.14, 1.87, 0.82, '#ffffff');
    for (const z of [-0.65, 0.65]) wheel(-0.45, z, 0.75);
    for (const z of [-0.55, 0.55]) wheel(1.35, z, 0.45);
    // The trailer behind it.
    k.box(g, 0.7, 0.12, 0.16, '#37405c', -1.35, 0.55, 0, 0.03);
    k.box(g, 2.6, 0.2, 1.5, '#d8433b', -2.95, 0.75, 0, 0.05);
    for (const z of [-0.72, 0.72]) k.box(g, 2.6, 0.4, 0.1, '#d8433b', -2.95, 1, z, 0.03);
    for (const z of [-0.8, 0.8]) wheel(-3, z, 0.48);
  },
  bale(k, g) {
    k.drum(g, 0.44, 0.44, 0.75, '#f0c651', 0, 0.44, 0, 20).rotation.x = Math.PI / 2;
    k.drum(g, 0.24, 0.24, 0.77, '#d3a236', 0, 0.44, 0, 18).rotation.x = Math.PI / 2;
  },
  kite(colour, tail) {
    return (k, g) => {
      const face = k.box(g, 0.95, 0.95, 0.08, colour, 0, 0.75, 0, 0.03);
      face.rotation.z = TAU / 8;
      k.box(g, 0.08, 1.3, 0.1, '#ffffff', 0, 0.75, 0, 0.02);
      k.box(g, 1.3, 0.08, 0.1, '#ffffff', 0, 0.75, 0, 0.02);
      for (let i = 0; i < 4; i += 1) k.egg(g, tail, [Math.sin(i * 1.8) * 0.14, -0.1 - i * 0.25, 0], [0.3, 0.12, 0.1]);
    };
  },
  balloon(colour) {
    return (k, g) => {
      k.egg(g, colour, [0, 1.5, 0], [0.85, 1.05, 0.85]);
      k.cone(g, 0.1, 0.14, colour, 0, 0.94, 0, 10);
      k.limb(g, '#ffffff', [0, 0, 0], [0, 0.92, 0], 0.018);
      k.ball(g, 0.09, '#ffffff', -0.2, 1.74, 0.34);
    };
  },
  candle(lit) {
    return (k, g) => {
      k.drum(g, 0.08, 0.08, 0.5, '#8fd3ff', 0, 0.25, 0, 14);
      if (lit) {
        k.egg(g, k.paint('#ff9a26', true), [0, 0.68, 0], [0.22, 0.4, 0.22]);
        k.egg(g, k.paint('#fff3a0', true), [0, 0.64, 0.05], [0.12, 0.22, 0.16]);
      }
    };
  },
  cake(k, g) {
    k.drum(g, 1.25, 1.25, 0.08, '#ffffff', 0, 0.04, 0, 34);
    k.drum(g, 1.08, 1.08, 0.6, '#ff8fbb', 0, 0.38, 0, 34);
    k.drum(g, 1.1, 1.1, 0.14, '#ffffff', 0, 0.7, 0, 34);
    for (let i = 0; i < 12; i += 1)
      k.ball(g, 0.11, '#ffffff', Math.cos((i / 12) * TAU) * 1.08, 0.14, Math.sin((i / 12) * TAU) * 1.08);
    for (let i = 0; i < 9; i += 1)
      k.ball(g, 0.09, '#ef3b4b', Math.cos((i / 9) * TAU) * 0.86, 0.8, Math.sin((i / 9) * TAU) * 0.86);
  },
  gift(colour, band) {
    return (k, g) => {
      k.box(g, 0.95, 0.8, 0.95, colour, 0, 0.4, 0, 0.05);
      k.box(g, 0.2, 0.82, 0.97, band, 0, 0.41, 0, 0.02);
      k.box(g, 1.04, 0.2, 1.04, colour, 0, 0.85, 0, 0.04);
      for (const s of [-1, 1]) k.egg(g, band, [s * 0.2, 1.05, 0], [0.4, 0.22, 0.16], s * 0.4);
    };
  },
  scoop(colour) {
    return (k, g) => {
      k.ball(g, 0.6, colour, 0, 0, 0);
      for (let i = 0; i < 7; i += 1) k.ball(g, 0.16, colour, Math.cos((i / 7) * TAU) * 0.5, -0.32, Math.sin((i / 7) * TAU) * 0.5);
    };
  },
  egg(k, g) {
    k.egg(g, '#fff1dc', [0, 0.26, 0], [0.4, 0.54, 0.4]);
  },
  logs(k, g) {
    for (const [a, z] of [
      [0.4, 0],
      [-0.4, 0.1],
    ])
      k.limb(g, '#8a5a34', [-0.75, 0.16, -Math.sin(a) * 0.5 + z], [0.75, 0.16, Math.sin(a) * 0.5 + z], 0.15);
  },
  morelogs(k, g) {
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU + 0.5;
      k.limb(g, '#a8703f', [Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.5], [Math.cos(a) * 0.08, 1.05, Math.sin(a) * 0.08], 0.12);
    }
  },
  flames(k, g) {
    k.cone(g, 0.55, 1.6, k.paint('#ff7a1f', true), 0, 0.95, 0, 14);
    k.cone(g, 0.36, 1.1, k.paint('#ffc02e', true), 0.06, 0.8, 0.18, 14);
    k.cone(g, 0.2, 0.7, k.paint('#fff3a0', true), 0, 0.65, 0.32, 14);
  },
  mat(k, g) {
    k.drum(g, 1.5, 1.5, 0.1, '#6b4fb3', 0, 0.05, 0, 6);
  },
  poles(k, g) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU + 0.3;
      k.limb(g, '#e2ad70', [Math.cos(a) * 1.25, 0, Math.sin(a) * 1.1], [-Math.cos(a) * 0.12, 2.75, -Math.sin(a) * 0.12], 0.07);
    }
  },
  // A star that is still asleep, and the same one shining.
  star(lit) {
    return (k, g) => {
      const one = thing(k, 'star', 1, OUT);
      one.position.y = -0.5;
      one.traverse((m) => {
        if (m.isMesh && !lit) m.material = k.paint('#8e9ccc');
        else if (m.isMesh && m.geometry.type.startsWith('Extrude')) m.material = k.paint('#ffe24d', true);
      });
      g.add(one);
    };
  },
  banana(k, g) {
    const at = (a) => [Math.cos(a) * 0.62, 0.68 + Math.sin(a) * 0.62, 0];
    for (let i = 0; i < 7; i += 1)
      k.limb(
        g,
        '#ffd93b',
        at(Math.PI * (1.12 + i * 0.105)),
        at(Math.PI * (1.12 + (i + 1) * 0.105)),
        0.17 - Math.abs(i - 3) * 0.018,
      );
    k.limb(g, '#7a4c2c', at(Math.PI * 1.855), at(Math.PI * 1.93), 0.07);
    k.ball(g, 0.08, '#7a4c2c', ...at(Math.PI * 1.1));
  },
  ringfloat(k, g) {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      k.limb(
        g,
        i % 2 ? '#ffffff' : '#ff5d3a',
        [Math.cos(a) * 0.42, 0.6 + Math.sin(a) * 0.42, 0],
        [Math.cos(a + TAU / 8) * 0.42, 0.6 + Math.sin(a + TAU / 8) * 0.42, 0],
        0.17,
      );
    }
  },
  woolhat(k, g) {
    k.egg(g, '#e5388a', [0, 0.3, 0], [0.9, 0.84, 0.9]);
    k.hoop(g, 0.4, 0.11, '#ffffff', 0, 0.14, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.17, '#ffffff', 0, 0.8, 0);
  },
  sail(k, g) {
    const boat = buildAny(k, 'boat');
    boat.scale.setScalar(2.1);
    g.add(boat);
  },
};
// Where the brothers sit at a table, and their mouths.
const AT_TABLE = { me: [-1, 0.18, -1.15, OUT], bro: [1.1, 0.18, -1.2, OUT] },
  MOUTH = [-1, 1.55, -0.6],
  STAND = { me: [-3, 0.05, 0.2, RIGHT], bro: [-4.1, 0.05, -0.4, RIGHT] };
const BED = { me: [-1.62, 0.55, -1.45, 0, 'lie'], bro: [-1.75, 0.55, -2.6, 0, 'lie'] };

export const SCENES = {
  wake: {
    ...BED,
    asleep: true,
    then: { me: [0.9, 0.18, 0.2, OUT], bro: [2.4, 0.18, -0.4, OUT] },
    bits: [
      bit(parts.alarm, [0.25, 0.92, -2.8], null, { ring: true }),
      bit(parts.curtain, [1.9, 2.7, -3.4], [3.3, 2.7, -3.4], { wide: 0.35 }),
      bit(parts.blanket, [-1.95, 0.95, -2], [-1.95, 0.4, 0.2], { s1: 0.5 }),
    ],
  },
  sleep: {
    ...BED,
    then: { ...BED, asleep: true },
    dark: true,
    bits: [
      bit(of('teddy', 0.95, -0.9), [2.2, 0.2, -0.2], [-3.1, 1, -0.95], { s1: 0.8 }),
      bit(parts.blanket, [1.1, 0.5, 0.6], [-1.95, 0.95, -2], { s0: 0.5 }),
      bit(parts.lampOn, [0.25, 0.92, -2.8], null, { after: parts.lampOff }),
    ],
  },
  breakfast: {
    ...AT_TABLE,
    bits: [eat(parts.pancakes, 0, MOUTH), eat(parts.banana, -2.1, MOUTH), eat(of('milk', 0.95), 2.1, MOUTH)],
  },
  cocoa: {
    ...AT_TABLE,
    extra: (k, g) => {
      const m = new Group();
      parts.mug(k, m);
      m.position.set(0, 1, 0.3);
      g.add(m);
    },
    bits: [-2.2, -1.3, 1.6].map((x, i) =>
      bit(parts.marshmallow, [x, 1, 0.4], [-0.25 + i * 0.25, 1.82, 0.3 + (i % 2) * 0.2], { s1: 0.75 }),
    ),
  },
  bake: {
    ...AT_TABLE,
    extra: (k, g) => {
      const m = new Group();
      parts.bowl(k, m);
      m.position.set(0, 1, 0.2);
      g.add(m);
    },
    bits: [
      bit(parts.egg, [-2.1, 1, 0.4], [0, 1.6, 0.2], { s1: 0 }),
      bit(of('milk', 0.95), [1.6, 1, 0.4], [0, 1.6, 0.2], { s1: 0 }),
      bit(parts.strawberry, [2.4, 1, 0.3], [0, 1.6, 0.2], { s1: 0 }),
    ],
    prize: { at: [0, 1, 0.3], build: parts.cake, over: true },
  },
  schoolbus: {
    ...STAND,
    ride: { build: of('bus', 4.3), at: [1.3, 0.05, -1.9], inside: true },
    bits: [
      bit(of('book', 0.95, OUT), [-1.2, 0.1, 0.9], [-3.4, 0.9, 0.2], { s1: 0 }),
      bit(of('apple', 0.75), [0.6, 0.1, 1], [-3.4, 0.9, 0.2], { s1: 0 }),
      bit(of('ball', 0.8), [2.4, 0.1, 0.9], [-3.4, 0.9, 0.2], { s1: 0 }),
    ],
  },
  train: {
    me: [-3.2, 0.32, 0.2, RIGHT],
    bro: [-4.3, 0.32, -0.3, RIGHT],
    ride: { build: of('steamtrain', 5.4), at: [0.7, 0.2, -2.4], inside: true },
    bits: [
      bit(of('bag', 0.95), [-1.4, 0.32, 0.3], [-1, 1.6, -2.4], { s1: 0 }),
      bit(of('ball', 0.8), [0.5, 0.32, 0.4], [-1, 1.6, -2.4], { s1: 0 }),
      bit(of('net', 1.3, OUT), [2.4, 0.32, 0.3], [-1, 1.6, -2.4], { s1: 0 }),
    ],
  },
  lunch: {
    ...AT_TABLE,
    bits: [eat(parts.sandwich, 0, MOUTH), eat(of('apple', 0.7), -2.1, MOUTH), eat(of('milk', 0.95), 2.1, MOUTH)],
  },
  kite: {
    me: [-1, 0.05, -0.6, OUT],
    bro: [1.2, 0.05, -0.9, OUT],
    bits: [
      bit(parts.kite('#ff5d5d', '#ffd23c'), [-2.9, 0.75, 0.4], [-2.6, 3.4, -2.2], { fly: true }),
      bit(parts.kite('#4a90f0', '#ffffff'), [0.1, 0.75, 0.9], [0.1, 4, -2.6], { fly: true }),
      bit(parts.kite('#ffd23c', '#e5388a'), [3, 0.75, 0.4], [2.8, 3.4, -2.2], { fly: true }),
    ],
  },
  castle: {
    me: [-2.9, 0.1, -0.3, RIGHT],
    bro: [2.6, 0.1, -0.6, LEFT],
    chain: true,
    bits: [
      bit(parts.basecastle, [-0.6, 0.1, 1], [0, 0.1, -1.3], { s0: 0.6 }),
      bit(parts.towers, [0, 0.1, 1.1], [0, 0.1, -1.4], { s0: 0.6 }),
      bit(parts.flag, [0.6, 0.1, 1], [0, 1.1, -1.4], { s0: 0.9 }),
    ],
  },
  icecream: {
    me: [0.4, 0.1, -0.4, 0.1],
    bro: [3.9, 0.1, -0.8, Math.PI],
    chain: true,
    bits: [
      bit(parts.scoop('#ff9ec4'), [-1.6, 0.75, 0.6], [2.2, 2.35, -1.2]),
      bit(parts.scoop('#fff2c4'), [-1.6, 0.75, 0.6], [2.2, 3.05, -1.2], { s1: 0.86 }),
      bit(parts.scoop('#8b5a3c'), [-1.6, 0.75, 0.6], [2.2, 3.66, -1.2], { s1: 0.72 }),
    ],
  },
  bath: {
    me: [-1.4, 0.72, -1.5, OUT],
    bro: [0.8, 0.86, -1.5, OUT],
    bits: [
      bit(of('duck', 1, -0.7), [-2.6, 0.15, 0.6], [-2.35, 1.3, -1.1], { s1: 0.8 }),
      bit(of('boat', 1.1), [0.1, 0.15, 0.7], [-0.3, 1.25, -0.95], { s1: 0.8 }),
      bit(of('turtle', 1.1, -0.6), [2.8, 0.15, 0.4], [1.8, 1.25, -1.1], { s1: 0.75 }),
    ],
  },
  snowman: {
    me: [-2, 0.05, -0.5, RIGHT],
    bro: [3.1, 0.05, -0.8, LEFT],
    chain: true,
    bits: [
      bit(parts.snowball, [0.4, 0.7, 0.9], [0.6, 1.95, -1.7]),
      bit(parts.snowhead, [0.4, 0.6, 0.9], [0.6, 2.95, -1.7]),
      bit(parts.tophat, [0.4, 0.1, 0.9], [0.6, 3.36, -1.7]),
    ],
  },
  sledge: {
    ...STAND,
    ride: {
      build: parts.sledge,
      at: [1.2, 0.1, -1.4],
      seats: [
        [0.55, 0.75, 0],
        [-0.75, 0.75, 0],
      ],
      snow: true,
    },
    bits: [
      bit(parts.woolhat, [-1.2, 0.1, 0.9], [-3, 1.2, 0.2], { s1: 0 }),
      bit(parts.mitten, [0.6, 0.15, 1], [-3, 1, 0.2], { s1: 0 }),
      bit(parts.mitten, [2.3, 0.15, 0.9], [-3, 1, 0.2], { s1: 0 }),
    ],
  },
  balloons: {
    me: [-1, 0.05, -1.3, OUT],
    bro: [1.1, 0.05, -1.4, OUT],
    bits: [
      bit(parts.balloon('#ff3b46'), [-2.1, 1, 0.2], [-3.1, 2.1, -2.4], { fly: true }),
      bit(parts.balloon('#2f7df0'), [0, 1, 0.3], [0, 2.5, -2.6], { fly: true }),
      bit(parts.balloon('#ffd21f'), [2.1, 1, 0.2], [3.1, 2.1, -2.4], { fly: true }),
    ],
  },
  candles: {
    me: [-1.5, 0.05, -1.3, RIGHT],
    bro: [1.5, 0.05, -1.35, LEFT],
    extra: (k, g) => {
      const m = new Group();
      parts.cake(k, m);
      m.position.set(0, 1, 0.1);
      g.add(m);
    },
    bits: [-0.6, 0, 0.6].map((x, i) =>
      bit(parts.candle(true), [x, 1.76, 0.1 + (i % 2) * 0.3], null, { after: parts.candle(false), puff: true }),
    ),
  },
  presents: {
    me: [-1, 0.05, -1.3, OUT],
    bro: [1.1, 0.05, -1.4, OUT],
    bits: [
      bit(parts.gift('#4a90f0', '#ffd23c'), [-1.9, 1, 0.15], null, { after: of('robot', 1.25, -1.2) }),
      bit(parts.gift('#ef3b4b', '#ffffff'), [0, 1, 0.3], null, { after: of('dinosaur', 1.25, -0.7) }),
      bit(parts.gift('#5ec26a', '#e5388a'), [1.9, 1, 0.15], null, { after: of('car', 1.4, -0.4) }),
    ],
  },
  hens: {
    me: [-2.9, 0.05, -0.2, RIGHT],
    bro: [-4.1, 0.05, -0.9, RIGHT],
    extra: (k, g) => {
      const m = new Group();
      parts.basket(k, m);
      m.position.set(-1.4, 0.05, 0.6);
      g.add(m);
    },
    bits: [0.3, 1.9, 3.5].map((x, i) =>
      bit(parts.egg, [x, 0.5, -1.6], [-1.65 + i * 0.25, 0.42, 0.6 + (i % 2) * 0.2], { s0: 1.15, s1: 0.8 }),
    ),
  },
  apples: {
    me: [-1.9, 0.05, -0.4, RIGHT],
    bro: [2.4, 0.05, -0.7, LEFT],
    extra: (k, g) => {
      const m = new Group();
      parts.basket(k, m);
      m.position.set(0.3, 0.05, 0.5);
      g.add(m);
    },
    bits: [
      [-3.1, 3, -1.9],
      [0.2, 3.3, -2.3],
      [3.8, 2.9, -1.9],
    ].map((at, i) => bit(of('apple', 0.85), at, [0.02 + i * 0.28, 0.4, 0.45 + (i % 2) * 0.2], { s1: 0.7 })),
  },
  tractor: {
    me: [-3.6, 0.05, 0.4, RIGHT],
    bro: [3.7, 0.05, -0.2, LEFT],
    ride: {
      build: parts.tractor,
      at: [1.7, 0.05, -2],
      seats: [
        [-0.35, 1.05, 0],
        [-2.1, 1, 0],
      ],
    },
    bits: [-1.6, 0.4, 2.3].map((x, i) =>
      bit(parts.bale, [x, 0.05, 0.9], [-2.35 + i * 0.95, i === 1 ? 1.65 : 0.9, -2], { s1: 0.95, aboard: true }),
    ),
  },
  sheep: {
    me: [-3.7, 0.05, 0.1, RIGHT],
    bro: [3.9, 0.05, 0, LEFT],
    bits: [
      [-2, -0.7],
      [0.2, -0.2],
      [2.3, -0.8],
    ].map(([x, z], i) =>
      bit(of('sheep', 1.7, -0.7 - i * 0.3), [x, 0.05, z - 0.6], null, { after: of('shorn', 1.45, -0.7 - i * 0.3), wool: true }),
    ),
  },
  boat: {
    me: [-2.6, 0.38, -0.4, RIGHT],
    bro: [-4, 0.05, 0.4, RIGHT],
    ride: {
      build: parts.sail,
      at: [1.2, 0, -3],
      seats: [
        [0.75, 1, 0.5],
        [-0.95, 1, 0.5],
      ],
    },
    bits: [
      bit(of('bag', 0.95), [-1, 0.1, 0.9], [1.2, 1.4, -3], { s1: 0 }),
      bit(parts.ringfloat, [0.8, 0.1, 1], [1.2, 1.4, -3], { s1: 0 }),
      bit(parts.banana, [2.6, 0.1, 0.8], [1.2, 1.4, -3], { s1: 0 }),
    ],
  },
  tent: {
    me: [-2.9, 0.05, -0.4, RIGHT],
    bro: [2.7, 0.05, 0.3, LEFT],
    chain: true,
    bits: [
      bit(parts.mat, [0, 0.1, 1.1], [0, 0.05, -1.9], { s0: 0.5 }),
      bit(parts.poles, [0, 0.1, 1], [0, 0.1, -1.9], { s0: 0.5 }),
      bit(of('tent', 3.3, -0.5), [0, 0.1, 1], [0, 0.1, -1.9], { s0: 0.4 }),
    ],
  },
  fire: {
    me: [-2.6, 0.32, -0.8, 0.1, 'sit'],
    bro: [2.6, 0.34, -0.8, Math.PI - 0.1, 'sit'],
    chain: true,
    bits: [
      bit(parts.logs, [0, 0.1, 1], [0, 0.05, -0.9]),
      bit(parts.morelogs, [0, 0.1, 1], [0, 0.1, -0.9]),
      bit(parts.flames, [0, 0.1, 1], [0, 0.15, -0.9], { s0: 0.55 }),
    ],
  },
  stars: {
    me: [-1.4, 0.05, 0, OUT],
    bro: [0.2, 0.05, -0.3, OUT],
    bits: [
      [-2.9, 3.6],
      [0, 4.1],
      [2.4, 3.7],
    ].map(([x, y]) => bit(parts.star(false), [x, y, -2.6], null, { after: parts.star(true), s0: 1.15, s1: 1.5 })),
  },
};
