// The pieces of a real game: ivory and dark wood, turned and carved in the classic way (scripts/chess).
import { CircleGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { paper } from '../../shared/fine/stuff.js';
import { SHAPES } from './pieceShapes.data.js';
import { openPiece } from './openPiece.js';

export const HIGH_OF = Object.freeze({ p: 0.78, r: 0.86, n: 1.0, b: 1.06, q: 1.22, k: 1.34 });
// The two sides of every piece use the same shape, each in its own material.
export function finePieces(stage, stuff) {
  const { own } = stage,
    shapes = new Map(),
    made = new Map(),
    dim = own(
      new MeshBasicMaterial({
        map: own(
          paper(128, 128, (g, w) => {
            const soft = g.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w * 0.5);
            soft.addColorStop(0, 'rgba(34,20,10,.72)');
            soft.addColorStop(0.45, 'rgba(34,20,10,.36)');
            soft.addColorStop(1, 'rgba(34,20,10,0)');
            g.fillStyle = soft;
            g.fillRect(0, 0, w, w);
          }),
        ),
        transparent: true,
        depthWrite: false,
      }),
    ),
    round = own(new CircleGeometry(0.5, 32).rotateX(-Math.PI / 2)),
    shapeOf = (type) => {
      if (!shapes.has(type)) shapes.set(type, own(openPiece(SHAPES[type])));
      return shapes.get(type);
    },
    make = (kind, still = false) => {
      const g = new Group(),
        [side, type] = kind,
        one = new Mesh(shapeOf(type), side === 'w' ? stuff.ivory : stuff.wood);
      one.castShadow = one.receiveShadow = true;
      // Knights look to the left, a little towards whoever plays; the cut of the bishop can be seen.
      one.rotation.y = type === 'n' ? 0.42 : type === 'b' ? -0.95 : type === 'k' ? 0.12 : 0;
      g.add(one);
      if (!still) {
        const foggy = new Mesh(round, dim);
        foggy.position.y = 0.006;
        foggy.renderOrder = 2;
        g.add(foggy);
      }
      return g;
    };
  return {
    get(kind) {
      if (!made.has(kind)) made.set(kind, make(kind));
      const one = made.get(kind).clone();
      one.userData = { kind };
      return one;
    },
    straight: (kind) => make(kind, true),
    dispose() {},
  };
}
