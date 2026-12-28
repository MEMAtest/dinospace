import { ExtrudeGeometry, Group, Shape, SplineCurve, Vector2 } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { PARTS, partOf } from './rocketParts.js';

const WHITE = '#f7f8fc',
  GREY = '#b9c1d6',
  DARK = '#4a5270',
  GOLD = '#ffc42e',
  BANDS = ['#f0433f', '#ff8a2e', '#ffd23c', '#35b45a', '#2f7df0', '#8b4fe0'];
// How wide each body is on the way up. Every body stands from 1 to 4.6, so every nose and engine fits every body.
const SIDE = {
  tall: [
    [0.86, 1],
    [1.12, 1.9],
    [1.16, 3],
    [1.02, 4.1],
    [0.86, 4.6],
  ],
  round: [
    [0.8, 1],
    [1.5, 1.75],
    [1.72, 2.75],
    [1.42, 3.85],
    [0.86, 4.6],
  ],
  thin: [
    [0.68, 1],
    [0.8, 1.9],
    [0.82, 3.1],
    [0.8, 4.1],
    [0.74, 4.6],
  ],
  wobbly: [
    [0.72, 1],
    [1.42, 1.7],
    [1.3, 2.4],
    [0.88, 2.9],
    [1.2, 3.5],
    [1.1, 4.1],
    [0.74, 4.6],
  ],
};
SIDE.ring = SIDE.tall;
const curves = Object.fromEntries(
  Object.entries(SIDE).map(([id, side]) => [id, new SplineCurve(side.map(([x, y]) => new Vector2(x, y))).getPoints(48)]),
);
// How wide a body is at one height.
export const wide = (body, y) => {
  const all = curves[body ?? 'tall'],
    i = Math.max(
      1,
      all.findIndex((p) => p.y >= y),
    ),
    [a, b] = [all[i - 1], all[i]],
    t = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1)));
  return a.x + (b.x - a.x) * t;
};
// Lays something round flat against the front of the body, so that its edge does not sink in.
const lay = (one, body, y, out) => {
  const r = wide(body, y);
  one.position.set(0, y, r + out + 0.14 / r);
  one.rotation.x = Math.atan((wide(body, y + 0.3) - wide(body, y - 0.3)) / 0.6);
};
// A flat shape cut out of a sheet: straight edges, or one smooth line right round.
const cut = (k, id, points, deep = 0.12, smooth = false) =>
  k.shape(`cut-${id}`, () => {
    const s = new Shape(),
      way = points.map(([x, y]) => new Vector2(x, y));
    s.moveTo(way[0].x, way[0].y);
    if (smooth) s.splineThru([...way.slice(1), way[0]]);
    else way.slice(1).forEach((p) => s.lineTo(p.x, p.y));
    return new ExtrudeGeometry(s, { depth: deep, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 20 });
  });
// Three things standing round the body, between the legs.
const around = (g, n, r, build) => {
  for (let i = 0; i < n; i += 1) {
    const one = new Group(),
      a = (i / n) * TAU + Math.PI / 3;
    build(one);
    one.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    one.rotation.y = -a;
    g.add(one);
  }
};
const pair = (g, r, build) => {
  for (const s of [1, -1]) {
    const one = new Group();
    build(one, s);
    one.position.x = s * r;
    if (s < 0) one.rotation.y = Math.PI;
    g.add(one);
  }
};
const leg = (k, g, a) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  k.limb(g, GREY, [c * 0.7, 1.5, s * 0.7], [c * 1.75, 0.24, s * 1.75], 0.09);
  k.drum(g, 0.36, 0.42, 0.14, DARK, c * 1.75, 0.1, s * 1.75, 16);
};

