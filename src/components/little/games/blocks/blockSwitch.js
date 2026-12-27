// What a button works: every door, lamp, jet and light joined to it, or else the nearest one.
import { PIECE } from './blockCatalog.js';
import { occupied, touching } from './blockLogic.js';

const REACH = 7;
// It works through walls and floors, but not along a road or through a passer-by.
const wired = ({ k }) => !PIECE[k].flat && !PIECE[k].rides && !PIECE[k].friend;

export function wires(blocks) {
  const used = occupied(blocks);
  const things = blocks.map((b, i) => [b, i]).filter(([b]) => PIECE[b.k].works);
  const out = new Map();
  blocks.forEach((b, i) => {
    if (b.k !== 'switch') return;
    const joined = touching(blocks, i, wired, used).filter((j) => PIECE[blocks[j].k].works);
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
