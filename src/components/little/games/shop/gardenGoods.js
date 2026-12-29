import { INK, TAU, disc, eyes, leaf, smile } from './goodsTools.js';

// What the garden shop sells. Each stands on y = 0 and faces the child, like all goods.
const pot = (k, g, colour, rim) => {
  k.drum(g, 0.25, 0.18, 0.3, colour, 0, 0.15, 0, 26);
  k.drum(g, 0.29, 0.28, 0.09, rim, 0, 0.32, 0, 26);
  k.drum(g, 0.24, 0.24, 0.03, '#5d3b22', 0, 0.36, 0, 24);
};
const stem = (k, g, high) => {
  k.drum(g, 0.03, 0.036, high, '#4fa83e', 0, 0.34 + high / 2, 0, 10);
  leaf(k, g, 0.16, '#5cbf4a', 0.18, 0.5, 0.05, 0.75);
  leaf(k, g, 0.16, '#4fb045', -0.18, 0.55, 0.05, -0.75);
};

export const GREEN = {
  tulip(k, g) {
    pot(k, g, '#e8743c', '#f58b52');
    stem(k, g, 0.4);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU,
        petal = k.ball(g, 0.16, i % 2 ? '#ff4f7b' : '#ff7a9c', Math.sin(a) * 0.1, 0.9, Math.cos(a) * 0.1);
      petal.scale.set(0.75, 1.35, 0.6);
      petal.rotation.set(0.16, a, 0, 'YXZ');
    }
  },
  cactus(k, g) {
    pot(k, g, '#2f9bff', '#63b8ff');
    k.pill(g, 0.19, 0.3, '#3fae5a', 0, 0.68, 0);
    for (const s of [-1, 1]) {
      const y = s > 0 ? 0.68 : 0.58;
      k.pill(g, 0.075, 0.12, '#4fbe69', s * 0.24, y, 0).rotation.z = Math.PI / 2;
      k.pill(g, 0.075, 0.14, '#4fbe69', s * 0.32, y + 0.1, 0);
    }
    for (const [x, y] of [
      [-0.1, 0.92],
      [0.1, 0.92],
      [0, 0.99],
      [-0.12, 0.52],
      [0.12, 0.52],
    ])
      k.ball(g, 0.016, '#ffffff', x, y, 0.17);
    for (let i = 0; i < 5; i += 1) k.ball(g, 0.065, '#ff7fb2', Math.sin(i * 1.257) * 0.075, 1.04, Math.cos(i * 1.257) * 0.075);
    k.ball(g, 0.05, '#ffd23c', 0, 1.08, 0);
    eyes(k, g, 0.075, 0.78, 0.17, 0.055);
    smile(k, g, 0.045, 0, 0.68, 0.185);
  },
  can(k, g) {
    k.drum(g, 0.27, 0.3, 0.46, '#35c2b4', -0.08, 0.25, 0, 28);
    for (const y of [0.05, 0.46]) k.drum(g, y > 0.2 ? 0.285 : 0.315, y > 0.2 ? 0.285 : 0.315, 0.05, '#ffd23c', -0.08, y, 0, 28);
    const spout = k.drum(g, 0.05, 0.075, 0.52, '#35c2b4', 0.33, 0.42, 0, 14);
    spout.rotation.z = -0.72;
    const rose = k.drum(g, 0.13, 0.06, 0.1, '#ffd23c', 0.52, 0.64, 0, 18);
    rose.rotation.z = -0.72;
    k.hoop(g, 0.21, 0.035, '#ffd23c', -0.1, 0.52, 0).scale.y = 1.2;
    for (let i = 0; i < 5; i += 1)
      k.ball(g, 0.055, '#ffffff', -0.08 + Math.sin(i * 1.257) * 0.075, 0.26 + Math.cos(i * 1.257) * 0.075, 0.285);
    k.ball(g, 0.045, '#ff7fb2', -0.08, 0.26, 0.31);
  },
  sunflower(k, g) {
    pot(k, g, '#b57bff', '#c99bff');
    stem(k, g, 0.4);
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TAU,
        petal = k.ball(g, 0.1, i % 2 ? '#ffcf2e' : '#ffb81f', Math.sin(a) * 0.23, 0.82 + Math.cos(a) * 0.23, i % 2 ? 0.05 : 0.03);
      petal.scale.set(0.62, 1.3, 0.35);
      petal.rotation.z = -a;
    }
    disc(k, g, 0.17, 0.1, '#7a4526', 0, 0.82, 0.07);
    eyes(k, g, 0.06, 0.86, 0.12, 0.045);
    smile(k, g, 0.04, 0, 0.78, 0.125, '#ffffff');
  },
  gnome(k, g) {
    for (const s of [-1, 1]) k.ball(g, 0.12, '#5b3a26', s * 0.13, 0.07, 0.08).scale.set(0.95, 0.6, 1.3);
    k.drum(g, 0.17, 0.29, 0.38, '#2f7be0', 0, 0.27, 0, 24);
    k.drum(g, 0.262, 0.272, 0.06, '#5b3a26', 0, 0.2, 0, 24);
    k.box(g, 0.1, 0.075, 0.03, '#ffd23c', 0, 0.2, 0.27, 0.01);
    k.ball(g, 0.18, '#f3c39b', 0, 0.56, 0);
    const beard = k.ball(g, 0.18, '#ffffff', 0, 0.44, 0.09);
    beard.scale.set(1.05, 1.15, 0.7);
    k.ball(g, 0.05, '#ff9f8a', 0, 0.56, 0.2);
    for (const s of [-1, 1]) {
      k.ball(g, 0.026, INK, s * 0.075, 0.62, 0.165);
      k.pill(g, 0.06, 0.16, '#2f7be0', s * 0.26, 0.36, 0.06).rotation.z = s * 0.5;
      k.ball(g, 0.06, '#f3c39b', s * 0.32, 0.25, 0.09);
    }
    k.cone(g, 0.21, 0.5, '#ff4f5e', 0, 0.88, 0, 24);
    k.hoop(g, 0.185, 0.035, '#ff7a86', 0, 0.66, 0).rotation.x = Math.PI / 2;
  },
  windmill(k, g) {
    pot(k, g, '#46c04d', '#6cd672');
    k.drum(g, 0.025, 0.025, 0.7, '#ffffff', 0, 0.66, -0.04, 10);
    ['#ff4f5e', '#ffd23c', '#2f9bff', '#b57bff'].forEach((colour, i) => {
      const a = (i / 4) * TAU + 0.3,
        sail = k.ball(g, 0.19, colour, Math.sin(a) * 0.21, 0.84 + Math.cos(a) * 0.21, 0.04);
      sail.scale.set(0.62, 1.1, 0.3);
      sail.rotation.z = -a + 0.35;
    });
    k.ball(g, 0.065, '#ffffff', 0, 0.84, 0.11);
  },
};