const BODY = (k, g, id, c, paint) => {
  if (paint === 'rainbow') {
    const all = curves[id];
    BANDS.forEach((colour, i) =>
      k.turned(
        g,
        `band-${id}-${i}`,
        colour,
        all.slice(i * 8, i * 8 + 9).map((p) => [p.x, p.y]),
        32,
      ),
    );
  } else
    k.turned(
      g,
      `hull-${id}`,
      c.main,
      curves[id].filter((_, i) => i % 4 === 0).map((p) => [p.x, p.y]),
      32,
    );
  k.drum(g, wide(id, 1), wide(id, 1), 0.06, DARK, 0, 1, 0, 28);
  k.drum(g, wide(id, 4.6), wide(id, 4.6), 0.05, DARK, 0, 4.6, 0, 28);
  const port = new Group();
  k.hoop(port, 0.46, 0.1, c.trim, 0, 0, 0);
  k.ball(port, 0.42, '#9fe4ff', 0, 0, -0.05).scale.z = 0.36;
  lay(port, id, 3.4, 0.02);
  g.add(port);
  for (let i = 0; i < 3; i += 1) leg(k, g, (i / 3) * TAU + TAU / 3);
  if (id === 'ring') {
    const o = k.hoop(g, 1.9, 0.16, GOLD, 0, 2.3, 0);
    // It hangs low and leans, so that from the front it is a ring and not a stick.
    o.rotation.set(Math.PI / 2 - 0.42, 0.16, 0);
    o.scale.z = 0.5;
    const p = k.hoop(g, 2.24, 0.09, WHITE, 0, 2.3, 0);
    p.rotation.copy(o.rotation);
    p.scale.z = 0.5;
  }
};

// Every nose stands on y = 0 and is one wide.
const NOSE = {
  point: (k, g, c) =>
    k.turned(
      g,
      'n-point',
      c.trim,
      [
        [1, 0],
        [0.74, 0.62],
        [0.36, 1.2],
        [0, 1.6],
      ],
      32,
    ),
  dome: (k, g, c) => {
    k.turned(
      g,
      'n-dome',
      c.trim,
      [
        [1, 0],
        [0.97, 0.4],
        [0.66, 0.86],
        [0, 1.04],
      ],
      32,
    );
    k.drum(g, 0.05, 0.05, 0.5, GREY, 0, 1.24, 0, 8);
    k.ball(g, 0.16, '#ff5a5a', 0, 1.52, 0);
  },
  crown: (k, g) => {
    k.drum(g, 1.02, 0.98, 0.5, GOLD, 0, 0.25, 0, 30);
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * TAU + Math.PI / 2,
        [x, z] = [Math.cos(a) * 0.92, Math.sin(a) * 0.92];
      k.turned(
        g,
        'n-spike',
        GOLD,
        [
          [0.3, 0],
          [0.16, 0.5],
          [0, 0.8],
        ],
        10,
      ).position.set(x, 0.42, z);
      k.ball(g, 0.13, WHITE, x, 1.26, z);
      k.ball(g, 0.12, ['#f0433f', '#2f7df0', '#35b45a'][i % 3], x * 1.08, 0.26, z * 1.08);
    }
    k.ball(g, 0.82, '#a83250', 0, 0.44, 0).scale.y = 0.75;
  },
  dino: (k, g) => {
    const G = '#4fb84a',
      D = '#2f8f3d';
    k.egg(g, G, [0, 0.62, -0.05], [1.9, 1.7, 1.8]);
    k.egg(g, G, [0, 0.42, 0.72], [1.4, 0.86, 1.2]);
    k.egg(g, '#f3e6b8', [0, 0.18, 0.72], [1.2, 0.5, 1.06]);
    for (const s of [-1, 1]) {
      k.ball(g, 0.27, WHITE, s * 0.5, 1.12, 0.52);
      k.ball(g, 0.15, '#24305c', s * 0.52, 1.14, 0.71);
      k.ball(g, 0.06, D, s * 0.22, 0.68, 1.24);
      for (const x of [0.2, 0.44])
        k.turned(
          g,
          'n-tooth',
          WHITE,
          [
            [0, -0.2],
            [0.08, 0],
            [0, 0.02],
          ],
          8,
        ).position.set(s * x, 0.26, 1.24 - x * 0.35);
    }
    for (let i = 0; i < 4; i += 1)
      k.turned(
        g,
        'n-horn',
        '#ffb52e',
        [
          [0.2, 0],
          [0.12, 0.24],
          [0, 0.44],
        ],
        8,
      ).position.set(0, 1.42 - i * i * 0.1, 0.1 - i * 0.32);
  },
  drill: (k, g) => {
    k.drum(g, 1, 1, 0.24, DARK, 0, 0.12, 0, 28);
    k.turned(
      g,
      'n-drill',
      '#d3dae8',
      [
        [0.92, 0.2],
        [0.46, 1.02],
        [0, 1.8],
      ],
      24,
    );
    const at = Array.from({ length: 34 }, (_, i) => {
      const t = i / 33,
        r = 0.95 * (1 - t) + 0.03,
        a = t * TAU * 3.2;
      return [Math.cos(a) * r, 0.24 + t * 1.5, Math.sin(a) * r];
    });
    k.hose(g, '#7c8aa8', at, [0.12, 0.09, 0.03], 7, 70);
  },
  windmill: (k, g, c) => {
    k.turned(
      g,
      'n-mill',
      c.trim,
      [
        [1, 0],
        [0.86, 0.5],
        [0.4, 0.9],
        [0, 1.02],
      ],
      32,
    );
    k.drum(g, 0.09, 0.09, 0.5, GREY, 0, 1.16, 0, 10);
    const fan = k.part(g, [0, 1.42, 0], ['y', 0, 0, 0]);
    k.ball(fan, 0.2, GOLD, 0, 0, 0);
    for (let i = 0; i < 4; i += 1) {
      const blade = new Group();
      const b = k.egg(blade, BANDS[i + (i > 1 ? 1 : 0)], [0.76, 0, 0], [1.2, 0.1, 0.46]);
      b.rotation.x = 0.35;
      blade.rotation.y = (i / 4) * TAU;
      fan.add(blade);
    }
    fan.userData.fan = true;
  },
};

