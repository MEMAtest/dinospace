import { Group } from 'three';
import { sculpt } from '../../shared/sculpt.js';
import { INK } from '../worldquest/questKit.js';

// Ears, noses, hats and manes, modelled round a real head: one unit is ten centimetres, x to the right, y up, z towards
// who is looking. The eyes are at y 0.26, the tip of the nose at [0, -0.11, 0.75], the lips at y -0.43, the hair at y 0.9.
const lump = (colour, at, r, melt, turn) => ({ colour, at, r, melt, turn });
const coat = (colour, at, r, soft = 0.08, turn = 0) => ({ colour, at, r, soft, turn });
const limb = (colour, from, to, thick, melt = 0.06) => ({ colour, from, to, thick, melt });
const both = (make) => [-1, 1].map(make).flat();
const CELL = 0.046;

// A pair of ears. `at` is where they grow; they lean outwards by `lean` and go up when he lifts his eyebrows.
function ears(k, g, id, [x, y, z], lumps, paint = () => [], { lean = 0.3, lift = 0.3, flop = 1, axis = 'z' } = {}) {
  for (const s of [-1, 1]) {
    const ear = k.part(g, [s * x, y, z], ['x', 0, 0, 0]);
    ear.userData.ear = { s, lean, lift, flop, axis };
    sculpt(k, ear, `${id}${s}`, lumps(s), paint(s), CELL);
  }
}
const round = (k, g, id, [main, light, dark], { r = 0.24, tip = null, inner = light } = {}) =>
  ears(
    k,
    g,
    `f-ear-${id}-${main}`,
    [0.66, 1.0, -0.12],
    () => [lump(main, [0, 0.12, 0], [r, r, r * 0.52])],
    () => [
      ...(tip ? [coat(dark, [0, 0.12 + r * 0.75, 0], [r * 1.05, r * 0.5, r], 0.07)] : []),
      coat(inner, [0, 0.12, r * 0.5], [r * 0.56, r * 0.56, r * 0.42], 0.05),
    ],
  );
const pointed = (
  k,
  g,
  id,
  [main, light, dark],
  { high = 0.5, wide = 0.24, tip = main, at = [0.52, 1.02, -0.05], lean = 0.24 } = {},
) =>
  ears(
    k,
    g,
    `f-tip-${id}-${main}`,
    at,
    () => [limb(main, [0, -0.06, 0], [0, high, 0], [wide, 0.05])],
    () => [
      ...(tip === dark ? [coat(dark, [0, high, 0], [0.17, 0.17, 0.16], 0.08)] : []),
      coat(light, [0, high * 0.26, 0.2], [wide * 0.55, high * 0.42, 0.13], 0.05),
    ],
    { lean },
  );

