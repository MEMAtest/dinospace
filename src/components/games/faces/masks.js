import { Color, Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { sculpt } from '../../shared/sculpt.js';
import { INK } from '../worldquest/questKit.js';
import { COLOURS } from './facesPlan.js';
import { EXTRAS, NOSES, TOPS } from './maskParts.js';

const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v)),
  near = (from, to, dt, fast) => from + (to - from) * (1 - Math.exp(-dt * fast));

// A mask, or with `toy` a whole toy head for tablets that have no camera, for pictures, and to steer with a finger.
export function buildMask(k, mix, { solid, glow, toy = false }) {
  const tones = COLOURS[mix.colour],
    g = new Group(),
    parts = new Group();
  if (toy) toyHead(k, parts, mix, tones);
  TOPS[mix.top](k, parts, tones);
  NOSES[mix.nose](k, parts, tones);
  EXTRAS[mix.extra](k, parts, tones);
  bake(parts, solid, glow);
  g.add(parts);
  const moving = parts.userData.wheels ?? [],
    find = (name) => moving.filter((part) => part.userData[name] !== undefined),
    ears = find('ear'),
    trunk = find('trunk'),
    [tongue] = find('tongue'),
    [mouth] = find('mouth'),
    [grin] = find('grin'),
    lids = find('lid');
  const now = {
    mouth: 0,
    brow: 0,
    smile: 0,
    shut: 0,
    swing: 0,
    speed: 0,
    nod: 0,
    nodSpeed: 0,
    yaw: 0,
    roll: 0,
    pitch: 0,
    t: Math.random() * 9,
  };
  // Ears and trunks are a little late when he moves his head, like real ones.
  function move(mood, dt, still = false) {
    now.t += dt;
    for (const key of ['mouth', 'brow', 'smile', 'shut']) now[key] = near(now[key], mood[key], dt, 16);
    const turn = clamp((mood.yaw - now.yaw + (mood.roll - now.roll) * 1.4) / Math.max(dt, 0.008), -9, 9),
      nod = clamp((mood.pitch - now.pitch) / Math.max(dt, 0.008), -9, 9);
    Object.assign(now, { yaw: mood.yaw, roll: mood.roll, pitch: mood.pitch });
    now.speed += (-now.swing * 130 - now.speed * 9 + turn * 11) * dt;
    now.swing = clamp(now.swing + now.speed * dt, -0.6, 0.6);
    now.nodSpeed += (-now.nod * 130 - now.nodSpeed * 9 + nod * 9) * dt;
    now.nod = clamp(now.nod + now.nodSpeed * dt, -0.5, 0.5);
    const breath = still ? 0 : Math.sin(now.t * 1.7) * 0.02;
    for (const ear of ears) {
      const { s, lean, lift, flop, axis } = ear.userData.ear;
      if (axis === 'y')
        ear.rotation.set(
          now.nod * 0.4,
          s * (0.35 - now.brow * lift - Math.max(0, Math.sin(now.t * 9)) * now.mouth * 0.35) + now.swing * 0.5,
          breath * s,
        );
      else ear.rotation.set(now.nod * flop * 0.8, 0, -s * (lean - now.brow * lift + breath) + now.swing * flop * 0.8);
      ear.scale.y = 1 + now.brow * 0.16;
    }
    for (const ring of trunk) {
      const i = ring.userData.trunk;
      // Hanging down, it swings; when he opens his mouth, up it goes.
      ring.rotation.x = i
        ? -0.08 - now.mouth * (0.27 + (i > 4 ? 0.1 : 0)) + (still ? 0 : Math.sin(now.t * 1.6 - i * 0.5) * 0.025) + now.nod * 0.1
        : -0.35 - now.mouth * 0.75;
      ring.rotation.z = now.swing * 0.16 + (still ? 0 : Math.sin(now.t * 1.1 - i * 0.4) * 0.02);
    }
    if (tongue) {
      const out = clamp((now.mouth - 0.12) * 1.6);
      tongue.visible = out > 0.03;
      tongue.position.y = -0.46 - now.mouth * 0.17;
      tongue.scale.set(0.8 + out * 0.2, Math.max(0.05, out), 1);
      tongue.rotation.x = Math.sin(now.t * 11) * 0.06 * out;
    }
    if (mouth) {
      mouth.visible = now.mouth > 0.1;
      grin.visible = !mouth.visible;
      mouth.scale.set(0.85 + now.smile * 0.3, 0.25 + now.mouth, 1);
      grin.scale.set(0.8 + now.smile * 0.4, 0.4 + now.smile * 1.2, 1);
    }
    for (const lid of lids) lid.scale.y = Math.max(0.06, now.shut > 0.45 ? 0.06 : 1 + now.brow * 0.25);
  }
  move({ mouth: 0, brow: 0, smile: 0, shut: 0, yaw: 0, pitch: 0, roll: 0 }, 0.016, true);
  return { group: g, move, dispose: () => unbake(g) };
}