const WINGS = {
  fins: (k, g, c, body) =>
    around(g, 3, wide(body, 1.7) - 0.14, (one) => {
      const f = k.put(
        one,
        cut(k, 'fin', [
          [0, 0],
          [1.15, -0.85],
          [1.2, -0.1],
          [0.52, 1.1],
          [0, 1.5],
        ]),
        c.trim,
        0,
        1.45,
        -0.06,
      );
      return f;
    }),
  plane: (k, g, c, body) =>
    pair(g, wide(body, 2.4) - 0.16, (one) => {
      k.put(
        one,
        cut(k, 'plane', [
          [0, 0],
          [2.1, -0.75],
          [2.3, -0.4],
          [2.2, 0],
          [0, 1.6],
        ]),
        c.trim,
        0,
        1.9,
        -0.06,
      );
      k.ball(one, 0.13, '#ff5a5a', 2.2, 1.7, 0);
    }),
  boosters: (k, g, c, body) =>
    pair(g, wide(body, 2.3) + 0.36, (one) => {
      k.drum(one, 0.42, 0.42, 1.9, c.trim, 0, 2.25, 0, 22);
      k.turned(
        one,
        'w-tip',
        c.main,
        [
          [0.42, 0],
          [0.28, 0.44],
          [0, 0.8],
        ],
        20,
      ).position.y = 3.2;
      k.drum(one, 0.2, 0.36, 0.34, DARK, 0, 1.14, 0, 18);
      k.box(one, 0.5, 0.3, 0.24, GREY, -0.42, 2.6, 0, 0.05);
      k.box(one, 0.5, 0.3, 0.24, GREY, -0.42, 1.8, 0, 0.05);
      k.drum(one, 0.45, 0.45, 0.14, GOLD, 0, 2.9, 0, 22);
    }),
  butterfly: (k, g, c, body) =>
    pair(g, wide(body, 2.6) - 0.2, (one) => {
      const lobe = (id, points, colour, z) => k.put(one, cut(k, id, points, 0.08, true), colour, 0, 2.6, z);
      const up = [
          [0, 0],
          [0.7, 1.35],
          [1.75, 1.75],
          [2.1, 0.95],
          [1.3, 0.05],
        ],
        low = [
          [0, 0],
          [1.1, -0.1],
          [1.5, -0.8],
          [0.95, -1.35],
          [0.3, -0.85],
        ],
        small = (p) => p.map(([x, y]) => [x * 0.72 + 0.2, y * 0.72 + Math.sign(y) * 0.08]);
      lobe('bf-up', up, '#ff6fb0', -0.05);
      lobe('bf-low', low, '#8b4fe0', -0.05);
      lobe('bf-up2', small(up), '#ffd23c', 0.02);
      lobe('bf-low2', small(low), '#6de0ff', 0.02);
      for (const z of [-0.09, 0.15]) {
        k.ball(one, 0.17, WHITE, 1.45, 3.75, z).scale.z = 0.3;
        k.ball(one, 0.12, WHITE, 0.95, 3.35, z).scale.z = 0.3;
      }
    }),
  ice: (k, g, _, body) =>
    around(g, 3, wide(body, 1.8) - 0.1, (one) => {
      for (const [x, y, h, tilt, colour] of [
        [0.1, 1.5, 1.9, -0.42, '#bff2ff'],
        [0.34, 1.25, 1.5, -0.85, '#8fdcff'],
        [0.4, 1.05, 1.0, -1.35, '#e4fbff'],
      ]) {
        const shard = k.turned(
          one,
          `w-ice${h}`,
          colour,
          [
            [0.02, 0],
            [0.24, h * 0.3],
            [0.2, h * 0.7],
            [0, h],
          ],
          6,
        );
        shard.position.set(x, y, 0);
        shard.rotation.z = tilt;
      }
    }),
};
const jet = (k, g, x, z, s, c) => {
  k.drum(g, 0.4 * s, 0.76 * s, 0.6, '#dfe5f2', x, 0.72, z, 24);
  k.drum(g, 0.82 * s, 0.82 * s, 0.14, c.trim, x, 0.42, z, 24);
  k.drum(g, 0.46 * s, 0.46 * s, 0.1, DARK, x, 1, z, 20);
};
// Side by side, so that they can be counted from the front.
const duo = [
    [-0.56, 0],
    [0.56, 0],
  ],
  trio = [
    [-0.92, 0],
    [0, 0],
    [0.92, 0],
  ];
