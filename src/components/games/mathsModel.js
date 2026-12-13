import { Group } from 'three';
import { toolkit, podium } from '../shared/toyParts.js';

export function mathsModel(known, choice, hint, solved, finished) {
  const kit = toolkit(),
    { root, group, ball, ring, band, label, bevel } = kit;
  const deck = podium(kit, -1.65, 2.7);
  deck.scale.z = 0.65;
  const blue = 0x1368ff,
    purple = 0x952fff,
    gold = 0xffad05;
  function planet(x, y, r, c, text) {
    const node = new Group();
    node.position.set(x, y, 0);
    group.add(node);
    if (text !== '?') {
      ball(node, c, 0, 0, 0, r);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          rx = 0.79 * r * Math.cos(a),
          ry = 0.79 * r * Math.sin(a);
        ball(node, i % 2 ? 0xb3edff : 0xffffff, rx, ry, 0.58 * r, 0.035 * r, 0.035 * r, 0.06 * r);
      }
      ball(node, 0xf3ffff, -0.43 * r, 0.55 * r, 0.72 * r, 0.17 * r, 0.06 * r, 0.035 * r, true).rotation.z =
        0.68;
    } else {
      ball(node, 0x234eab, 0, 0, 0, r * 0.98);
      for (let i = 0; i < 24; i++)
        ball(
          node,
          0x80fcff,
          Math.cos((i * Math.PI) / 12) * r,
          Math.sin((i * Math.PI) / 12) * r,
          0,
          0.038,
          0.038,
          0.038,
          true,
        );
    }
    label(node, String(text), 0, 0, r + 0.016, r * 1.54);
    return node;
  }
  if (finished) {
    const star = new Group();
    group.add(star);
    const points = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.82 : 1.57;
      return [r * Math.sin((i * Math.PI) / 5), r * Math.cos((i * Math.PI) / 5)];
    });
    bevel(star, gold, points, 0.31);
    label(star, '6', 0, 0, 0.24, 1.62);
    for (let i = 0; i < 6; i++) ball(group, 0xffdf39, (i - 2.5) * 0.49, -1.38, 0.48, 0.15);
    return {
      root,
      group,
      width: 6.6,
      height: 5,
      pose(ms, reduce) {
        star.rotation.y = reduce ? 0 : Math.PI * 2 * Math.min(1, ms / 1000);
        return ms < 1000;
      },
    };
  }
  const goal = planet(0, 1.05, 0.81, solved ? 0x00ac58 : 0x5e41ff, 10);
  const orbit = ring(goal, 0xffd13d, -0.48, 0.94, 0.048, true);
  orbit.rotation.z = 0.35;
  orbit.rotation.y = 0.055;
  planet(-1.35, -0.36, 0.735, purple, known);
  const other = planet(1.35, -0.36, 0.735, solved ? 0x00ac58 : blue, choice ?? '?');
  label(group, '+', 0, -0.37, 0.25, 0.98);
  // Each empty socket stays visible, even when a guess would overshoot ten.
  const counters = [];
  for (let i = 0; i < 10; i++) {
    const x = ((i % 5) - 2) * 0.49,
      y = -1.22 - Math.floor(i / 5) * 0.41;
    const lit = i < known || i < known + (choice ?? 0);
    const slot = ball(group, 0x071d66, x, y, 1.11, 0.19, 0.19, 0.09);
    if (lit) {
      const bead = ball(group, i < known ? purple : 0x09e6ff, x, y, 1.14, 0.156);
      if (i >= known) counters.push(bead);
    } else if (hint) {
      const halo = ring(group, 0xffeb3b, y, 0.168, 0.023, true);
      halo.position.set(x, y, 1.21);
      halo.rotation.x = 0;
    }
    slot.scale.z = 0.08;
  }
  // Keep every selected counter visible. Gold rims separate the surplus from the ten-frame.
  for (let i = 0; i < known + (choice ?? 0) - 10; i++) {
    const x = (i % 2 ? 1 : -1) * (1.48 + 0.39 * Math.floor(i / 2));
    ball(group, 0x09e6ff, x, -1.54, 1.14, 0.146);
    const rim = ring(group, 0xffbe19, -1.54, 0.166, 0.024, true);
    rim.position.set(x, -1.54, 1.14);
    rim.rotation.x = 0;
  }
  for (const side of [-1, 1]) {
    const friend = new Group();
    friend.position.set(side * 2.1, 1.14, -0.24);
    root.add(friend);
    friend.rotation.y = -side * 0.29;
    friend.rotation.z = -side * 0.12;
    if (side < 0) {
      ball(friend, 0xf4f6ff, 0, -0.36, 0, 0.37, 0.36, 0.31);
      ball(friend, 0xffb310, 0, -0.37, 0.3, 0.12);
      ball(friend, 0xffffff, 0, 0.19, 0, 0.58, 0.48, 0.45);
      ball(friend, 0x132263, 0, 0.17, 0.18, 0.5, 0.385, 0.34);
      ball(friend, 0xffb301, -0.25, 0.74, 0, 0.089);
      for (const sign of [-1, 1]) {
        ball(friend, 0xffaf05, sign * 0.532, 0.1, 0.02, 0.135, 0.22, 0.21);
        ball(friend, 0x54ffff, sign * 0.17, 0.21, 0.498, 0.054, 0.091, 0.032, true);
        ball(friend, 0xf1faff, sign * 0.48, -0.38, 0, 0.15, 0.225, 0.14).rotation.z = sign * 0.82;
      }
      for (let i = -2; i <= 2; i++)
        ball(friend, 0x55eeff, i * 0.05, 0.041 + 0.014 * i * i, 0.503, 0.035, 0.027, 0.021, true);
    } else {
      ball(friend, 0x71d80b, 0, -0.31, 0, 0.42, 0.43, 0.37);
      ball(friend, 0xffdd72, 0, -0.38, 0.18, 0.32, 0.34, 0.24);
      for (let j = 0; j < 4; j++)
        ball(friend, 0xff8617, 0.51 - j * 0.12, 0.06 + j * 0.19, -0.15, 0.18, 0.165, 0.13);
      ball(friend, 0x6fd800, 0, 0.17, 0, 0.55, 0.47, 0.45);
      for (const sign of [-1, 1]) {
        ball(friend, 0xffffff, sign * 0.227, 0.32, 0.327, 0.19, 0.212, 0.123);
        ball(friend, 0x193c8f, sign * 0.227 - 0.024, 0.32, 0.425, 0.118, 0.144, 0.069);
        ball(friend, 0xffffff, sign * 0.227 - 0.063, 0.385, 0.49, 0.04);
      }
      ball(friend, 0x762054, -0.08, -0.09, 0.38, 0.34, 0.183, 0.185);
      ball(friend, 0xff6573, -0.08, -0.18, 0.49, 0.18, 0.074, 0.059);
      ball(friend, 0x9aed28, -0.08, 0.05, 0.468, 0.43, 0.165, 0.235);
      for (const sign of [-1, 1]) ball(friend, 0x378507, sign * 0.128 - 0.08, 0.1, 0.68, 0.035, 0.043, 0.025);
    }
    for (let j = 0; j < 3; j++) {
      const p = new Group();
      p.position.set(side * (2.12 + j * 0.185), -1.48, -0.12);
      root.add(p);
      p.rotation.z = -side * j * 0.18;
      band(p, j % 2 ? 0x12d4ee : 0xf052ff, 0.23, 0.077, 0.61 - j * 0.07, 0.125);
      ball(p, 0xcfffff, 0, 0.54 - j * 0.035, 0, 0.083);
    }
  }
  return {
    root,
    group,
    width: 6.55,
    height: 5.13,
    pose(ms, reduce) {
      const t = reduce ? 1 : Math.min(1, ms / 470);
      other.position.y = -0.36 + (choice == null ? 0 : 0.26 * Math.sin(t * Math.PI));
      other.rotation.y = choice == null ? 0 : (1 - t) ** 2 * 1.3;
      counters.forEach((b, i) => {
        b.position.y = -1.22 - Math.floor((known + i) / 5) * 0.41 + Math.sin(t * Math.PI) * 0.09;
      });
      goal.scale.setScalar(1 + (solved ? 0.16 : 0) * Math.sin(t * Math.PI));
      return t < 1 && choice != null;
    },
  };
}
