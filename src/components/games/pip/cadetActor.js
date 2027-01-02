// Who is being programmed: Pip, or a build from the Block Builder. It looks towards +x.
import { Box3, Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { createCrowd } from '../../little/games/blocks/blockCrowd.js';
import { PIECE } from '../../little/games/blocks/blockCatalog.js';
import { axleOf, noseOf } from '../../little/games/blocks/blockLife.js';
import { drawnOf } from '../../little/games/blocks/blockLook.js';
import { createMachine } from '../../little/games/blocks/blockMachine.js';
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
    start() {},
    step() {},
    dispose() {
      body.traverse((node) => node.userData.baked && node.geometry.dispose());
    },
  };
}

// Something he built, drawn small enough to stand on one square. What hangs on a hinge lifts and every motor turns once
// it is started; nothing in it moves before that.
function drawBuild(blocks, { wide, high, motion: more, dark = () => false }) {
  const inner = new Group(),
    crowd = createCrowd(inner, { shadows: blocks.length <= 40 }),
    drawn = drawnOf(blocks),
    box = new Box3();
  let on = false;
  const machine = createMachine(blocks, () => on),
    clock = { time: 0 };
  const motion = (i) => {
    const cog = machine.turnOf(i),
      arms = machine.on[i],
      shift = machine.shiftOf(i);
    return {
      ...more?.(i, on),
      ...(cog === undefined ? {} : { cog }),
      ...(arms.length ? { arms } : {}),
      ...(shift ? { shift } : {}),
      rope: machine.ropeOf(i),
      run: machine.runOf(i),
      time: clock.time,
    };
  };
  const draw = () => crowd.fill(drawn, 0, { motion, night: dark() });
  draw();
  inner.updateMatrixWorld(true);
  box.setFromObject(inner, true);
  const size = box.getSize(new Vector3()),
    mid = box.getCenter(new Vector3()),
    scale = Math.min(wide / Math.max(size.x, size.z), high / Math.max(size.y, 0.5), 1);
  inner.position.set(-mid.x * scale, -box.min.y * scale + 0.02, -mid.z * scale);
  inner.scale.setScalar(scale);
  return {
    inner,
    draw,
    pass(dt) {
      clock.time += dt;
    },
    high: size.y * scale,
    get on() {
      return on;
    },
    start(now) {
      on = now;
      if (!now) machine.rest();
      draw();
    },
    // Every picture of the screen, while it is running.
    step(dt) {
      if (!on) return;
      clock.time += dt;
      machine.step(dt);
      draw();
    },
    dispose: () => crowd.dispose(),
  };
}

// His build, made small enough to drive from square to square.
export function buildCreation(stage, blocks) {
  const group = new Group(),
    stand = standOf(blocks);
  let spin = 0,
    lit = false;
  const made = drawBuild(blocks, {
    wide: 2.4,
    high: 2.6,
    dark: () => lit,
    // Its wheels stand the way it goes, whichever way round he built it.
    motion: (i) => ({
      roll: spin,
      spin,
      lit: lit || undefined,
      quarter: PIECE[blocks[i].k]?.rolls && blocks.length > 1 ? axleOf(stand) : undefined,
    }),
  });
  const ahead = new Group();
  ahead.rotation.y = noseOf(stand);
  ahead.add(made.inner);
  group.add(ahead);
  return {
    group,
    high: made.high,
    roll(by) {
      spin -= by * 4;
      made.pass(Math.abs(by) * 0.45); // its tail wags as it goes
      made.draw();
    },
    lights(on) {
      if (on === lit) return;
      lit = on;
      made.draw();
    },
    start: made.start,
    step: made.step,
    dispose: made.dispose,
  };
}
// A machine of his that stands on the board and waits to be started.
export function buildMachine(blocks, size) {
  const group = new Group(),
    made = drawBuild(blocks, {
      ...size,
      motion: (i, on) => ({
        lit: PIECE[blocks[i].k].works === 'lamp' ? on : undefined,
        live: blocks[i].k === 'wire' ? on : undefined,
      }),
    });
  group.add(made.inner);
  group.rotation.y = -0.3;
  return { group, high: made.high, start: made.start, step: made.step, dispose: made.dispose };
}