// ---- a toy head the size of a real one ---------------------------------------------------------------------------
const coat = (colour, at, r, soft = 0.07, turn = 0) => ({ colour, at, r, soft, turn });
const line = (colour, from, to, thick) => ({ colour, from, to, thick, soft: 0.03 });
const both = (make) => [-1, 1].map(make).flat();
const lids = (colour) => both((s) => coat(colour, [s * 0.36, 0.32, 0.62], [0.33, 0.36, 0.34]));
const chops = (colour) => [coat(colour, [0, -0.36, 0.62], [0.5, 0.34, 0.5], 0.09)];
const spots = (colour, list) => both((s) => list.map(([x, y, z, r]) => coat(colour, [s * x, y, z], [r, r, r * 1.6], 0.03)));
const SKIN = Object.freeze({
  lion: (t) => [...lids(t[1]), ...chops(t[1])],
  tiger: (t) => [
    ...lids(t[1]),
    ...chops(t[1]),
    ...both((s) =>
      [
        [0.42, 0.62],
        [0.14, 0.7],
        [-0.14, 0.7],
        [-0.4, 0.62],
      ].map(([y, x]) => line(t[2], [s * 0.95, y + 0.06, 0.2], [s * (x - 0.12), y - 0.05, 0.62], [0.075, 0.02])),
    ),
    line(t[2], [0, 1.1, 0.4], [0, 0.66, 0.82], [0.07, 0.03]),
    ...both((s) => line(t[2], [s * 0.3, 1.04, 0.45], [s * 0.14, 0.74, 0.8], [0.06, 0.02])),
  ],
  bunny: (t) => [...chops('#ffffff'), ...both((s) => coat(t[1], [s * 0.56, -0.16, 0.5], [0.17, 0.14, 0.24], 0.12))],
  panda: (t) => both((s) => coat(t[2], [s * 0.38, 0.22, 0.62], [0.33, 0.41, 0.4], 0.05, s * 0.45)),
  fox: (t) => both((s) => coat(t[1], [s * 0.44, -0.36, 0.48], [0.4, 0.42, 0.5], 0.08)),
  dog: (t) => [coat(t[1], [0, -0.2, 0.62], [0.5, 0.56, 0.5], 0.08), coat(t[1], [0, 0.55, 0.7], [0.12, 0.5, 0.4], 0.08)],
  elephant: (t) => both((s) => coat(t[1], [s * 0.56, -0.16, 0.5], [0.17, 0.14, 0.24], 0.12)),
  owl: (t) => [
    ...both((s) => coat(t[1], [s * 0.38, 0.26, 0.6], [0.42, 0.46, 0.48], 0.05)),
    coat(t[1], [0, -0.6, 0.5], [0.42, 0.26, 0.4], 0.08),
  ],
  frog: (t) => [
    coat(t[1], [0, -0.52, 0.5], [0.62, 0.36, 0.5], 0.09),
    ...spots(t[2], [
      [0.4, 0.76, 0.42, 0.08],
      [0.7, 0.5, 0.24, 0.06],
    ]),
  ],
  dino: (t) => [
    coat(t[1], [0, -0.56, 0.5], [0.56, 0.34, 0.5], 0.09),
    ...lids(t[1]),
    ...spots(t[2], [
      [0.72, 0.16, 0.36, 0.08],
      [0.68, -0.12, 0.4, 0.06],
      [0.74, 0.42, 0.24, 0.05],
    ]),
  ],
  unicorn: (t) => [...lids(t[0]), ...both((s) => coat(t[0], [s * 0.56, -0.16, 0.5], [0.17, 0.14, 0.24], 0.12))],
  shark: (t) => [
    coat(t[1], [0, -0.5, 0.45], [0.74, 0.46, 0.6], 0.06),
    ...both((s) =>
      [0.02, -0.12, -0.26].map((y) => line(t[2], [s * 0.86, y + 0.08, 0.02], [s * 0.82, y - 0.06, 0.2], [0.03, 0.02])),
    ),
  ],
});
// These animals are pale, whatever their second colour is.
const PALE = new Set(['unicorn']);
function toyHead(k, g, { paint, colour }, tones) {
  const skin = PALE.has(paint) ? tones[1] : tones[0];
  sculpt(
    k,
    g,
    `f-toy-${paint}-${colour}`,
    [
      { colour: skin, at: [0, 0.3, -0.2], r: [0.92, 0.86, 0.86] },
      { colour: skin, at: [0, -0.24, 0.0], r: [0.88, 0.62, 0.7], melt: 0.2 },
    ],
    SKIN[paint](tones),
    0.05,
  );
  const mouth = k.part(g, [0, -0.47, 0.685], ['x', 0, 0, 0]);
  mouth.userData.mouth = true;
  k.egg(mouth, '#7c2338', [0, 0, 0], [0.44, 0.34, 0.1]);
  k.egg(mouth, '#ff7d93', [0, -0.08, 0.03], [0.28, 0.14, 0.075]);
  const grin = k.part(g, [0, -0.36, 0.735], ['x', 0, 0, 0]);
  grin.userData.grin = true;
  k.hose(
    grin,
    '#5b2536',
    [
      [-0.25, 0.06, -0.08],
      [-0.13, -0.045, 0],
      [0, -0.08, 0.02],
      [0.13, -0.045, 0],
      [0.25, 0.06, -0.08],
    ],
    [0.012, 0.022, 0.024, 0.022, 0.012],
    8,
    22,
  );
  for (const s of [-1, 1]) {
    const eye = k.part(g, [s * 0.35, 0.27, 0.6], ['x', 0, 0, 0]);
    eye.userData.lid = s;
    k.egg(eye, '#ffffff', [0, 0, 0], [0.44, 0.52, 0.22]);
    k.egg(eye, INK, [-s * 0.025, -0.015, 0.06], [0.32, 0.4, 0.145]);
    k.egg(eye, '#5a6fb8', [-s * 0.025, -0.1, 0.092], [0.21, 0.17, 0.1]);
    k.ball(eye, 0.062, '#ffffff', 0.035, 0.085, 0.13, true);
    k.ball(eye, 0.03, '#ffffff', -0.06, -0.09, 0.14, true);
  }
}