export const TOPS = Object.freeze({
  lion: (k, g, t) => round(k, g, 'lion', t),
  tiger: (k, g, t) => round(k, g, 'tiger', t, { tip: true }),
  panda: (k, g, [, light, dark]) => round(k, g, 'panda', [dark, light, dark], { r: 0.29, inner: dark }),
  bunny: (k, g, [main, light]) =>
    ears(
      k,
      g,
      `f-bunny-${main}`,
      [0.32, 1.02, -0.1],
      () => [limb(main, [0, -0.08, 0], [0, 0.46, 0], [0.13, 0.185]), limb(main, [0, 0.46, 0], [0, 0.98, 0], [0.185, 0.085])],
      () => [coat(light, [0, 0.48, 0.16], [0.1, 0.42, 0.11], 0.05)],
      { lean: 0.13, lift: -0.12, flop: 1.5 },
    ),
  fox: (k, g, t) => pointed(k, g, 'fox', t, { high: 0.62, wide: 0.29, tip: t[2] }),
  dog: (k, g, [main, , dark]) =>
    ears(
      k,
      g,
      `f-dog-${main}`,
      [0.58, 0.96, -0.02],
      (s) => [
        limb(main, [0, 0, 0], [s * 0.24, -0.02, 0], [0.16, 0.2]),
        limb(main, [s * 0.24, -0.02, 0], [s * 0.4, -0.62, 0.06], [0.2, 0.23], 0.1),
      ],
      (s) => [coat(dark, [s * 0.42, -0.7, 0.06], [0.3, 0.26, 0.3], 0.18)],
      { lean: 0, lift: -0.55, flop: 1.6 },
    ),
  elephant: (k, g, [main, light]) =>
    ears(
      k,
      g,
      `f-ele-${main}`,
      [0.72, 0.42, -0.28],
      (s) => [lump(main, [s * 0.5, 0.12, 0], [0.58, 0.62, 0.085]), lump(main, [s * 0.4, -0.36, 0], [0.36, 0.4, 0.075], 0.16)],
      (s) => [
        coat(light, [s * 0.52, 0.06, 0.1], [0.4, 0.46, 0.09], 0.09),
        coat(light, [s * 0.42, -0.34, 0.1], [0.23, 0.28, 0.09], 0.09),
      ],
      { lean: 0, lift: 0.5, flop: 1.2, axis: 'y' },
    ),
  owl(k, g, [main, light, dark]) {
    ears(
      k,
      g,
      `f-owl-${main}`,
      [0.46, 0.92, 0],
      (s) => [
        limb(main, [0, 0, 0], [s * 0.22, 0.44, -0.06], [0.24, 0.045]),
        limb(dark, [-s * 0.12, -0.02, 0.06], [s * 0.06, 0.3, 0.02], [0.17, 0.04]),
      ],
      () => [],
      { lean: 0.12, lift: -0.3 },
    );
    // Feathers over the forehead.
    sculpt(
      k,
      g,
      `f-brow-${main}`,
      [-2, -1, 0, 1, 2].map((i) =>
        limb(
          i % 2 ? light : main,
          [i * 0.17, 0.98, 0.24 - Math.abs(i) * 0.05],
          [i * 0.13, 0.72 + Math.abs(i) * 0.045, 0.5 - Math.abs(i) * 0.05],
          [0.13, 0.05],
          0.03,
        ),
      ),
      [],
      CELL,
    );
  },
  frog(k, g, [main]) {
    ears(
      k,
      g,
      `f-frog-${main}`,
      [0.42, 0.98, 0.08],
      () => [lump(main, [0, 0.12, 0], [0.31, 0.31, 0.27])],
      () => [],
      { lean: 0.12, lift: 0.1, flop: 0.35 },
    );
    for (const eye of g.userData.wheels.filter((part) => part.userData.ear)) {
      k.egg(eye, '#ffffff', [0, 0.16, 0.17], [0.44, 0.44, 0.3]);
      k.egg(eye, INK, [0, 0.16, 0.27], [0.25, 0.28, 0.16]);
      k.ball(eye, 0.045, '#ffffff', 0.05, 0.23, 0.345, true);
    }
  },
  dino(k, g, [main, light, dark]) {
    const knobs = Array.from({ length: 11 }, (_, i) => {
      const a = -0.42 + (i / 10) * (Math.PI + 0.84);
      return lump(dark, [Math.cos(a) * 1.24, 0.46 + Math.sin(a) * 1.18, -0.36], [0.14, 0.14, 0.12], 0.05);
    });
    sculpt(
      k,
      g,
      `f-frill-${main}`,
      [lump(main, [0, 0.46, -0.4], [1.24, 1.18, 0.13]), ...knobs],
      Array.from({ length: 7 }, (_, i) => {
        const a = 0.1 + (i / 6) * (Math.PI - 0.2);
        return coat(light, [Math.cos(a) * 0.98, 0.46 + Math.sin(a) * 0.93, -0.28], [0.13, 0.13, 0.12], 0.05);
      }),
      0.06,
    );
    ears(
      k,
      g,
      'f-horn',
      [0.36, 0.86, 0.3],
      (s) => [
        limb('#fff1cf', [0, -0.06, 0], [s * 0.05, 0.28, 0.16], [0.15, 0.1]),
        limb('#fff1cf', [s * 0.05, 0.28, 0.16], [s * 0.02, 0.56, 0.36], [0.1, 0.025]),
      ],
      () => [],
      { lean: 0.12, lift: 0, flop: 0 },
    );
  },
  unicorn(k, g, t) {
    pointed(k, g, 'uni', [t[1], t[0], t[2]], { high: 0.42, wide: 0.17, at: [0.56, 0.98, -0.1], lean: 0.3 });
    const horn = new Group();
    horn.position.set(0, 0.92, 0.32);
    horn.rotation.x = 0.32;
    g.add(horn);
    k.cone(horn, 0.135, 0.86, '#ffd35a', 0, 0.4, 0, 28);
    for (let i = 0; i < 6; i += 1) {
      const ring = k.hoop(horn, 0.13 - i * 0.02, 0.024, '#fff3c4', 0, 0.06 + i * 0.125, 0);
      ring.rotation.set(Math.PI / 2, 0.24, 0);
    }
    const RAINBOW = ['#ff7fb5', '#ffb25a', '#ffe063', '#7fdc8a', '#6cc8ff', '#b48cff'];
    sculpt(
      k,
      g,
      'f-forelock',
      RAINBOW.map((colour, i) =>
        limb(
          colour,
          [-0.42 + i * 0.17, 1.08, -0.02],
          [-0.6 + i * 0.13, 0.72 + i * 0.05, 0.34 - Math.abs(i - 3) * 0.02],
          [0.13, 0.05],
          0.025,
        ),
      ),
      [],
      CELL,
    );
    for (const s of [-1, 1])
      sculpt(
        k,
        g,
        `f-lock${s}`,
        RAINBOW.map((colour, i) =>
          limb(
            colour,
            [s * (0.72 + i * 0.03), 0.9 - i * 0.2, -0.34],
            [s * (0.98 + (i % 2) * 0.12), 0.56 - i * 0.24, -0.3],
            [0.17, 0.07],
            0.04,
          ),
        ),
        [],
        0.055,
      );
  },
  shark(k, g, [main, , dark]) {
    const fin = k.part(g, [0, 1.06, -0.2], ['x', 0, 0, 0]);
    fin.userData.ear = { s: 0, lean: 0, lift: 0, flop: 0.5, axis: 'z' };
    sculpt(
      k,
      fin,
      `f-fin-${main}`,
      [
        limb(main, [0, -0.06, 0.3], [0, 0.62, -0.3], [0.13, 0.05]),
        limb(main, [0, -0.06, -0.16], [0, 0.62, -0.3], [0.13, 0.05], 0.18),
        limb(main, [0, -0.1, 0.32], [0, -0.1, -0.3], [0.14, 0.12], 0.14),
        limb(main, [0, 0.2, 0.05], [0, 0.4, -0.18], [0.11, 0.08], 0.2),
      ],
      [coat(dark, [0, 0.66, -0.32], [0.2, 0.2, 0.2], 0.16)],
      CELL,
    );
    ears(
      k,
      g,
      `f-side-${main}`,
      [0.76, -0.05, -0.2],
      (s) => [limb(main, [0, 0, 0], [s * 0.46, 0.14, -0.08], [0.17, 0.045])],
      () => [],
      { lean: 0, lift: 0.4, flop: 1.2 },
    );
  },
});

