// How a list of blocks is drawn: track in its right shape, and loads sitting on their wagons.
import { PIECE } from './blockCatalog.js';
import { joined } from './blockBundles.js';
import { flatKey, occupied, sinks } from './blockLogic.js';
import { wireForm } from './blockCircuit.js';
import { halfTooth } from './blockMachine.js';
import { hoist } from './blockPulley.js';
import { formOf } from './blockTracks.js';

// Things are drawn a little smaller on a lorry than on the ground, so they fit.
const LOADS = {
  wagon: { size: 0.8, along: 0 },
  lorry: { size: 0.66, along: -0.16 },
  boat: { size: 0.52, along: 0.12 },
  car: { size: 0.6, along: -0.05 },
  rover: { size: 0.66, along: 0.05 },
  sledge: { size: 0.72, along: -0.04 },
};

// Something waiting on a slope stands on it. Once it moves, blockRides.js takes care of that.
function onSlope(blocks, i, used) {
  const b = blocks[i],
    flat = used.get(flatKey(b.x, b.y, b.z));
  if (!PIECE[b.k].rides || flat === undefined) return null;
  const { k, r } = formOf(blocks, flat, used);
  if (!k.endsWith('.slope')) return null;
  return { sink: -0.5, tilt: r === b.r ? Math.PI / 4 : r === (b.r + 2) % 4 ? -Math.PI / 4 : 0 };
}

// How wide the soft patch under a block on the ground is: 0 for what lies flat itself. What is drawn can have a shape
// of its own, such as `road.bend` for a road.
export function shadeUnder({ k, y }) {
  const kind = PIECE[k.split('.')[0]];
  return y > 0 || !kind || kind.flat ? 0 : kind.friend ? 0.55 : kind.loose ? 0.8 : 1;
}

export function drawnOf(blocks, alive = false) {
  const used = occupied(blocks),
    low = sinks(blocks, used);
  return joined(blocks).map((b, i) => {
    if (PIECE[blocks[i].k].flat) return { ...b, ...formOf(blocks, i, used) };
    const load = low.get(i);
    if (b.k === 'gear' && halfTooth(b)) return { ...b, k: 'gear.1' };
    if (b.k === 'wire') return { ...b, k: `wire.${wireForm(blocks, i, used)}`, r: 0 };
    if (b.k === 'pulley') return { ...b, rope: hoist(blocks, i, used)?.rope ?? 0.1 };
    if (!load) return alive ? b : { ...b, ...onSlope(blocks, i, used) };
    const lift = alive ? 0 : (onSlope(blocks, load.on, used)?.sink ?? 0);
    const under = blocks[load.on],
      { bed } = PIECE[under.k],
      { size = 1, along = 0 } = LOADS[under.k] ?? {};
    const angle = (under.r * Math.PI) / 2;
    return {
      ...b,
      size,
      sink: b.y - (under.y + bed + (b.y - under.y - 1) * size) + lift,
      ox: Math.cos(angle) * along,
      oz: Math.sin(angle) * along,
    };
  });
}
