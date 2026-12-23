import { Group, DodecahedronGeometry, OctahedronGeometry, CylinderGeometry } from 'three';
import { toolkit, podium } from '../shared/toyParts.js';

export function toy(k, parent, kind) {
  const p = new Group();
  parent.add(p);
  const { ball, ring, bevel, add, band } = k;
  const gold = 0xffb300,
    navy = 0x241158,
    sky = 0x03dcff;
  function hoop(c, r, t = 0.065) {
    const m = ring(p, c, 0, r, t);
    m.rotation.x = 0;
    return m;
  }
  const eyes = () => {
    for (const s of [-1, 1]) {
      ball(p, navy, s * 0.19, 0.03, 0.54, 0.073, 0.124, 0.07);
      ball(p, 0xffffff, s * 0.19 - 0.02, 0.085, 0.606, 0.03, 0.03, 0.03, true);
    }
    ball(p, 0xce2564, 0, -0.15, 0.58, 0.09, 0.058, 0.04);
  };
  switch (kind) {
    case 'apple':
      for (const s of [-1, 1]) ball(p, 0xff183a, s * 0.22, -0.1, 0, 0.49, 0.59, 0.57);
      band(p, 0x7b331a, 0.51, 0.055, 0.46);
      ball(p, 0x67e600, 0.24, 0.62, 0, 0.3, 0.13, 0.14).rotation.z = 0.43;
      break;
    case 'flower':
      for (let i = 0; i < 6; i++) ball(p, 0xff3399, 0.49 * Math.cos(i * 1.047), 0.49 * Math.sin(i * 1.047), 0, 0.32);
      ball(p, gold, 0, 0, 0.2, 0.36);
      break;
    case 'shell':
      for (let i = -3; i <= 3; i++)
        ball(p, i % 2 ? 0x128fff : sky, i * 0.18, 0.08, 0, 0.18, 0.67 - Math.abs(i) * 0.09, 0.24).rotation.z =
          -i * 0.22;
      ball(p, 0x2357ea, 0, -0.51, 0, 0.41, 0.16, 0.21);
      break;
    case 'cookie':
      ball(p, 0xe78937, 0, 0, 0, 0.74, 0.74, 0.27);
      for (let i = 0; i < 8; i++) ball(p, 0x5b251c, 0.48 * Math.sin(i * 2.4), 0.48 * Math.cos(i * 2.4), 0.21, 0.093);
      ball(p, 0x5b251c, 0, 0, 0.26, 0.12);
      break;
    case 'balloon':
      ball(p, 0xff1468, 0, 0.15, 0, 0.54, 0.64, 0.54);
      band(p, 0xffffee, -0.65, 0.023, 0.39);
      band(p, 0xfb0b51, -0.48, 0.04, 0.13, 0.115);
      break;
    case 'orange':
      ball(p, 0xff7c00, 0, 0, 0, 0.71);
      ball(p, 0x4fd222, 0.2, 0.64, 0, 0.3, 0.1, 0.14).rotation.z = 0.33;
      break;
    case 'kite':
      bevel(p, 0xf53576, [
        [0, 0.83],
        [-0.6, 0.21],
        [0, -0.62],
        [0.6, 0.21],
      ]);
      bevel(p, gold, [
        [0, 0.8],
        [0.55, 0.21],
        [0, 0.21],
      ]).position.z = 0.046;
      bevel(p, sky, [
        [0, -0.59],
        [-0.55, 0.21],
        [0, 0.21],
      ]).position.z = 0.046;
      band(p, 0xffffff, -0.69, 0.026, 0.3);
      break;
    case 'moon':
      ball(p, 0xffdf4d, 0, 0, 0, 0.74);
      for (const [x, y] of [
        [-0.43, 0.24],
        [0.33, 0.37],
        [-0.24, -0.38],
      ])
        ball(p, 0xe69321, x, y, 0.55, 0.168, 0.17, 0.1);
      break;
    case 'crystal':
    case 'gem':
    case 'crater-gem':
    case 'ring-stone':
      add(p, new OctahedronGeometry(0.8), kind === 'crater-gem' ? sky : 0xb738ff, 0, 0, 0).rotation.y = 0.47;
      if (kind === 'ring-stone') hoop(gold, 0.85);
      break;
    case 'moon-rock':
      add(p, new DodecahedronGeometry(0.75), 0xaebcf2, 0, 0, 0);
      for (const s of [-1, 1]) ball(p, 0x7060ac, s * 0.29, s * 0.21, 0.55, 0.18, 0.16, 0.08);
      break;
    case 'satellite-bolt':
      add(p, new CylinderGeometry(0.56, 0.56, 0.4, 6), 0x4997ff, 0, 0.33, 0);
      for (let i = 0; i < 4; i++) band(p, i % 2 ? 0xb8ebff : 0x5b6fc5, -0.02 - i * 0.16, 0.29, 0.16, 0.38);
      break;
    case 'solar-panel':
    case 'observatory-window':
      bevel(p, 0xc6ecff, [
        [-0.72, -0.6],
        [0.72, -0.6],
        [0.72, 0.6],
        [-0.72, 0.6],
      ]);
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          bevel(
            p,
            kind === 'solar-panel' ? 0x274ee9 : gold,
            [
              [0.1, 0.1],
              [0.61, 0.1],
              [0.61, 0.49],
              [0.1, 0.49],
            ].map(([x, y]) => [s * x, t * y]),
          ).position.z = 0.12;
      break;
    case 'firefly':
      for (const s of [-1, 1]) ball(p, 0x89eeff, s * 0.47, 0.21, 0, 0.24, 0.48, 0.18).rotation.z = -s * 0.68;
      ball(p, gold, 0, -0.25, 0, 0.43, 0.53, 0.45);
      ball(p, navy, 0, 0.24, 0.15, 0.42);
      for (const s of [-1, 1]) ball(p, 0xffffff, s * 0.16, 0.28, 0.52, 0.065, 0.1, 0.06, true);
      break;
    case 'berry':
      ball(p, 0x6242ff, 0, -0.05, 0, 0.66);
      for (const s of [-1, 1]) ball(p, 0x5fea31, s * 0.22, 0.55, 0.01, 0.36, 0.16, 0.13).rotation.z = s * 0.47;
      break;
    case 'meteor':
    case 'comet-seed':
      // A round head with three streaming tails and a smile.
      for (const [y, length, color] of [[0.3, 0.62, 0xffe45c], [0, 0.86, 0xffb52e], [-0.3, 0.56, 0xffe45c]])
        ball(p, color, 0.42, 0.42 + y * 0.72, -0.12, length, 0.15, 0.13).rotation.z = 0.76;
      ball(p, kind === 'meteor' ? 0xe23f26 : 0xff7a1c, -0.22, -0.22, 0.08, 0.52);
      for (const s of [-1, 1]) {
        ball(p, 0xffffff, -0.22 + s * 0.18, -0.12, 0.54, 0.11, 0.14, 0.07);
        ball(p, navy, -0.22 + s * 0.18, -0.13, 0.61, 0.055, 0.08, 0.04);
      }
      break;
    case 'rocket-light':
      for (const s of [-1, 1]) ball(p, 0xff2851, s * 0.42, -0.36, -0.05, 0.2, 0.34, 0.14).rotation.z = s * 0.5;
      ball(p, 0xffb52e, 0, -0.74, 0, 0.17, 0.26, 0.15);
      ball(p, 0xf4f7ff, 0, 0, 0, 0.4, 0.74, 0.4);
      ball(p, 0xff2851, 0, 0.56, 0, 0.25, 0.3, 0.25);
      ball(p, 0x2357ea, 0, 0.1, 0.32, 0.2, 0.2, 0.13);
      ball(p, 0x9be8ff, 0, 0.1, 0.39, 0.13, 0.13, 0.09);
      break;
    case 'planet':
      ball(p, 0x3281ff, 0, 0, 0, 0.58);
      hoop(gold, 0.84, 0.09).rotation.set(1.17, 0, 0.3, 'ZXY');
      break;
    case 'gold-counter':
    case 'nebula':
    case 'counter':
      ball(
        p,
        kind === 'gold-counter'
          ? gold
          : kind === 'counter'
            ? 0x00c7bb
            : 0xc320ff,
        0,
        0,
        0,
        0.68,
      );
      hoop(gold, 0.72, 0.043);
      break;
    default:
      bevel(
        p,
        gold,
        Array.from({ length: 10 }, (_, i) => {
          const a = (i * Math.PI) / 5,
            r = i % 2 ? 0.45 : 0.84;
          return [r * Math.sin(a), r * Math.cos(a)];
        }),
        0.32,
      );
      ball(p, 0xffc300, 0, 0, 0, 0.5, 0.5, 0.57);
      eyes();
  }
  return p;
}

