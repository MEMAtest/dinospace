// The sound of whatever he presses while it is alive.
const NOISES = { switch: 'clank', sensor: 'chime', door: 'doorbell', bell: 'doorbell', dhead: 'roar' };
export const noiseOf = (kind) => NOISES[kind] ?? 'tock';

// What a button or a sensor works by itself: every door, lamp, jet and light joined to it, or else the nearest one.
// One that is part of a circuit works through that instead.
import { PIECE } from './blockCatalog.js';
import { isGate } from './blockCircuit.js';
import { occupied, touching } from './blockLogic.js';

const REACH = 7;
// It works through walls and floors, but not along a road or through a passer-by.
const wired = ({ k }) => !PIECE[k].flat && !PIECE[k].rides && !PIECE[k].friend;

export function wires(blocks, circuit) {
  const used = occupied(blocks);
  const free = (i) => PIECE[blocks[i].k].works && !circuit?.things.has(i);
  const things = blocks.map((b, i) => [b, i]).filter(([, i]) => free(i));
  const out = new Map();
  blocks.forEach((b, i) => {
    if (!isGate(b.k) || circuit?.parts.has(i)) return;
    const joined = touching(blocks, i, wired, used).filter(free);
    if (joined.length) {
      out.set(i, joined);
      return;
    }
    const far = ([o]) => Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z);
    const near = things.filter((one) => far(one) <= REACH).sort((a, z) => far(a) - far(z))[0];
    out.set(i, near ? [near[1]] : []);
  });
  return out;
}