const ENGINE = {
  one: (k, g, c) => jet(k, g, 0, 0, 1, c),
  two: (k, g, c) => duo.forEach(([x, z]) => jet(k, g, x, z, 0.64, c)),
  three: (k, g, c) => {
    k.box(g, 2.3, 0.16, 0.5, DARK, 0, 1.04, 0, 0.06);
    trio.forEach(([x, z]) => jet(k, g, x, z, 0.54, c));
  },
  giant: (k, g) => {
    k.turned(
      g,
      'e-giant',
      '#59648c',
      [
        [0.5, 1.02],
        [0.74, 0.8],
        [1.1, 0.42],
      ],
      30,
    );
    BANDS.slice(0, 3).forEach((colour, i) => {
      k.hoop(g, 0.68 + i * 0.2, 0.06, colour, 0, 0.86 - i * 0.19, 0).rotation.x = Math.PI / 2;
    });
  },
};
// Where the fire comes out: [x, z, how wide], and its colours from the outside in.
export const FIRES = Object.freeze({
  one: { at: [[0, 0, 1]], colours: ['#ff8a2e', '#ffe27a', '#ffffff'] },
  two: {
    at: duo.map(([x, z]) => [x, z, 0.64]),
    colours: ['#ff8a2e', '#ffe27a', '#ffffff'],
  },
  three: { at: trio.map(([x, z]) => [x, z, 0.56]), colours: ['#ff8a2e', '#ffe27a', '#ffffff'] },
  giant: { at: [[0, 0, 1.7]], colours: ['#ff4f8b', '#ffd23c', '#6de0ff'] },
});

