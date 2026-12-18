import { Group } from 'three';
import { toolkit, podium } from '../shared/toyParts.js';

import { shortcut } from './makeTen.js';

export function mathsModel(known, choice, hint, solved, finished, slots = shortcut(known, choice)) {
  const kit = toolkit(),
    { root, group, ball, ring, label, bevel } = kit;
  const gold = 0xffad05;
  if (finished) {
    podium(kit, -1.65, 2.7);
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
  const extra = Math.max(0, known + slots.length - 10);
  const items = Array.from({ length: 10 + extra }, (_, i) => {
    const node = new Group();
    group.add(node);
    const fixed = i < known,
      filled = fixed || slots.includes(i);
    node.name = filled ? 'planet' : 'socket';
    node.userData.slot = i;
    const rim = ring(
      node,
      solved || i >= 10 ? gold : filled ? 0x7ccaff : hint ? 0xffdf41 : 0xb3fbff,
      0,
      0.432,
      0.022,
      true,
    );
    rim.rotation.x = 0;
    ball(node, 0x141961, 0, 0, -0.07, 0.438, 0.438, 0.06);
    if (filled) {
      const body = ball(node, fixed ? 0x952dff : 0x049bf9, 0, 0, 0, 0.349);
      for (const y of [-0.15, 0.1]) {
        const stripe = ring(body, fixed ? 0xf598ff : 0x8bf8ff, y, 0.985, 0.038);
        stripe.rotation.z = 0.36;
      }
      ball(node, 0xffffff, -0.115, 0.17, 0.28, 0.065, 0.036, 0.03, true).rotation.z = 0.4;
      const orbit = ring(node, fixed ? 0xffbfea : 0xacfff4, 0, 0.395, 0.016, true);
      orbit.rotation.z = 0.45;
      orbit.rotation.y = 0.14;
    }
    return node;
  });
  return {
    root,
    group,
    width: 6,
    height: 4,
    pose(ms, reduced, aspect = 1) {
      const cols = aspect < 1 ? 2 : 5,
        rows = 10 / cols;
      const w = Math.max(6, 4 * aspect),
        h = w / aspect,
        usable = h * (extra ? 0.84 : 1);
      const t = reduced ? 1 : Math.min(ms / 270, 1);
      items.forEach((node, i) => {
        const outside = i >= 10;
        const x = outside ? (i - 9.5) / extra : ((i % cols) + 0.5) / cols;
        const y = outside ? 0.92 : ((Math.floor(i / cols) + 0.5) / rows) * (usable / h);
        const size = outside ? Math.min(w / extra, h * 0.16) : Math.min(w / cols, usable / rows);
        const bounce = i === slots.at(-1) || solved ? 1 + 0.09 * Math.sin(t * Math.PI) : 1;
        node.position.set(w * (x - 0.5), h * (0.5 - y), 0);
        node.scale.setScalar(size * bounce);
      });
      return t < 1 && slots.length > 0;
    },
  };
}