const button = (k, g, colour, [x, y, z], [w, h, d]) => {
  k.egg(g, colour, [x, y, z], [w, h, d]);
  k.egg(g, '#ffffff', [x - w * 0.18, y + h * 0.24, z + d * 0.4], [w * 0.24, h * 0.18, d * 0.16]);
};
const pads = (k, g, id, colour, { x = 0.155, y = -0.255, z = 0.64, r = [0.2, 0.145, 0.13] } = {}) =>
  sculpt(
    k,
    g,
    `f-pads-${id}-${colour}`,
    [...both((s) => lump(colour, [s * x, y, z], r, 0.03)), lump(colour, [0, y + 0.1, z - 0.02], [0.17, 0.16, 0.14], 0.1)],
    [],
    0.036,
  );
const whiskers = (k, g, colour = '#ffffff') =>
  both((s) =>
    [0, 1, 2].map((i) =>
      k.hose(
        g,
        colour,
        [
          [s * 0.26, -0.22 - i * 0.045, 0.7],
          [s * 0.6, -0.16 - i * 0.085, 0.64],
          [s * 0.96, -0.12 - i * 0.14, 0.44],
        ],
        [0.013, 0.011, 0.004],
        6,
        10,
      ),
    ),
  );

export const NOSES = Object.freeze({
  lion(k, g, [, light, dark]) {
    pads(k, g, 'lion', light);
    button(k, g, dark, [0, -0.09, 0.78], [0.31, 0.19, 0.19]);
    whiskers(k, g);
  },
  bunny(k, g) {
    pads(k, g, 'bunny', '#ffffff', { r: [0.165, 0.125, 0.12], x: 0.13 });
    button(k, g, '#ff7fa6', [0, -0.1, 0.77], [0.2, 0.14, 0.15]);
    for (const s of [-1, 1]) k.box(g, 0.105, 0.19, 0.05, '#ffffff', s * 0.058, -0.44, 0.645, 0.03);
    whiskers(k, g);
  },
  panda(k, g) {
    pads(k, g, 'panda', '#ffffff', { r: [0.18, 0.13, 0.12] });
    button(k, g, INK, [0, -0.09, 0.78], [0.28, 0.18, 0.18]);
  },
  fox(k, g, [main, light]) {
    sculpt(
      k,
      g,
      `f-snout-${main}`,
      [
        limb(light, [0, -0.2, 0.55], [0, -0.17, 0.94], [0.22, 0.1]),
        limb(main, [0, 0.03, 0.56], [0, -0.06, 0.95], [0.17, 0.09], 0.05),
      ],
      [],
      0.036,
    );
    button(k, g, INK, [0, -0.1, 1.07], [0.21, 0.17, 0.17]);
    whiskers(k, g);
  },
  dog(k, g, [, light]) {
    pads(k, g, 'dog', light, { r: [0.23, 0.17, 0.17], x: 0.17 });
    button(k, g, INK, [0, -0.06, 0.84], [0.36, 0.24, 0.22]);
    const tongue = k.part(g, [0, -0.47, 0.56], ['x', 0, 0, 0]);
    tongue.userData.tongue = true;
    sculpt(
      k,
      tongue,
      'f-tongue',
      [limb('#ff7d93', [0, 0, 0], [0, -0.1, 0.14], [0.13, 0.13]), lump('#ff7d93', [0, -0.3, 0.17], [0.15, 0.24, 0.06], 0.08)],
      [coat('#f25f7a', [0, -0.26, 0.24], [0.022, 0.2, 0.06], 0.03)],
      0.036,
    );
  },
  elephant(k, g, [main, light, dark]) {
    // Ring after ring: each one hangs on the one before it, so the trunk can curl.
    let on = g,
      at = [0, -0.02, 0.62];
    for (let i = 0; i < 9; i += 1) {
      const ring = k.part(g, at, ['x', 0, 0, 0]),
        r = 0.205 - i * 0.0125;
      if (on !== g) on.add(ring);
      ring.userData.trunk = i;
      k.egg(ring, main, [0, 0, 0], [r * 2, r * 2.3, r * 2]);
      if (i < 8) k.hoop(ring, r * 0.972, 0.009, dark, 0, -0.075, 0).rotation.x = Math.PI / 2;
      if (i === 8) {
        k.egg(ring, light, [0, -0.085, 0], [r * 1.5, r * 0.5, r * 1.5]);
        for (const s of [-1, 1]) k.egg(ring, dark, [s * 0.035, -0.125, 0], [0.045, 0.03, 0.06]);
      }
      on = ring;
      at = [0, -0.15, 0];
    }
  },
  owl(k, g) {
    sculpt(
      k,
      g,
      'f-beak',
      [
        limb('#ffb02e', [0, 0.06, 0.66], [0, -0.16, 0.86], [0.17, 0.1]),
        limb('#ff9a1f', [0, -0.16, 0.86], [0, -0.34, 0.8], [0.1, 0.025]),
      ],
      [],
      0.034,
    );
  },
  frog(k, g, [main, , dark]) {
    sculpt(
      k,
      g,
      `f-frognose-${main}`,
      [
        lump(main, [0, -0.13, 0.63], [0.34, 0.12, 0.13]),
        ...both((s) => lump(main, [s * 0.1, -0.05, 0.7], [0.075, 0.06, 0.07], 0.05)),
      ],
      [],
      0.036,
    );
    for (const s of [-1, 1]) k.egg(g, dark, [s * 0.105, -0.035, 0.762], [0.05, 0.035, 0.035]);
  },
  dino(k, g, [main, light, dark]) {
    sculpt(
      k,
      g,
      `f-dinonose-${main}`,
      [lump(main, [0, -0.14, 0.64], [0.29, 0.19, 0.18]), limb('#fff1cf', [0, 0, 0.76], [0, 0.3, 0.96], [0.12, 0.022], 0.03)],
      [coat(light, [0, -0.28, 0.7], [0.26, 0.09, 0.2], 0.06)],
      0.036,
    );
    for (const s of [-1, 1]) k.egg(g, dark, [s * 0.15, -0.12, 0.79], [0.07, 0.055, 0.05]);
  },
  unicorn(k, g, [main, light]) {
    sculpt(
      k,
      g,
      `f-uninose-${main}`,
      [
        limb(light, [0, 0.14, 0.58], [0, -0.17, 0.66], [0.13, 0.2]),
        ...both((s) => lump(light, [s * 0.1, -0.2, 0.68], [0.15, 0.13, 0.14], 0.08)),
      ],
      [coat(main, [0, -0.28, 0.74], [0.3, 0.12, 0.2], 0.12)],
      0.036,
    );
    for (const s of [-1, 1]) k.egg(g, '#d77fb0', [s * 0.115, -0.17, 0.808], [0.035, 0.055, 0.03]);
  },
  shark(k, g, [main, , dark]) {
    sculpt(
      k,
      g,
      `f-sharknose-${main}`,
      [lump(main, [0, -0.08, 0.6], [0.26, 0.15, 0.2]), limb(main, [0, 0.0, 0.62], [0, -0.05, 0.92], [0.15, 0.07], 0.12)],
      [],
      0.036,
    );
    for (const s of [-1, 1]) k.egg(g, dark, [s * 0.085, -0.1, 0.86], [0.04, 0.03, 0.04]);
    for (let i = -3; i <= 3; i += 1) {
      const tooth = k.cone(g, 0.055, 0.13, '#ffffff', i * 0.085, -0.4 - Math.abs(i) * 0.006, 0.6 - i * i * 0.011, 12);
      tooth.rotation.x = Math.PI;
    }
  },
});

