import {
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Plane,
  ShaderMaterial,
  SphereGeometry,
  SplineCurve,
  Vector2,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';

// What stands in the paint shop. Everybody looks towards +z here.
const round = (points, sides = 48) =>
  new LatheGeometry(
    new SplineCurve(points.map(([x, y]) => new Vector2(x, y))).getPoints(40).map((p) => p.setX(Math.max(0, p.x))),
    sides,
  );

// The room: a wooden floor, a warm wall with two shelves, a round window and little flags.
export const SHELVES = [2.75, 4.75],
  WALL = -4.6;
export function buildRoom(k) {
  const g = new Group();
  for (let i = 0; i < 26; i += 1)
    k.pane(g, 1.58, 0.1, 30, ['#d9a86c', '#cf9c5f', '#e0b27a'][(i * 7) % 3], (i - 12.5) * 1.6, -0.06, 8);
  k.pane(g, 60, 16, 0.2, '#fff0cf', 0, 8, WALL - 0.3);
  k.pane(g, 60, 1.7, 0.16, '#7cc7c0', 0, 0.85, WALL - 0.14);
  for (let i = 0; i < 44; i += 1) k.box(g, 0.9, 1.5, 0.1, '#8fd5cd', (i - 21.5) * 1.02, 0.85, WALL - 0.04, 0.05);
  k.box(g, 60, 0.2, 0.34, '#ffffff', 0, 1.78, WALL, 0.07);
  for (const y of SHELVES) {
    k.box(g, 11.4, 0.18, 1.5, '#b97a45', 0, y - 0.1, WALL + 0.65, 0.07);
    for (const x of [-5, 0, 5]) k.limb(g, '#9a6236', [x, y - 0.95, WALL], [x, y - 0.2, WALL + 1], 0.07);
  }
  // Windows with a morning outside
  for (const s of [-1, 1]) {
    const x = s * 8.1,
      pane = k.drum(g, 1.45, 1.45, 0.1, k.paint('#a9e2ff', true), x, 4.3, WALL - 0.1, 48);
    pane.rotation.x = Math.PI / 2;
    k.hoop(g, 1.45, 0.16, '#ffffff', x, 4.3, WALL);
    k.egg(g, k.paint('#8fd88a', true), [x - 0.4, 3.35, WALL - 0.02], [1.7, 0.9, 0.06]);
    k.egg(g, k.paint('#ffffff', true), [x + 0.4, 4.9, WALL - 0.02], [0.9, 0.34, 0.05]);
    k.egg(g, k.paint('#ffffff', true), [x + 0.15, 5.05, WALL - 0.02], [0.5, 0.36, 0.05]);
    k.pane(g, 0.1, 2.8, 0.1, '#ffffff', x, 4.3, WALL + 0.03);
    k.pane(g, 2.8, 0.1, 0.1, '#ffffff', x, 4.3, WALL + 0.03);
  }
  for (let i = 0; i < 24; i += 1) {
    const x = (i - 11.5) * 0.98,
      flag = k.cone(
        g,
        0.36,
        0.7,
        ['#ef5b5b', '#ffb02e', '#ffd94a', '#4fbf78', '#4a9be8', '#9a6bd6'][i % 6],
        x,
        7.5 + Math.cos(i * 0.8) * 0.12,
        WALL + 0.1,
        3,
      );
    flag.rotation.x = Math.PI;
    flag.scale.z = 0.14;
  }
  // Tins and brushes at the ends of the shelves
  ['#ef5b5b', '#ffc93c', '#4fbf78', '#4a9be8'].forEach((colour, i) => {
    const x = (i % 2 ? 1 : -1) * 5.1,
      y = SHELVES[i > 1 ? 1 : 0],
      z = WALL + 0.7;
    k.drum(g, 0.36, 0.34, 0.66, '#f3f5fa', x, y + 0.34, z, 28);
    k.drum(g, 0.37, 0.36, 0.34, colour, x, y + 0.34, z, 28);
    for (const s of [-1, 0, 1]) {
      k.limb(g, ['#d9a062', '#b97a45', '#e3ad74'][s + 1], [x + s * 0.1, y + 0.4, z], [x + s * 0.24, y + 1.15, z], 0.045);
      k.egg(g, ['#9a6bd6', colour, '#ff8a2a'][s + 1], [x + s * 0.27, y + 1.28, z], [0.15, 0.3, 0.15]);
    }
  });
  // A soft rug with rings of colour
  ['#ffffff', '#ff8f8f', '#ffc46b', '#ffe98a', '#a5dfae', '#9fd0f5'].forEach((colour, i) =>
    k.drum(g, 5.6 - i * 0.62, 5.6 - i * 0.62, 0.04, colour, 0, 0.0 + i * 0.012, 0.3, 64),
  );
  return g;
}

// The stand on which the toy turns.
export const STAND = 0.72;
export function buildStand(k) {
  const g = new Group();
  k.drum(g, 2.25, 2.45, 0.34, '#f4f6fb', 0, 0.2, 0, 64);
  k.drum(g, 2.05, 2.05, 0.2, '#ffcf3d', 0, 0.46, 0, 64);
  k.drum(g, 1.95, 2, 0.16, '#ffffff', 0, 0.62, 0, 64);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * TAU;
    k.ball(
      g,
      0.1,
      k.paint(['#ff6f6f', '#ffd23c', '#6fd08c', '#64b5f6'][i % 4], true),
      Math.cos(a) * 2.34,
      0.28,
      Math.sin(a) * 2.34,
    );
  }
  return g;
}
export function buildTable(k) {
  const g = new Group();
  k.drum(g, 1.95, 1.95, 0.2, '#c98a52', 0, 0.72, 0, 56);
  k.drum(g, 1.84, 1.84, 0.06, '#e3ad74', 0, 0.83, 0, 56);
  k.drum(g, 0.34, 0.6, 0.64, '#a8703f', 0, 0.32, 0, 28);
  return g;
}
export const TABLE = 0.86;

