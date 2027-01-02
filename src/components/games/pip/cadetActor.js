// Who is being programmed: Pip, or a build from the Block Builder. It looks towards +x.
import { Box3, Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { createCrowd } from '../../little/games/blocks/blockCrowd.js';
import { PIECE } from '../../little/games/blocks/blockCatalog.js';
import { axleOf, noseOf } from '../../little/games/blocks/blockLife.js';
import { drawnOf } from '../../little/games/blocks/blockLook.js';
import { standOf } from './cadetBuilds.js';
import { HAT_BUILD, HATS, buildBot } from './pipModels.js';

// Pip with what he has on his head. It is melted together later, in one go: melting twice loses the colours.
export function dressed(k, hat = 0) {
  const body = buildBot(k, 'pip'),
    head = new Group();
  head.position.set(0, 1.38, 0);
  HAT_BUILD[HATS[hat % HATS.length]](k, head, 'pip');
  body.add(head);
  return body;
}
export function buildPip(stage, hat = 0) {
  const { k, solid, glow } = stage,
    body = dressed(k, hat);
  body.userData.wheels ??= [];
  bake(body, solid, glow);
  const wheels = body.userData.wheels.filter((one) => one.userData.roll);
  const group = new Group();
  group.add(body);
  group.scale.setScalar(1.22);
  return {
    group,
    roll(by) {
      wheels.forEach((wheel) => (wheel.rotation.z -= by / wheel.userData.roll));
    },
    lights() {},
    dispose() {
      body.traverse((node) => node.userData.baked && node.geometry.dispose());
    },
  };
}

// His build, made small enough to drive from square to square.
export function buildCreation(stage, blocks) {
  const group = new Group(),
    inner = new Group(),
    crowd = createCrowd(inner, { shadows: blocks.length <= 40 }),
    drawn = drawnOf(blocks),
    stand = standOf(blocks),
    box = new Box3();
  let spin = 0,
    lit = false;
  // Its wheels stand the way it goes, whichever way round he built it.
  const motion = (i) => ({
    roll: spin,
    spin,
    lit: lit || undefined,
    quarter: PIECE[drawn[i].k]?.rolls && blocks.length > 1 ? axleOf(stand) : undefined,
  });
  const draw = () => crowd.fill(drawn, 0, { motion, night: lit });
  draw();
  inner.updateMatrixWorld(true);
  box.setFromObject(inner, true);
  const size = box.getSize(new Vector3()),
    mid = box.getCenter(new Vector3()),
    scale = Math.min(2.4 / Math.max(size.x, size.z), 2.6 / Math.max(size.y, 0.5), 1);
  inner.position.set(-mid.x * scale, -box.min.y * scale + 0.02, -mid.z * scale);
  inner.scale.setScalar(scale);
  const ahead = new Group();
  ahead.rotation.y = noseOf(stand);
  ahead.add(inner);
  group.add(ahead);
  return {
    group,
    roll(by) {
      spin -= by * 4;
      draw();
    },
    lights(on) {
      if (on === lit) return;
      lit = on;
      draw();
    },
    dispose: () => crowd.dispose(),
  };
}