// ---- what falls down at snack time ----------------------------------------------------------------------------------
const egg = (colour, at, r, melt = 0.05, turn = 0) => ({ colour, at, r, melt, turn }),
  rod = (colour, from, to, thick, melt = 0.05) => ({ colour, from, to, thick, melt });
const FOOD = {
  meat: (k, g) =>
    sculpt(
      k,
      g,
      'fd-meat',
      [
        rod('#fff4e0', [0.2, -0.3, 0], [0.42, -0.6, 0], [0.08, 0.075]),
        egg('#fff4e0', [0.38, -0.68, 0], [0.1, 0.09, 0.09], 0.03),
        egg('#fff4e0', [0.51, -0.58, 0], [0.1, 0.09, 0.09], 0.03),
        egg('#b9542c', [-0.1, 0.14, 0], [0.42, 0.5, 0.36], 0.03, 0.55),
      ],
      [coat('#e08a4e', [-0.2, 0.3, 0.3], [0.2, 0.24, 0.16], 0.12)],
      0.045,
    ),
  carrot: (k, g) =>
    sculpt(
      k,
      g,
      'fd-carrot',
      [
        rod('#ff8a24', [0, 0.26, 0], [0, -0.68, 0], [0.24, 0.045]),
        ...[-1, 0, 1].map((i) => rod('#4cb84f', [i * 0.05, 0.4, 0], [i * 0.24, 0.78 - Math.abs(i) * 0.1, 0], [0.06, 0.09], 0.03)),
      ],
      [0.1, -0.12, -0.32].map((y, i) => coat('#e06f10', [(i % 2 ? 1 : -1) * 0.1, y, 0.2], [0.12, 0.022, 0.12], 0.02)),
      0.045,
    ),
  fish: (k, g) => {
    sculpt(
      k,
      g,
      'fd-fish',
      [
        egg('#4fb4ef', [-0.08, 0, 0], [0.5, 0.3, 0.2]),
        rod('#ffb33a', [0.36, 0, 0], [0.62, 0.24, 0], [0.09, 0.08]),
        rod('#ffb33a', [0.36, 0, 0], [0.62, -0.24, 0], [0.09, 0.08]),
        rod('#ffb33a', [-0.1, 0.24, 0], [0.12, 0.4, 0], [0.07, 0.04]),
      ],
      [coat('#e8f8ff', [-0.12, -0.2, 0], [0.44, 0.16, 0.3], 0.08)],
      0.045,
    );
    for (const s of [-1, 1]) {
      k.egg(g, '#ffffff', [-0.34, 0.07, s * 0.14], [0.15, 0.17, 0.1]);
      k.egg(g, INK, [-0.36, 0.07, s * 0.19], [0.08, 0.1, 0.05]);
    }
  },
  leaf: (k, g) =>
    sculpt(
      k,
      g,
      'fd-leaf',
      [
        egg('#57c04f', [0, 0.08, 0], [0.34, 0.56, 0.08]),
        rod('#3a8f3c', [0, 0.5, 0.06], [0, -0.7, 0.04], [0.02, 0.045], 0.02),
        ...both((s) =>
          [0.24, 0.02, -0.2].map((y) => rod('#3a8f3c', [0, y - 0.1, 0.07], [s * 0.2, y + 0.06, 0.05], [0.022, 0.012], 0.02)),
        ),
      ],
      [],
      0.045,
    ),
  banana: (k, g) =>
    sculpt(
      k,
      g,
      'fd-banana',
      [
        rod('#ffd83a', [-0.46, 0.3, 0], [-0.3, -0.12, 0], [0.09, 0.17], 0.1),
        rod('#ffd83a', [-0.3, -0.12, 0], [0.08, -0.32, 0], [0.17, 0.18], 0.12),
        rod('#ffd83a', [0.08, -0.32, 0], [0.5, -0.2, 0], [0.18, 0.08], 0.1),
        rod('#8a5a2a', [-0.47, 0.32, 0], [-0.5, 0.46, 0], [0.05, 0.045], 0.03),
      ],
      [coat('#8a5a2a', [0.58, -0.17, 0], [0.09, 0.09, 0.1], 0.03)],
      0.045,
    ),
  bamboo: (k, g) =>
    sculpt(
      k,
      g,
      'fd-bamboo',
      [
        rod('#8ccf4d', [-0.05, -0.66, 0], [-0.05, 0.62, 0], [0.125, 0.115], 0.02),
        ...[-0.3, 0.06, 0.42].map((y) => egg('#6fb23a', [-0.05, y, 0], [0.155, 0.04, 0.155], 0.03)),
        egg('#45a648', [0.24, 0.3, 0.02], [0.3, 0.09, 0.05], 0.03, 0.5),
        egg('#45a648', [0.22, -0.06, 0.02], [0.28, 0.085, 0.05], 0.03, -0.35),
      ],
      [],
      0.042,
    ),
  bone: (k, g) =>
    sculpt(
      k,
      g,
      'fd-bone',
      [
        rod('#fff6e4', [-0.36, -0.2, 0], [0.36, 0.2, 0], [0.12, 0.12]),
        ...both((s) => [
          egg('#fff6e4', [s * 0.42, s * 0.36, 0], [0.16, 0.16, 0.14], 0.04),
          egg('#fff6e4', [s * 0.54, s * 0.17, 0], [0.16, 0.16, 0.14], 0.04),
        ]),
      ],
      [],
      0.045,
    ),
  berries: (k, g) => {
    for (const [x, y, c] of [
      [-0.24, -0.14, '#e8365b'],
      [0.22, -0.2, '#e8365b'],
      [0, 0.16, '#ff5476'],
    ]) {
      k.egg(g, c, [x, y, 0], [0.48, 0.48, 0.46]);
      k.egg(g, '#ffd0da', [x - 0.09, y + 0.11, 0.19], [0.1, 0.08, 0.05]);
    }
    sculpt(
      k,
      g,
      'fd-stalk',
      [
        egg('#4cb84f', [-0.16, 0.44, 0], [0.22, 0.09, 0.06], 0.03, -0.5),
        egg('#4cb84f', [0.17, 0.46, 0], [0.22, 0.09, 0.06], 0.03, 0.5),
      ],
      [],
      0.045,
    );
  },
  worm: (k, g) => {
    sculpt(
      k,
      g,
      'fd-worm',
      [
        [-0.5, -0.2],
        [-0.26, 0.06],
        [0, -0.16],
        [0.24, 0.08],
        [0.46, 0.2],
      ].flatMap(([x, y], i, all) =>
        i ? [rod(i % 2 ? '#ff8fa8' : '#f9748f', [all[i - 1][0], all[i - 1][1], 0], [x, y, 0], [0.14, 0.14], 0.06)] : [],
      ),
      [],
      0.045,
    );
    for (const s of [-1, 1]) {
      k.egg(g, '#ffffff', [0.47 + s * 0.07, 0.29, 0.1], [0.12, 0.14, 0.1]);
      k.egg(g, INK, [0.47 + s * 0.07, 0.29, 0.15], [0.06, 0.08, 0.04]);
    }
  },
  fly: (k, g) => {
    sculpt(
      k,
      g,
      'fd-fly',
      [
        egg('#4a5170', [0, -0.12, 0], [0.24, 0.32, 0.22]),
        egg('#5b6488', [0, 0.24, 0], [0.19, 0.16, 0.17], 0.03),
        ...both((s) => egg('#cdeeff', [s * 0.38, 0.12, -0.02], [0.34, 0.16, 0.04], 0.02, s * 0.45)),
      ],
      [],
      0.042,
    );
    for (const s of [-1, 1]) k.egg(g, '#ff5a5a', [s * 0.12, 0.3, 0.1], [0.18, 0.2, 0.16]);
  },
  apple: (k, g) =>
    sculpt(
      k,
      g,
      'fd-apple',
      [
        ...both((s) => egg('#ec3b48', [s * 0.14, -0.04, 0], [0.34, 0.42, 0.38], 0.08)),
        rod('#7a4a24', [0, 0.32, 0], [0.05, 0.56, 0], [0.035, 0.04], 0.02),
        egg('#56b949', [0.22, 0.5, 0], [0.18, 0.08, 0.05], 0.02, 0.4),
      ],
      [coat('#ff8f8f', [-0.2, 0.14, 0.32], [0.11, 0.15, 0.1], 0.06)],
      0.045,
    ),
  boot: (k, g) =>
    sculpt(
      k,
      g,
      'fd-boot',
      [
        rod('#ff5f4e', [-0.14, 0.46, 0], [-0.14, -0.2, 0], [0.24, 0.23]),
        rod('#ff5f4e', [-0.14, -0.26, 0], [0.32, -0.32, 0], [0.24, 0.2], 0.1),
        egg('#4a3a55', [0.08, -0.53, 0], [0.56, 0.09, 0.24], 0.03),
        egg('#ffe063', [-0.14, 0.6, 0], [0.28, 0.1, 0.27], 0.03),
      ],
      [],
      0.045,
    ),
  sock: (k, g) =>
    sculpt(
      k,
      g,
      'fd-sock',
      [
        rod('#6fc6f5', [-0.12, 0.5, 0], [-0.1, -0.14, 0], [0.2, 0.2]),
        rod('#6fc6f5', [-0.1, -0.2, 0], [0.34, -0.4, 0], [0.21, 0.18], 0.1),
        egg('#ffffff', [-0.12, 0.62, 0], [0.24, 0.1, 0.22], 0.03),
      ],
      [
        coat('#ff7fb5', [0.44, -0.44, 0], [0.18, 0.2, 0.3], 0.02),
        ...[0.34, 0.08, -0.16].map((y) => coat('#ffe063', [-0.12, y, 0], [0.4, 0.05, 0.4], 0.02)),
      ],
      0.045,
    ),
};
export function buildFood(k, id, solid, glow) {
  const g = new Group();
  if (FOOD[id]) FOOD[id](k, g);
  else {
    // A round biscuit; its number is put on it by who asks.
    k.egg(g, '#c98a45', [0, 0, 0], [1.24, 1.24, 0.3]);
    k.egg(g, '#ffe9bd', [0, 0, 0.07], [1.04, 1.04, 0.26]);
  }
  return bake(g, solid, glow);
}
// Hides what is behind his head: the back of a mane, or the far arm of the glasses.
export function headShade() {
  const shade = new Mesh(new SphereGeometry(1, 24, 18), new MeshBasicMaterial({ color: new Color(0), colorWrite: false }));
  shade.position.set(0, 0.24, -0.36);
  shade.scale.set(0.76, 0.92, 0.74);
  return shade;
}
