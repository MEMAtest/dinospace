// Everything that stands on a board: toys, chess pieces, stars and rocks. Each is about one square wide.
import { buildCritter } from '../critters/critters.js';
import { Box3, Group, Mesh, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { chessPiece, goldenCrown, goldenGate } from '../chess/chessPieces.js';

const CHESS = /^([wb][prnbqk]|crown)$/;

// The furry animals bend with bones, and copies cannot share those. A piece on a board stands still, so it does without.
function stiff(group) {
  const soft = [];
  group.traverse((node) => node.isSkinnedMesh && soft.push(node));
  soft.forEach((node) => {
    const still = new Mesh(node.geometry, node.material);
    still.position.copy(node.position);
    still.quaternion.copy(node.quaternion);
    still.scale.copy(node.scale);
    still.castShadow = still.receiveShadow = true;
    still.userData.blink = true; // it keeps its own fur when the rest is joined together
    node.parent.add(still);
    node.removeFromParent();
    node.skeleton.dispose();
  });
  return soft.length > 0;
}
// Makes each thing once and then gives copies. Kinds: toy-duck, dino, rocket, wp … bk, star, rock, gate, crown.
// `buildOne` makes the toys, for a world that has more of them.
// `short`: how many squares high a toy may look. On a board that is full of toys, a tall one would hide the row behind it.
export function createPieces(stage, gold, buildOne = buildAny, short = 0) {
  const { k, solid, glow } = stage,
    made = new Map(),
    box = new Box3(),
    size = new Vector3(),
    mid = new Vector3();
  function build(kind) {
    const g = new Group();
    if (kind === 'gate') {
      goldenGate(k, g);
      return { g, wide: 0.98 };
    }
    if (kind === 'rock') {
      k.rock(g, 0.42, '#8f97a8', 0, 0.24, 0).scale.y = 0.8;
      k.rock(g, 0.26, '#a9b0bf', 0.26, 0.16, 0.2);
      return { g, wide: 0.86 };
    }
    const id = kind.replace('toy-', ''),
      one = kind === 'dino' ? buildCritter(k, 'dino') : buildOne(k, id),
      back = new Group();
    // Everything looks at him, and leans back a little so that he sees all of it.
    one.rotation.y = -Math.PI / 2 + (kind === 'dino' ? 0.4 : 0.2);
    back.rotation.x = kind === 'star' ? -0.5 : -0.85;
    back.add(one);
    g.add(back);
    return { g, wide: kind === 'dino' ? 0.92 : 0.8 };
  }
  // The gold parts are a shape of their own, because gold shines in another way than paint.
  function chess(kind, simple) {
    const g = new Group(),
      rich = new Group();
    if (kind === 'crown') goldenCrown(k, g, rich);
    else chessPiece(k, g, rich, kind[1], kind[0], simple);
    return { g, rich };
  }
  function make(kind, simple = false) {
    if (CHESS.test(kind)) {
      const { g, rich } = chess(kind, simple),
        both = new Group();
      both.add(bake(g, solid, glow), bake(rich, gold));
      return both;
    }
    const { g, wide } = build(kind),
      out = new Group();
    const soft = stiff(g);
    g.updateMatrixWorld(true);
    box.setFromObject(g, true);
    box.getSize(size);
    box.getCenter(mid);
    // From where he looks, height and depth both go up the screen.
    const tall = short && kind !== 'rock' ? (size.y * 0.84 + size.z) / short : 0,
      s = Math.min((soft ? wide * 1.15 : wide) / Math.max(size.x, size.z, size.y * 0.82), tall ? 1 / tall : Infinity);
    g.scale.multiplyScalar(s);
    g.position.set(-mid.x * s, -box.min.y * s, -mid.z * s + (short ? 0.13 : 0));
    out.add(g);
    return bake(out, solid, glow);
  }
  return {
    // `simple` is for a board with very many of them.
    get(kind, simple = false) {
      const id = `${kind}${simple}`;
      if (!made.has(id)) made.set(id, make(kind, simple));
      const one = made.get(id).clone();
      one.userData = { kind };
      return one;
    },
    // For a picture on a button: standing up straight.
    straight(kind) {
      if (CHESS.test(kind)) return make(kind);
      if (kind === 'gate') return build(kind).g;
      const g = new Group(),
        one = kind === 'dino' ? buildCritter(k, 'dino') : buildOne(k, kind.replace('toy-', ''));
      one.rotation.y = -0.7;
      g.add(one);
      return g;
    },
    dispose() {
      made.forEach((one) => one.traverse((node) => node.userData.baked && node.geometry.dispose()));
    },
  };
}
export const chessKind = (piece) => (piece ? `${piece.color}${piece.type}` : null);
