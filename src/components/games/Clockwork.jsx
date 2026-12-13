import { monsterTrack } from './monsterTrack.js';
import { useMemo } from 'react';
import { Group, BoxGeometry } from 'three';
import ToyStage from '../shared/ToyStage.jsx';
import { toolkit } from '../shared/toyParts.js';
import { toy } from './numberToys.js';
import './clockwork.css';

function dial() {
  const k = toolkit(),
    { root, ring, ball, band, label, add } = k;
  const face = new Group();
  face.rotation.x = Math.PI / 2;
  root.add(face);
  band(face, 0x2c20aa, -0.41, 4.57, 0.72, 4.3);
  ring(face, 0x6aeaff, -0.12, 4.46, 0.19);
  ring(face, 0xf9a618, 0.01, 4.18, 0.24);
  band(face, 0x15418b, -0.04, 4, 0.17);
  const tick = new BoxGeometry(0.056, 0.26, 0.05);
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      x = Math.sin(a),
      y = Math.cos(a);
    if (i % 5 === 0) {
      ball(root, 0xffc824, x * 3.75, y * 3.75, 0.12, 0.124);
      label(root, String(i / 5 || 12), x * 3.08, y * 3.08, 0.14, 1.16, false);
    } else add(root, tick, 0x8bcfff, x * 3.79, y * 3.79, 0.12, true).rotation.z = -a;
  }
  function hand(color, r, length, z) {
    const g = new Group();
    root.add(g);
    g.position.z = z;
    k.bevel(
      g,
      color,
      [
        [-r, -0.31],
        [r, -0.31],
        [r, length - 0.25],
        [0, length],
        [-r, length - 0.25],
      ],
      0.1,
    );
    return g;
  }
  const hour = hand(0xff2343, 0.16, 1.72, 0.48),
    minute = hand(0x00b9ff, 0.1, 2.42, 0.24);
  ball(root, 0xffbd13, 0, 0, 0.67, 0.31);
  return {
    ...k,
    width: 9.86,
    height: 9.86,
    pose(ms, reduced, aspect, angles) {
      hour.rotation.z = (-angles.hour * Math.PI) / 180;
      minute.rotation.z = (-angles.minute * Math.PI) / 180;
      return false;
    },
  };
}
export function Clockwork({ angles }) {
  return (
    <ToyStage
      name="timeteller"
      model={dial}
      state={angles}
      label="Short red hour hand and long blue minute hand"
    />
  );
}
function monster(k) {
  const m = new Group();
  k.root.add(m);
  const { ball } = k;
  ball(m, 0x8845ed, 0, 0, 0, 0.81, 0.76, 0.54);
  for (const s of [-1, 1]) {
    ball(m, 0xffba10, 0.51 * s, 0.6, 0, 0.16, 0.38, 0.16).rotation.z = -s * 0.55;
    ball(m, 0xce7aff, 0.72 * s, -0.16, 0, 0.24, 0.38, 0.26).rotation.z = s * 0.68;
    ball(m, 0xfe53bd, 0.4 * s, -0.65, 0, 0.36, 0.22, 0.38);
    ball(m, 0xffffff, s * 0.29, 0.16, 0.44, 0.28);
    ball(m, 0x2e136b, s * 0.27, 0.14, 0.62, 0.15);
    ball(m, 0xffffff, s * 0.27 - 0.04, 0.21, 0.74, 0.05, 0.05, 0.05, true);
  }
  ball(m, 0x390852, 0, -0.24, 0.5, 0.31, 0.15, 0.07);
  ball(m, 0xfb4596, 0, -0.3, 0.56, 0.19, 0.08, 0.03);
  return m;
}
function nursery({ model, cols }) {
  const k = toolkit(),
    pieces = [];
  if (model.type === 'count') {
    for (let i = 0; i < model.count; i++) pieces.push(toy(k, k.root, model.objectName));
  } else if (model.type === 'ten-frame') {
    for (let i = 0; i < 20; i++) {
      const g = new Group();
      k.root.add(g);
      const hole = k.ring(g, 0x3f63b3, 0, 0.85, 0.08);
      hole.rotation.x = 0;
      const counter = toy(k, g, model.operation === 'add' && i >= model.first ? 'counter' : 'gold-counter');
      const strike = k.add(g, new BoxGeometry(1.62, 0.145, 0.1), 0xff3a55, 0, 0, 0.75, true);
      strike.rotation.z = 0.77;
      pieces.push({ g, counter, strike, hole });
    }
  } else pieces.push(monster(k));
  const beacon = model.type === 'number-line' ? k.ball(k.root, 0xffeb30, 0, 0, 0, 0.1) : null;
  let previous,
    changedAt = 0,
    progress = 1;
  return {
    ...k,
    width: 10,
    height: 3,
    pose(ms, still, aspect, state) {
      const w = Math.max(10, 3 * aspect),
        h = w / aspect,
        t = still ? 1 : Math.min(ms / 375, 1);
      if (model.type === 'number-line') {
        const { from, to, length } = state;
        if (previous !== to) {
          changedAt = performance.now();
          previous = to;
        }
        const duration = from === to ? 0 : Math.min(1200, Math.abs(from - to) * 280);
        progress = still || !duration ? 1 : Math.min(1, (performance.now() - changedAt) / duration);
        const { size, tick, centre } = monsterTrack(w, h, from + (to - from) * progress, length);
        const m = pieces[0];
        const jump = Math.abs(Math.sin(progress * Math.PI * Math.max(1, Math.abs(to - from))));
        m.position.set(centre, -h * 0.48 + size * (1.18 + jump * 0.43), 0);
        beacon.position.set(tick, -h * 0.48 + size * 0.12, 0);
        beacon.scale.setScalar(Math.min((w / length) * 0.32, size * 0.11));
        m.scale.setScalar(size);
        m.rotation.z = 0.16 * jump;
        return progress < 1;
      } else {
        const rows = Math.ceil(pieces.length / cols);
        const d = Math.min(w / cols, h / (rows + 0.25));
        pieces.forEach((item, i) => {
          const x = w * (((i % cols) + 0.5) / cols - 0.5),
            y = h * (0.5 - (Math.floor(i / cols) + 0.5) / rows);
          if (model.type === 'count') {
            item.position.set(x, y, 0);
            item.scale.setScalar(0.5 * d);
            item.rotation.y = 0.19 + (i === state.last ? Math.PI * 2 * (1 - t) ** 2 : 0);
          } else {
            const { counter, strike, hole, g } = item,
              cell = state.cells[i];
            g.position.set(((i % 5) - 2) * d, (1.5 - Math.floor(i / 5) + (i < 10 ? 0.11 : -0.11)) * d, 0);
            g.scale.setScalar(0.49 * d);
            counter.visible = cell.visible;
            const away = model.operation === 'subtract' && state.taken && cell.visible && i >= model.answer;
            strike.visible = away;
            counter.position.y = away ? -0.3 : 0;
            hole.scale.setScalar(cell.counted ? 1.1 : 1);
            counter.scale.setScalar(away ? 0.58 : cell.counted ? 1.05 : 0.86);
          }
        });
      }
      return t < 1;
    },
  };
}
export function Nursery({ model, cols, state }) {
  const build = useMemo(() => () => nursery({ model, cols }), [model, cols]);
  return (
    <ToyStage
      name="math"
      model={build}
      state={state}
      label={
        model.type === 'number-line'
          ? 'Jump with the monster'
          : model.type === 'count'
            ? 'Count each toy'
            : 'Two frames of ten'
      }
    />
  );
}