const flower = (k, g, colour, [x, y, z], r, turn) => {
  const one = new Group();
  one.position.set(x, y, z);
  one.rotation.set(0.15, turn, 0);
  g.add(one);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    k.egg(one, colour, [Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 0], [r * 0.9, r * 0.9, r * 0.4]);
  }
  k.egg(one, '#ffd84a', [0, 0, r * 0.14], [r * 0.62, r * 0.62, r * 0.4]);
};
const star = (k, g, colour, [x, y, z], r, depth = 0.05) =>
  sculpt(
    k,
    g,
    `f-star-${colour}-${x}-${y}-${r}`,
    Array.from({ length: 5 }, (_, i) => {
      const a = Math.PI / 2 + (i / 5) * Math.PI * 2;
      return limb(colour, [x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [r * 0.36, depth], 0.06);
    }),
    [],
    0.034,
  );

export const EXTRAS = Object.freeze({
  none() {},
  mane(k, g, [main, , dark]) {
    const lock = (n, far, r, z, colour, off) =>
      Array.from({ length: n }, (_, i) => {
        const a = off + (i / n) * Math.PI * 2,
          x = Math.cos(a),
          y = Math.sin(a);
        // Every second one is a little longer, and all of them are swept to one side.
        const more = i % 2 ? 0.1 : 0,
          b = a + 0.13;
        return limb(
          colour,
          [x * (far - 0.2), 0.1 + y * (far - 0.06), z],
          [Math.cos(b) * (far + r * 0.8 + more), 0.1 + Math.sin(b) * (far + r * 0.86 + more), z - 0.12],
          [r, r * 0.62],
          0.045,
        );
      });
    sculpt(
      k,
      g,
      `f-mane-${main}`,
      [
        ...lock(18, 1.02, 0.24, -0.46, dark, 0.1),
        ...lock(18, 0.95, 0.19, -0.26, main === '#f3ae3d' ? '#c96a20' : dark, 0.27),
        ...lock(16, 0.84, 0.15, -0.1, main === '#f3ae3d' ? '#e8952f' : main, 0.15),
      ],
      [],
      0.056,
    );
  },
  crown(k, g) {
    const crown = new Group();
    crown.position.set(0, 1.1, -0.12);
    crown.rotation.x = -0.12;
    g.add(crown);
    k.drum(crown, 0.62, 0.58, 0.24, '#ffc933', 0, 0, 0, 40);
    const rim = k.hoop(crown, 0.6, 0.05, '#ffe489', 0, -0.12, 0);
    rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 7; i += 1) {
      const a = Math.PI / 2 + (i / 7) * Math.PI * 2,
        x = Math.cos(a) * 0.57,
        z = Math.sin(a) * 0.57;
      k.cone(crown, 0.17, 0.36, '#ffc933', x, 0.24, z, 20);
      k.ball(crown, 0.075, '#fff0b0', x, 0.44, z);
      k.egg(crown, ['#ff4f7e', '#4fc3ff', '#6fe08a'][i % 3], [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], [0.14, 0.14, 0.14]);
    }
  },
  party(k, g) {
    const hat = new Group();
    hat.position.set(0, 1.4, -0.08);
    hat.rotation.set(-0.08, 0, -0.14);
    g.add(hat);
    k.cone(hat, 0.44, 0.96, '#ff5c93', 0, 0, 0, 36);
    for (const [y, r, c] of [
      [-0.36, 0.38, '#ffe063'],
      [-0.1, 0.262, '#6cd0ff'],
      [0.14, 0.152, '#8be08f'],
    ])
      k.hoop(hat, r, 0.035, c, 0, y, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i += 1)
      k.ball(
        hat,
        0.09,
        i % 2 ? '#ffffff' : '#fff0b0',
        Math.cos((i / 12) * Math.PI * 2) * 0.43,
        -0.47,
        Math.sin((i / 12) * Math.PI * 2) * 0.43,
      );
    for (let i = 0; i < 9; i += 1)
      k.ball(
        hat,
        0.08,
        ['#ffe063', '#6cd0ff', '#ffffff'][i % 3],
        Math.cos(i * 2.1) * 0.08,
        0.52 + Math.sin(i * 1.7) * 0.05,
        Math.sin(i * 2.1) * 0.08,
      );
  },
  stars(k, g) {
    for (const s of [-1, 1]) {
      star(k, g, '#ff4f9a', [s * 0.35, 0.27, 0.6], 0.34);
      star(k, g, '#3a2a6b', [s * 0.35, 0.27, 0.635], 0.22);
      k.limb(g, '#ff4f9a', [s * 0.62, 0.36, 0.55], [s * 0.82, 0.34, -0.1], 0.03);
    }
    k.limb(g, '#ff4f9a', [-0.1, 0.3, 0.64], [0.1, 0.3, 0.64], 0.035);
  },
  flowers(k, g) {
    const COLOUR = ['#ff7fb5', '#ffffff', '#ffb25a', '#b48cff', '#6cc8ff'];
    for (let i = 0; i < 11; i += 1) {
      const a = Math.PI * (0.02 + (i / 10) * 0.96),
        x = Math.cos(a) * 0.82,
        z = Math.sin(a) * 0.62 - 0.12;
      k.egg(g, '#55b45a', [x * 1.02, 0.84 + Math.sin(a) * 0.1, z - 0.04], [0.26, 0.12, 0.16], (i % 2 ? 1 : -1) * 0.5);
      flower(k, g, COLOUR[i % 5], [x, 0.9 + Math.sin(a) * 0.1, z], i % 2 ? 0.13 : 0.17, Math.PI / 2 - a);
    }
  },
  bow(k, g) {
    sculpt(
      k,
      g,
      'f-bow',
      [
        ...both((s) => [
          limb('#ff4d5e', [s * 0.08, -1.22, 0.42], [s * 0.42, -1.12, 0.38], [0.08, 0.2], 0.08),
          limb('#ff4d5e', [s * 0.08, -1.22, 0.42], [s * 0.42, -1.36, 0.38], [0.08, 0.16], 0.1),
        ]),
        lump('#ffdb5c', [0, -1.22, 0.48], [0.13, 0.15, 0.11], 0.02),
      ],
      both((s) =>
        [
          [0.3, -1.1],
          [0.42, -1.3],
          [0.24, -1.32],
        ].map(([x, y]) => coat('#ffffff', [s * x, y, 0.56], [0.05, 0.05, 0.12], 0.02)),
      ),
      0.04,
    );
  },
  phones(k, g) {
    k.hose(
      g,
      '#5b6cf0',
      [
        [-0.92, 0.3, -0.2],
        [-0.84, 1.0, -0.2],
        [0, 1.32, -0.2],
        [0.84, 1.0, -0.2],
        [0.92, 0.3, -0.2],
      ],
      [0.07, 0.085, 0.09, 0.085, 0.07],
      12,
      40,
    );
    for (const s of [-1, 1]) {
      const cup = k.drum(g, 0.3, 0.34, 0.2, '#ff7a3d', s * 0.92, 0.1, -0.2, 30);
      cup.rotation.z = -s * Math.PI * 0.5;
      const pad = k.hoop(g, 0.27, 0.075, '#33407f', s * 0.83, 0.1, -0.2);
      pad.rotation.y = Math.PI / 2;
    }
  },
});