export function surveySize(objects) {
  return Math.min(
    2.85,
    ...objects.map(
      ({ x, y }, i) =>
        Math.min(
          x,
          y,
          100 - x,
          100 - y,
          ...objects.map((o, j) => (i === j ? 100 : Math.hypot(x - o.x, y - o.y) / 2)),
        ) / 10,
    ),
  );
}
export function surveyModel(round, taps = []) {
  const k = toolkit(),
    r = surveySize(round.objects);
  // A recessed observatory. Keep scenery behind the target plane so hit boxes never drift.
  for (let i = 0; i < 3; i++) {
    const rim = k.ring(k.root, [0x817dff, 0x1260b9, 0x54e5ff][i], 0, 4.75 + i * 0.31, i === 1 ? 0.18 : 0.057);
    rim.rotation.x = 0;
    rim.position.z = -2;
  }
  const pieces = round.objects.map(({ id, x, y }) => {
    const holder = new Group();
    k.group.add(holder);
    holder.position.set((x - 50) / 10, (50 - y) / 10, 0);
    holder.scale.setScalar(r);
    const figure = toy(k, holder, round.scene.motif);
    // Allocate each halo once. A sweep updates the marks in the same scene.
    const halo = k.ring(holder, 0xffec38, 0, 0.93, 0.045, true);
    halo.rotation.x = 0;
    halo.position.z = -0.18;
    return { figure, halo, id };
  });
  return {
    ...k,
    width: 10,
    height: 10,
    pose(ms, still, aspect, marks = taps) {
      const t = still ? 1 : Math.min(1, ms / 470);
      pieces.forEach(({ figure, halo, id }) => {
        const hit = id === marks.at(-1);
        halo.visible = marks.includes(id);
        figure.rotation.y = 0.16 + (hit ? Math.PI * 2 * (1 - t) ** 2 : 0);
        figure.position.z = hit ? 0.48 * Math.sin(t * Math.PI) : 0;
      });
      return t < 1 && marks.length > 0;
    },
  };
}
export function slots(n, span, height) {
  if (!n) return [];
  const cols = Math.min(5, n, Math.ceil(Math.sqrt((n * span) / height))),
    rows = Math.ceil(n / cols);
  const d = Math.min(span / cols, height / rows, 2.9);
  return Array.from({ length: n }, (_, i) => [
    ((i % cols) - (Math.min(cols, n - Math.floor(i / cols) * cols) - 1) / 2) * d,
    ((rows - 1) / 2 - Math.floor(i / cols)) * d,
    d * 0.49,
  ]);
}
export function sumModel(q) {
  const k = toolkit(),
    { a, b, object } = q,
    bond = q.type === 'bond';
  for (const side of [-1, 1]) {
    const arch = k.ring(k.root, 0x456cfa, 0, 4.23, 0.18);
    arch.rotation.x = 0;
    arch.position.z = -4;
    arch.position.x = side * 0.4;
  }
  const sets = [],
    all = slots(a + b, 10, 5.5);
  function base(x, y, r) {
    const deck = podium(k, y, r);
    deck.position.x = x;
    deck.rotation.x = 0.24;
    deck.scale.z = 0.58;
    return deck;
  }
  const left = base(-3, -2.47, 2.56),
    right = base(3, -2.47, 2.56),
    center = base(0, -2.47, 4.72);
  const sign = k.label(k.group, '+', 0, 0, 0.1, 1.3);
  for (const [n, offset, x] of [
    [a, 0, -3],
    [b, a, 3],
  ]) {
    if (!n) {
      const tag = k.label(k.group, '0', x, 0, 0, 1.8);
      sets.push({ tag, x });
      continue;
    }
    slots(n, 4.85, 4.38).forEach(([u, v, s], i) => {
      const m = toy(k, k.group, bond && x > 0 ? 'gold-counter' : object);

      sets.push({ m, from: [x + u, v + 0.16, s], to: all[i + offset] });
    });
  }
  // The same meshes track a finger and settle to the nearer tray on release.
  // Number bonds start whole, then split into the known and missing parts.
  let displayed, origin, previous;
  return {
    ...k,
    width: 11.9,
    height: 7.65,
    pose(ms, still, aspect, state) {
      const target = Number(state.joined !== bond);
      if (previous !== state) {
        origin = displayed ?? target;
        previous = state;
      }
      const t = still ? 1 : Math.min(1, ms / 500);
      const p =
        state.position == null
          ? origin + (target - origin) * t * t * (3 - 2 * t)
          : bond
            ? 1 - state.position
            : state.position;
      displayed = p;
      left.visible = right.visible = sign.visible = p < 0.5;
      center.visible = p >= 0.5;
      sets.forEach(({ tag, m, from, to, x: side }) => {
        if (tag) {
          tag.visible = p < 0.5 || (a + b === 0 && side < 0);
          tag.position.x = a + b === 0 ? side * (1 - p) : side;
          return;
        }
        const [x, y, r] = from.map((v, i) => v + (to[i] - v) * p);
        m.position.set(x, y + 0.65 * Math.sin(p * Math.PI), Math.sin(p * Math.PI) * 0.8);
        m.rotation.y = 0.15 + Math.sin(Math.PI * p) * 0.87;
        m.scale.setScalar(r);
      });
      return state.position == null && origin !== target && t < 1;
    },
  };
}