const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const BADGE = {
  star: (k) =>
    cut(
      k,
      'b-star',
      ring(10, (i) => {
        const a = (i / 10) * TAU + Math.PI / 2,
          r = i % 2 ? 0.22 : 0.5;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
      0.1,
    ),
  heart: (k) =>
    cut(
      k,
      'b-heart',
      ring(28, (i) => {
        const a = (i / 28) * TAU;
        return [
          0.028 * 16 * Math.sin(a) ** 3,
          0.028 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
        ];
      }),
      0.1,
    ),
  bolt: (k) =>
    cut(
      k,
      'b-bolt',
      [
        [0.12, 0.52],
        [-0.32, -0.06],
        [-0.04, -0.06],
        [-0.14, -0.52],
        [0.32, 0.1],
        [0.04, 0.1],
      ],
      0.1,
    ),
};
const PIC = { star: '#ffd23c', heart: '#ff4f7e', bolt: '#ffe14a' };
function badge(k, g, id, body) {
  const one = new Group();
  // A white round plate, so the picture shows on every colour.
  const plate = k.drum(one, 0.56, 0.56, 0.08, WHITE, 0, 0, 0, 30);
  plate.rotation.x = Math.PI / 2;
  k.hoop(one, 0.56, 0.05, DARK, 0, 0, 0.02);
  if (BADGE[id]) k.put(one, BADGE[id](k), PIC[id], 0, 0, 0.04).scale.setScalar(0.78);
  if (id === 'print') {
    k.ball(one, 0.2, '#35b45a', 0, -0.17, 0.06).scale.z = 0.4;
    for (const [x, py, t] of [
      [-0.24, 0.12, 0.5],
      [0, 0.24, 0],
      [0.24, 0.12, -0.5],
    ])
      k.egg(one, '#35b45a', [x, py, 0.06], [0.17, 0.42, 0.14], t);
  }
  if (id === 'planet') {
    k.ball(one, 0.27, '#ff9d4a', 0, 0, 0.06).scale.z = 0.5;
    const o = k.hoop(one, 0.42, 0.05, '#8b4fe0', 0, 0, 0.12);
    o.scale.y = 0.36;
    o.rotation.z = 0.35;
  }
  lay(one, body, 2.18, 0);
  g.add(one);
}

// The paint he sees before he has chosen any.
export const paintOf = (design) => partOf('paint', design.paint) ?? partOf('paint', 'white');
// One part by itself, on whatever body the rocket has.
export function buildPart(k, g, kind, id, design) {
  const c = paintOf(design),
    body = design.body ?? 'tall';
  if (kind === 'body') BODY(k, g, id, c, design.paint);
  if (kind === 'nose') {
    const top = new Group(),
      r = wide(body, 4.6);
    NOSE[id](k, top, c);
    top.scale.setScalar(r * 1.03);
    top.position.y = 4.58;
    if (top.userData.wheels) (g.userData.wheels ??= []).push(...top.userData.wheels);
    g.add(top);
  }
  if (kind === 'wings') WINGS[id](k, g, c, body);
  if (kind === 'engine') ENGINE[id](k, g, c);
  if (kind === 'badge') badge(k, g, id, body);
  return g;
}
// The whole rocket. It stands on three legs with its feet at y = 0 and its nose up, about six high.
export function buildRocket(k, g, design) {
  for (const kind of ['body', 'nose', 'wings', 'engine', 'badge'])
    if (design[kind] && (kind === 'body' || design.body)) buildPart(k, g, kind, design[kind], design);
  return g;
}
export const firstOf = (kind) => PARTS[kind][0].id;
