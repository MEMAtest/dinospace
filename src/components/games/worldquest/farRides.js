import { aboard, wheel } from './crewModels.js';
import { dragonHead } from './chinaModels.js';

// The rides for Australia, China and the North Pole. They face +x.
export const FAR_RIDES = {
  // The Outback Rover: big tyres, a snorkel and a surfboard on the roof.
  rover(k, g) {
    const c = '#f0642e',
      d = '#c4451c',
      dark = '#39425f';
    k.box(g, 2.5, 0.44, 1.3, c, 0, 0.84, 0, 0.14);
    k.box(g, 0.86, 0.34, 1.2, c, 0.84, 1.16, 0, 0.14);
    k.box(g, 0.6, 0.08, 0.5, d, 0.86, 1.34, 0, 0.04);
    k.box(g, 2.62, 0.16, 1.38, dark, 0, 0.6, 0, 0.05);
    k.box(g, 0.05, 0.24, 0.62, '#ffffff', 1.27, 1.12, 0, 0.02);
    // Bars at the front, for bumping through the bush.
    for (const s of [-1, 1]) {
      k.limb(g, '#dfe5ef', [1.42, 0.56, s * 0.34], [1.46, 1.32, s * 0.3], 0.045);
      k.egg(g, k.paint('#fff7b8', true), [1.27, 1.14, s * 0.46], [0.12, 0.27, 0.27]);
      for (const x of [-1.02, 0.36]) k.limb(g, '#ffffff', [x, 1.06, s * 0.57], [x + (x > 0 ? -0.12 : 0), 2.22, s * 0.54], 0.045);
      for (const x of [-0.84, 0.88]) {
        k.egg(g, d, [x, 0.84, s * 0.62], [1.04, 0.62, 0.34]);
        wheel(k, g, x, s * 0.64, 0.42, '#37405c', '#ffffff');
      }
    }
    for (const y of [0.74, 1.3]) k.limb(g, '#dfe5ef', [1.44, y, -0.4], [1.44, y, 0.4], 0.04);
    k.hose(
      g,
      dark,
      [
        [0.5, 1.1, 0.68],
        [0.46, 1.8, 0.66],
        [0.44, 2.36, 0.62],
        [0.6, 2.46, 0.62],
      ],
      [0.06, 0.055, 0.055, 0.07],
      9,
      12,
    );
    k.box(g, 1.76, 0.1, 1.36, '#ffffff', -0.42, 2.26, 0, 0.05);
    k.egg(g, '#38c0d8', [-0.36, 2.42, -0.2], [2.3, 0.13, 0.54]);
    k.egg(g, '#ffffff', [-0.36, 2.44, -0.2], [2.2, 0.13, 0.13]);
    k.box(g, 0.5, 0.26, 0.4, '#ffcf2e', -0.8, 2.44, 0.36, 0.07);
    k.box(g, 0.05, 0.5, 1.1, k.paint('#bff2ff'), 0.42, 1.44, 0, 0.02).rotation.z = 0.12;
    aboard(k, g, [
      ['amari', -0.02, 0.98, 0.29, 0.76],
      ['askia', -0.04, 1, -0.3, 0.72],
      ['pip', -0.74, 1, 0, 0.74],
    ]);
  },
  // The Dragon Express: a golden car with a friendly dragon at the front.
  dragoncar(k, g) {
    const c = '#d9302c',
      gold = '#f6bd2e';
    k.box(g, 2.2, 0.5, 1.2, c, -0.32, 0.74, 0, 0.18);
    k.box(g, 2.26, 0.12, 1.26, gold, -0.32, 0.54, 0, 0.05);
    k.box(g, 2.16, 0.1, 1.24, gold, -0.32, 0.98, 0, 0.05);
    dragonHead(k, g, [1.14, 1.02, 0], 0.88);
    for (const s of [-1, 1]) {
      for (const x of [-0.98, 0.52]) {
        k.egg(g, '#b51f26', [x, 0.72, s * 0.58], [0.9, 0.56, 0.3]);
        wheel(k, g, x, s * 0.58, 0.34, '#37405c', gold);
      }
      // Gold scales down the sides.
      for (let i = 0; i < 5; i += 1) k.egg(g, i % 2 ? '#ff8a3c' : gold, [-1.08 + i * 0.36, 0.78, s * 0.61], [0.3, 0.26, 0.06]);
      k.limb(g, gold, [-1.18, 1, s * 0.5], [-1.18, 2.02, s * 0.5], 0.045);
      k.limb(g, gold, [0.36, 1, s * 0.5], [0.36, 2.02, s * 0.5], 0.045);
      const lamp = k.part(g, [0.36, 1.98, s * 0.66], ['z', 0.24, 3, s]);
      k.egg(lamp, k.paint('#ffb52e', true), [0, -0.2, 0], [0.26, 0.24, 0.26]);
      for (const y of [-0.08, -0.32]) k.drum(lamp, 0.07, 0.07, 0.04, c, 0, y, 0, 12);
    }
    k.box(g, 1.86, 0.1, 1.36, '#2fa36b', -0.41, 2.06, 0, 0.05);
    k.box(g, 1.44, 0.14, 0.96, '#3fbf80', -0.41, 2.16, 0, 0.06);
    k.ball(g, 0.12, gold, -0.41, 2.32, 0);
    for (const s of [-1, 1])
      for (const x of [-1.34, 0.52]) k.egg(g, '#2fa36b', [x, 2.14, s * 0.66], [0.32, 0.13, 0.22], x > 0 ? 0.5 : -0.5);
    const tail = k.part(g, [-1.42, 0.94, 0], ['y', 0.24, 3.4, 0]);
    k.hose(
      tail,
      c,
      [
        [0, 0, 0],
        [-0.34, 0.06, 0],
        [-0.56, 0.42, 0],
        [-0.5, 0.78, 0],
      ],
      [0.26, 0.2, 0.13, 0.05],
      10,
      12,
    );
    for (const s of [-1, 0, 1])
      k.egg(tail, s ? gold : '#ff8a3c', [-0.52 + s * 0.12, 0.92 - Math.abs(s) * 0.06, 0], [0.14, 0.4, 0.09], -s * 0.5);
    aboard(k, g, [
      ['amari', 0, 0.9, 0.28, 0.74],
      ['askia', -0.02, 0.92, -0.29, 0.7],
      ['pip', -0.74, 0.92, 0, 0.7],
    ]);
  },
  // The Snow Dasher: a snow scooter on skis, with a sledge behind.
  snowdasher(k, g) {
    const c = '#7b5be0',
      d = '#5a3fc0',
      dark = '#39425f';
    k.hose(
      g,
      c,
      [
        [-0.3, 0.82, 0],
        [0.3, 0.86, 0],
        [0.86, 0.76, 0],
        [1.3, 0.52, 0],
      ],
      [0.42, 0.46, 0.4, 0.14],
      16,
      16,
    );
    k.egg(g, '#ffffff', [0.72, 0.96, 0], [0.98, 0.4, 0.5], -0.2);
    k.egg(g, dark, [-0.1, 1.02, 0], [1.1, 0.34, 0.7]);
    k.box(g, 1.3, 0.34, 0.66, dark, -0.2, 0.3, 0, 0.16);
    for (let i = 0; i < 7; i += 1) k.box(g, 0.09, 0.4, 0.7, '#232a45', -0.74 + i * 0.18, 0.28, 0, 0.03);
    const shield = k.box(g, 0.05, 0.46, 0.8, k.paint('#cdf3ff'), 0.62, 1.3, 0, 0.02);
    shield.rotation.z = 0.5;
    for (const s of [-1, 1]) {
      k.limb(g, dark, [0.86, 0.6, s * 0.3], [0.96, 0.16, s * 0.58], 0.05);
      k.hose(
        g,
        '#ffcf2e',
        [
          [0.36, 0.08, s * 0.6],
          [1, 0.07, s * 0.6],
          [1.44, 0.12, s * 0.6],
          [1.66, 0.34, s * 0.6],
        ],
        [0.05, 0.075, 0.07, 0.04],
        8,
        14,
      );
      k.egg(g, k.paint('#fff7b8', true), [1.16, 0.74, s * 0.2], [0.16, 0.17, 0.2]);
      k.limb(g, dark, [0.42, 1.12, 0], [0.34, 1.36, s * 0.4], 0.04);
      k.box(g, 0.9, 0.12, 0.05, d, 0.2, 0.68, s * 0.45, 0.02);
      // The runners of the sledge.
      k.hose(
        g,
        '#e8483f',
        [
          [-2.2, 0.08, s * 0.44],
          [-1.4, 0.07, s * 0.44],
          [-1, 0.16, s * 0.44],
          [-0.88, 0.42, s * 0.44],
        ],
        [0.055, 0.055, 0.055, 0.05],
        8,
        14,
      );
      for (const x of [-2, -1.4]) k.limb(g, '#e8483f', [x, 0.1, s * 0.44], [x, 0.42, s * 0.4], 0.04);
    }
    k.box(g, 1.24, 0.12, 0.98, '#c98b4e', -1.68, 0.46, 0, 0.04);
    k.box(g, 0.12, 0.5, 0.96, '#c98b4e', -2.26, 0.68, 0, 0.05);
    k.limb(g, dark, [-0.7, 0.5, 0], [-1.1, 0.46, 0], 0.05);
    k.egg(g, '#38c0d8', [-1.66, 0.6, 0], [1, 0.26, 0.84]);
    aboard(k, g, [
      ['amari', -0.02, 1.06, 0, 0.78],
      ['askia', -1.42, 0.58, 0.02, 0.76],
      ['pip', -1.98, 0.6, 0, 0.62],
    ]);
  },
};
