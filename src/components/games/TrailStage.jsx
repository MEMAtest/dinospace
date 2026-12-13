import { useMemo } from 'react';
import { Group } from 'three';
import ToyStage from '../shared/ToyStage.jsx';
import { toolkit } from '../shared/toyParts.js';
import { toy } from './numberToys.js';
import './trailStage.css';

// At z=0 the projected centres line up with the accessible DOM controls at any aspect ratio.
function pond(limit, position, previous, path) {
  const k = toolkit(),
    { root, ball } = k;
  const frog = new Group();
  root.add(frog);
  ball(frog, 0x3cd921, 0, 0, 0, 0.81, 0.63, 0.52);
  ball(frog, 0xe2ff84, 0, -0.24, 0.38, 0.49, 0.32, 0.2);
  for (const s of [-1, 1]) {
    ball(frog, 0x178c46, s * 0.62, -0.47, 0, 0.45, 0.24, 0.44);
    ball(frog, 0x74e517, s * 0.4, 0.44, 0, 0.4);
    ball(frog, 0xffffff, s * 0.4, 0.49, 0.17, 0.31);
    ball(frog, 0x182653, s * 0.38, 0.49, 0.35, 0.18);
    ball(frog, 0xffffff, s * 0.38 - 0.04, 0.57, 0.52, 0.054, 0.054, 0.054, true);
    ball(frog, 0xff6387, s * 0.53, 0.04, 0.399, 0.115, 0.057, 0.052);
    for (let i = 0; i < 3; i++) ball(frog, 0x82ef21, s * (0.37 + i * 0.21), -0.57, 0.39, 0.135, 0.12, 0.28);
  }
  ball(frog, 0x432057, 0, 0.035, 0.519, 0.19, 0.103, 0.046);
  ball(frog, 0xff5498, 0, -0.006, 0.553, 0.11, 0.05, 0.025);
  const pads = Array.from({ length: limit + 1 }, (_, n) => {
    const g = new Group();
    root.add(g);
    ball(g, path.includes(n) ? 0xffcf12 : 0x15714e, 0, 0, 0, 0.99, 0.29, 0.84);
    ball(g, path.includes(n) ? 0xffeb56 : 0x8bea3d, 0, 0.09, 0, 0.94, 0.26, 0.79);
    return g;
  });
  const gardens = [-1, 1].map((side) => {
    const bed = new Group();
    root.add(bed);
    for (let i = 0; i < 4; i++) {
      const x = -side * i * 0.68,
        z = -0.12 * i;
      ball(bed, 0x055976, x, 0, z, 0.75, 0.16, 0.6);
      ball(bed, 0x58ce47, x, 0.09, z, 0.72, 0.14, 0.55);
      if (i === 1 || i === 3) {
        for (let j = -2; j <= 2; j++) {
          ball(bed, j % 2 ? 0xff2599 : 0xff99de, x + j * 0.12, 0.36, z, 0.13, 0.32, 0.135).rotation.z =
            -j * 0.46;
        }
        ball(bed, 0xffcc18, x, 0.32, z + 0.13, 0.16);
      }
    }
    return bed;
  });
  const clouds = [-1, 1].map((side) => {
    const m = new Group();
    root.add(m);
    for (let i = 0; i < 5; i++)
      ball(m, 0xecfcff, side * i * 0.62, i % 2 ? 0.25 : 0, 0, 0.81, i % 2 ? 0.79 : 0.51, 0.6);
    return m;
  });
  const banks = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const reed = ball(root, i % 2 ? 0x2fb562 : 0x78cf54, 0, 0, -0.3, 0.14, 0.45 + i * 0.12, 0.15);
      reed.rotation.z = side * (i % 3) * 0.34;
      banks.push([reed, side, i]);
    }
  return {
    ...k,
    width: 10,
    height: 2.6,
    pose(ms, reduced, aspect) {
      const w = Math.max(10, 2.6 * aspect),
        h = w / aspect;
      const x = (n) => w * (n / limit - 0.5) * 0.8;
      const y = -h * 0.12;
      gardens.forEach((m, i) => {
        m.position.set((i ? 1 : -1) * 0.46 * w, -h * 0.44, 0);
        m.scale.setScalar(Math.min(h * 0.13, w * 0.104));
        m.visible = h > 4;
      });
      clouds.forEach((m, i) => {
        m.position.set((i ? 1 : -1) * 0.39 * w, h * (i ? 0.41 : 0.31), -1);
        m.scale.setScalar(Math.min(h * 0.082, w * 0.101));
        m.visible = h > 5.2;
      });
      const t = reduced || previous === undefined ? 1 : Math.min(1, ms / 390);
      pads.forEach((p, i) => {
        p.position.set(x(i), y, 0);
        p.scale.setScalar((0.39 * w) / limit);
      });
      banks.forEach(([m, s, i]) => m.position.set(s * w * (0.5 - i * 0.009), y + 0.1, -0.55));
      const r = Math.min(w * 0.081, h * 0.244, 1.05);
      frog.position.set(
        x(previous ?? position) * (1 - t) + x(position) * t,
        y + r * (0.91 + 0.67 * Math.sin(t * Math.PI)),
        0,
      );
      frog.scale.setScalar(r);
      frog.rotation.z = 0.22 * Math.sin(Math.PI * t) * (previous > position ? 1 : -1);
      return t < 1;
    },
  };
}
export function Pond({ limit, position, trail, path }) {
  const prev = trail.length ? path.at(-2) : undefined;
  const route = path.join(',');
  const model = useMemo(
    () => () => pond(limit, position, prev, route ? route.split(',').map(Number) : []),
    [limit, position, prev, route],
  );
  return <ToyStage name="numberline" model={model} label={'Frog at ' + position} />;
}
export function TakeStage({ question, removed }) {
  const compare = question.type === 'compare';
  const n = compare ? Math.max(question.a, question.b) : question.a;
  const cols = compare ? Math.min(n, n > 12 ? 4 : 3) : Math.min(n, Math.ceil(Math.sqrt(n * 1.22)));
  const rows = Math.ceil(n / (cols || 1));
  const model = useMemo(
    () => () => {
      const k = toolkit(),
        parts = [],
        trays = [];
      function piece(index, kind, offset, empty) {
        const m = empty ? new Group() : toy(k, k.root, kind);
        if (empty) {
          k.root.add(m);
          k.ring(m, 0xffffff, 0, 0.66, 0.035, true).rotation.x = 0;
        }
        parts.push({ m, index, offset, marked: !compare && removed.includes(index) });
      }
      for (let i = 0; i < n; i++) {
        if (compare) {
          trays.push(k.ball(k.root, 0x142278, 0, 0, 0, 1));
          piece(i, 'counter', -0.5, i >= question.a);
          piece(i, 'gold-counter', 0.5, i >= question.b);
        } else piece(i, question.object, 0, false);
      }
      if (!n) k.label(k.group, '0', 0, 0, 0, 2);
      return {
        ...k,
        width: 8,
        height: 4,
        pose(ms, reduced, aspect) {
          const w = Math.max(8, 4 * aspect),
            h = w / aspect,
            t = reduced ? 1 : Math.min(ms / 340, 1);
          trays.forEach((tray, i) => {
            tray.position.set(
              w * (((i % cols) + 0.5) / cols - 0.5),
              h * (0.5 - (Math.floor(i / cols) + 0.5) / rows),
              0,
            );
            const r = Math.min(w / cols, (h / rows) * 2);
            tray.scale.set(0.489 * r, 0.267 * r, 0.055);
          });
          parts.forEach(({ m, index, offset, marked }) => {
            const size = Math.min(w / cols / (compare ? 2 : 1), h / rows);
            const x = w * (((index % cols) + 0.5) / cols - 0.5) + offset * size * 0.93;
            const y = h * (0.5 - (Math.floor(index / cols) + 0.5) / rows);
            const hit = marked && index === removed.at(-1);
            m.position.set(x, y, compare ? 0.075 : 0);
            m.scale.setScalar(size * (marked ? 0.5 - 0.3 * (hit ? t : 1) : 0.49));
            m.rotation.y = (compare ? 0 : 0.18) + (hit ? (1 - t) * Math.PI * 2 : 0);
          });
          return removed.length && t < 1;
        },
      };
    },
    [question, removed, n, cols, rows, compare],
  );
  return (
    <ToyStage
      name="subtraction"
      model={model}
      label={
        compare
          ? 'Match blue and gold counters. Find the gaps.'
          : 'Tap a toy to take it away. Tap again to undo.'
      }
    />
  );
}
