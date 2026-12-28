// Everything that stands on a board: toys, chess pieces, stars and rocks. Each is about one square wide.
import { Box3, Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { TOYS } from './toyGrid.js';

export const PAINTS = Object.freeze({ w: ['#ffffff', '#e3a93c', '#7a4a1c'], b: ['#4f86e8', '#2f5fc0', '#17346f'] });
const LETTERS = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };

function chess(k, g, type, side) {
  const [light, mid, dark] = PAINTS[side],
    turn = (id, points, colour = light) => k.turned(g, `chess-${id}`, colour, points, 28);
  // The same foot for everybody.
  turn(
    'foot',
    [
      [0, 0],
      [0.36, 0],
      [0.38, 0.06],
      [0.33, 0.13],
      [0.22, 0.17],
      [0, 0.17],
    ],
    mid,
  );
  const body = (id, high, wide = 0.21, neck = 0.13) =>
    turn(`${id}-body`, [
      [wide, 0.15],
      [neck + 0.03, 0.15 + high * 0.4],
      [neck, 0.15 + high * 0.8],
      [neck + 0.02, 0.15 + high],
      [0, 0.15 + high],
    ]);
  const ring = (y, r) => {
    const hoop = k.hoop(g, r, 0.035, mid, 0, y, 0);
    hoop.rotation.x = Math.PI / 2;
  };
  if (type === 'p') {
    body('p', 0.3);
    ring(0.44, 0.14);
    k.ball(g, 0.19, light, 0, 0.62, 0);
  }
  if (type === 'r') {
    body('r', 0.4, 0.26, 0.2);
    k.drum(g, 0.3, 0.24, 0.16, light, 0, 0.62, 0);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const block = k.box(g, 0.13, 0.15, 0.13, light, Math.cos(a) * 0.22, 0.75, Math.sin(a) * 0.22, 0.025);
      block.rotation.y = -a;
    }
    k.drum(g, 0.17, 0.17, 0.03, dark, 0, 0.705, 0);
  }
  if (type === 'b') {
    body('b', 0.42);
    ring(0.57, 0.15);
    k.egg(g, light, [0, 0.76, 0], [0.36, 0.46, 0.36]);
    const cut = k.box(g, 0.05, 0.26, 0.4, dark, 0.09, 0.86, 0, 0.01);
    cut.rotation.z = -0.6;
    k.ball(g, 0.06, mid, 0, 1.02, 0);
  }
  if (type === 'n') {
    // A horse that looks to the side, so that he can see what it is.
    body('n', 0.2, 0.24, 0.2);
    k.hose(
      g,
      light,
      [
        [-0.1, 0.24, 0],
        [-0.12, 0.5, 0],
        [-0.02, 0.76, 0],
        [0.08, 0.84, 0],
      ],
      [0.21, 0.18, 0.16, 0.14],
    );
    const nose = k.egg(g, light, [0.2, 0.75, 0], [0.46, 0.25, 0.25], -0.5);
    nose.castShadow = true;
    k.egg(g, mid, [0.36, 0.66, 0], [0.16, 0.18, 0.22]);
    for (const s of [-1, 1]) {
      k.cone(g, 0.05, 0.17, light, 0.02, 1, s * 0.07, 8);
      k.ball(g, 0.032, dark, 0.19, 0.84, s * 0.11);
      k.ball(g, 0.02, dark, 0.42, 0.67, s * 0.07);
    }
    for (let i = 0; i < 5; i += 1) k.ball(g, 0.075, dark, [0, -0.1, -0.2, -0.27, -0.3][i], 0.98 - i * 0.12, 0);
  }
  if (type === 'q' || type === 'k') {
    const tall = type === 'k' ? 0.58 : 0.52;
    body(type, tall, 0.25, 0.15);
    ring(0.15 + tall, 0.18);
    turn(`${type}-cup`, [
      [0.13, 0.15 + tall],
      [0.25, 0.42 + tall],
      [0.2, 0.42 + tall],
      [0, 0.36 + tall],
    ]);
    if (type === 'q') {
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        k.ball(g, 0.055, '#ffc52e', Math.cos(a) * 0.23, 0.96, Math.sin(a) * 0.23);
      }
      k.ball(g, 0.1, '#ffc52e', 0, 1, 0);
    } else {
      k.egg(g, light, [0, 1.12, 0], [0.34, 0.2, 0.34]);
      k.box(g, 0.08, 0.3, 0.08, '#ffc52e', 0, 1.32, 0, 0.02);
      k.box(g, 0.24, 0.08, 0.08, '#ffc52e', 0, 1.35, 0, 0.02);
    }
  }
}
// Makes each thing once and then gives copies. Kinds: toy-duck, dino, rocket, wp … bk, star, rock.
export function createPieces(stage) {
  const { k, solid, glow } = stage,
    made = new Map(),
    box = new Box3(),
    size = new Vector3(),
    mid = new Vector3();
  function build(kind) {
    const g = new Group();
    if (/^[wb][prnbqk]$/.test(kind)) {
      chess(k, g, kind[1], kind[0]);
      if (kind[0] === 'b' && kind[1] === 'n') g.scale.x = -1;
      return { g, wide: 0.8 };
    }
    if (kind === 'rock') {
      k.rock(g, 0.42, '#8f97a8', 0, 0.24, 0).scale.y = 0.8;
      k.rock(g, 0.26, '#a9b0bf', 0.26, 0.16, 0.2);
      return { g, wide: 0.86 };
    }
    const id = kind.replace('toy-', ''),
      one = buildAny(k, kind === 'dino' ? 'dinosaur' : id),
      back = new Group();
    // Everything looks at him, and leans back a little so that he sees all of it.
    one.rotation.y = -Math.PI / 2 + (kind === 'dino' ? 0.75 : 0.2);
    back.rotation.x = kind === 'star' ? -0.5 : -0.85;
    back.add(one);
    g.add(back);
    return { g, wide: kind === 'dino' ? 0.92 : 0.8 };
  }
  function make(kind) {
    const { g, wide } = build(kind),
      out = new Group();
    if (!/^[wb].$/.test(kind)) {
      g.updateMatrixWorld(true);
      box.setFromObject(g, true);
      box.getSize(size);
      box.getCenter(mid);
      const s = wide / Math.max(size.x, size.z, size.y * 0.82);
      g.scale.multiplyScalar(s);
      g.position.set(-mid.x * s, -box.min.y * s, -mid.z * s);
    }
    out.add(g);
    return bake(out, solid, glow);
  }
  return {
    get(kind) {
      if (!made.has(kind)) made.set(kind, make(kind));
      const one = made.get(kind).clone();
      one.userData = { kind };
      return one;
    },
    // For a picture on a button: standing up straight.
    straight(kind) {
      if (/^[wb].$/.test(kind)) return build(kind).g;
      const g = new Group(),
        one = buildAny(k, kind.replace('toy-', ''));
      one.rotation.y = -0.7;
      g.add(one);
      return g;
    },
    dispose() {
      made.forEach((one) => one.traverse((node) => node.userData.baked && node.geometry.dispose()));
    },
  };
}
export const toyKind = (n) => (n ? `toy-${TOYS[n - 1]}` : null);
export const chessKind = (piece) => (piece ? `${piece.color}${piece.type}` : null);
export const starKind = (piece) => `w${Object.keys(LETTERS).find((one) => LETTERS[one] === piece)}`;