// ---- the glass bowl and the paint in it ------------------------------------------------------------------
const INNER = [
  [0.02, 0.1],
  [0.55, 0.14],
  [0.98, 0.36],
  [1.24, 0.72],
  [1.36, 1.12],
];
const wideAt = (y) => {
  for (let i = 1; i < INNER.length; i += 1) {
    const [r0, y0] = INNER[i - 1],
      [r1, y1] = INNER[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return INNER.at(-1)[0];
};
const SWIRL = /* glsl */ `
uniform vec3 a; uniform vec3 b; uniform vec3 c; uniform float two; uniform float blend; uniform float turn; uniform float clock; uniform float glow;
varying vec2 at;
void main() {
  float r = length(at), w = atan(at.y, at.x);
  float ripple = sin(r * 9.0 - clock * 2.0) * 0.1;
  float arms = sin(w * 2.0 + turn * (1.25 - r) * 1.4 + ripple) + 0.35 * sin(w * 5.0 - turn * (1.1 - r) * 2.1 + r * 6.0);
  float side = smoothstep(-0.16, 0.16, arms) * two;
  vec3 paint = mix(mix(a, b, side), c, smoothstep(0.0, 1.0, blend));
  float crest = smoothstep(0.2, 0.0, abs(arms)) * two * (1.0 - blend) * 0.22;
  float shine = smoothstep(0.34, 0.0, length((at - vec2(-0.4, 0.46)) * vec2(0.8, 1.9)));
  paint = paint * (0.86 + 0.2 * smoothstep(1.0, 0.2, r)) + crest + shine * 0.42;
  gl_FragColor = vec4(paint * glow, 1.0);
  #include <colorspace_fragment>
}`;
export function createBowl(stage) {
  const { own, renderer, reduced } = stage,
    g = new Group(),
    edge = new Plane(new Vector3(0, -1, 0), 0),
    u = {
      a: { value: new Color('#ffffff') },
      b: { value: new Color('#ffffff') },
      c: { value: new Color('#ffffff') },
      two: { value: 0 },
      blend: { value: 0 },
      turn: { value: 0 },
      clock: { value: 0 },
      glow: { value: 1.04 },
    };
  renderer.localClippingEnabled = true;
  const body = new Mesh(
      own(round(INNER.map(([x, y]) => [x * 0.985, y + 0.01]))),
      own(new MeshStandardMaterial({ roughness: 0.35, side: DoubleSide, clippingPlanes: [edge] })),
    ),
    top = new Mesh(
      own(new CircleGeometry(1, 64)),
      own(
        new ShaderMaterial({
          uniforms: u,
          vertexShader:
            'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: SWIRL,
        }),
      ),
    ),
    glass = new Mesh(
      own(
        round([
          [0.5, 0],
          [0.62, 0.05],
          [1.05, 0.32],
          [1.32, 0.72],
          [1.44, 1.16],
          [1.5, 1.26],
          [1.42, 1.24],
          [1.37, 1.14],
        ]),
      ),
      own(
        new MeshPhysicalMaterial({
          color: '#dff3ff',
          transparent: true,
          opacity: 0.3,
          roughness: 0.05,
          clearcoat: 1,
          envMapIntensity: 2.2,
          side: DoubleSide,
          depthWrite: false,
        }),
      ),
    );
  top.rotation.x = -Math.PI / 2;
  glass.renderOrder = 3;
  g.add(body, top, glass);
  const average = new Color();
  let level = 0,
    goal = 0,
    blend = 0;
  const one = {
    g,
    get level() {
      return level;
    },
    rim: 1.3,
    empty() {
      goal = 0;
    },
    clear() {
      level = goal = blend = 0;
      u.two.value = u.blend.value = u.turn.value = 0;
    },
    // The first paint, and then the second one.
    add(hex, second) {
      u[second ? 'b' : 'a'].value.set(hex);
      if (!second) {
        u.b.value.set(hex);
        u.two.value = u.turn.value = blend = u.blend.value = 0;
      } else u.two.value = 1;
      goal = second ? 0.86 : 0.52;
    },
    will: (hex) => u.c.value.set(hex),
    stir(much, share) {
      u.turn.value += much;
      blend = share;
    },
    tick(dt, clock) {
      level += (goal - level) * Math.min(1, dt * (goal ? 5 : 3.4));
      u.blend.value += (blend - u.blend.value) * Math.min(1, dt * 6);
      u.clock.value = reduced ? 0 : clock;
      const y = Math.max(0.12, level),
        full = level > 0.14;
      body.visible = top.visible = full;
      top.position.y = y;
      top.scale.setScalar(wideAt(y) * 0.985);
      g.updateWorldMatrix(true, false);
      edge.constant = g.matrixWorld.elements[13] + y;
      average
        .copy(u.a.value)
        .lerp(u.b.value, u.two.value * 0.5)
        .lerp(u.c.value, u.blend.value);
      body.material.color.copy(average);
    },
  };
  return one;
}

// ---- pots, spoon, brush and a drop -----------------------------------------------------------------------
export function buildPot(k, hex) {
  const g = new Group(),
    pot = [
      [0.36, 0],
      [0.5, 0.08],
      [0.56, 0.5],
      [0.5, 0.86],
      [0.55, 0.98],
      [0.48, 0.98],
    ];
  k.turned(g, 'pot', '#fdfefe', pot, 32);
  k.drum(g, 0.57, 0.56, 0.34, hex, 0, 0.47, 0, 36);
  k.drum(g, 0.49, 0.49, 0.06, hex, 0, 0.93, 0, 36);
  k.egg(g, hex, [0, 0.95, 0], [0.94, 0.3, 0.94]);
  k.egg(g, hex, [0.1, 1.06, 0.06], [0.4, 0.2, 0.4]);
  // A little paint ran down the side.
  k.pill(g, 0.075, 0.34, hex, 0.24, 0.8, 0.46);
  k.pill(g, 0.06, 0.2, hex, -0.1, 0.84, 0.53);
  return g;
}
export function buildSpoon(k) {
  const g = new Group();
  k.egg(g, '#c98a4b', [0, 0.16, 0], [0.4, 0.46, 0.18]);
  k.limb(g, '#d9a062', [0, 0.3, 0], [0, 2.5, 0], 0.075);
  k.ball(g, 0.12, '#ef5b5b', 0, 2.56, 0);
  return g;
}
export function createBrush(stage) {
  const { k, own, solid, glow } = stage,
    g = new Group(),
    handle = new Group(),
    paint = own(new MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1 }));
  k.pill(handle, 0.16, 1.5, '#3f8fe0', 0, 1.65, 0);
  k.ball(handle, 0.2, '#ffcf3d', 0, 2.6, 0);
  k.drum(handle, 0.24, 0.27, 0.42, '#dfe6f2', 0, 0.78, 0, 28);
  k.drum(handle, 0.275, 0.275, 0.07, '#aeb9cf', 0, 0.7, 0, 28);
  const tip = new Mesh(
    own(
      round(
        [
          [0, 0],
          [0.16, 0.1],
          [0.3, 0.36],
          [0.25, 0.68],
        ],
        28,
      ),
    ),
    paint,
  );
  tip.castShadow = true;
  g.add(bake(handle, solid, glow), tip);
  g.rotation.set(0.5, 0, -0.55);
  return { g, dip: (hex) => paint.color.set(hex) };
}
export function createDrop(stage) {
  const paint = stage.own(new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 })),
    shape = stage.own(new SphereGeometry(1, 28, 20)),
    g = new Group(),
    parts = [0.34, 0.2, 0.13].map((r) => {
      const m = new Mesh(shape, paint);
      m.scale.setScalar(r);
      m.castShadow = true;
      g.add(m);
      return m;
    });
  g.visible = false;
  return { g, parts, dip: (hex) => paint.color.set(hex) };
}
