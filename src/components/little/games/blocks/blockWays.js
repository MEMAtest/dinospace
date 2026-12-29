// Where his friends can walk: round walls and water, through doors, and over a road only if they must.
import { PIECE } from './blockCatalog.js';
import { occupied } from './blockLogic.js';
import { joins, WAYS } from './blockTracks.js';

const ROAD = 3; // as good as this many steps on the grass
export const cellKey = (x, z) => `${x},${z}`;
export const cellOf = (x, z) => [Math.floor(x), Math.floor(z)];

// `carried` are the blocks that drive or sail away, so they are never a wall.
export function createWays(blocks, size, carried = new Set()) {
  const land = new Map(), // square -> 'wall', 'door', 'road' or 'wet'; nothing means grass
    doors = new Map(),
    used = occupied(blocks);
  blocks.forEach((b, i) => {
    const at = cellKey(b.x, b.z),
      { flat, friend } = PIECE[b.k];
    if (carried.has(i) || friend || b.y > 1) return;
    if (flat) {
      if (b.y || land.has(at)) return;
      const hill = b.k !== 'water' && joins(blocks, i, used).some((j) => j !== undefined && blocks[j].y > 0);
      land.set(at, hill ? 'wall' : b.k === 'water' ? 'wet' : 'road');
    } else if (PIECE[b.k].works === 'door' && !b.y) {
      doors.set(at, i);
      land.set(at, 'door');
    } else land.set(at, 'wall');
  });
  const inside = (x, z) => x >= 0 && z >= 0 && x < size && z < size;
  const kind = (x, z) => (inside(x, z) ? land.get(cellKey(x, z)) : 'wall');
  // A door is walked through from front to back, never from the side.
  const along = (x, z, d) => kind(x, z) !== 'door' || blocks[doors.get(cellKey(x, z))].r % 2 !== d % 2;

  return {
    kind,
    free: (x, z) => inside(x, z) && !land.has(cellKey(x, z)),
    doorAt: (x, z) => doors.get(cellKey(x, z)),
    // Every square that can be reached from here, round anything that is parked in `parked`.
    // `to(x, z)` gives the squares to walk over. Somebody wild cannot open a door.
    from(x0, z0, swims = false, parked = new Set(), wild = false) {
      const cost = new Map([[cellKey(x0, z0), 0]]),
        back = new Map(),
        open = [[x0, z0]];
      while (open.length) {
        let best = 0;
        for (let n = 1; n < open.length; n += 1) if (cost.get(cellKey(...open[n])) < cost.get(cellKey(...open[best]))) best = n;
        const [[x, z]] = open.splice(best, 1);
        const here = cost.get(cellKey(x, z));
        WAYS.forEach(([dx, dz], d) => {
          const nx = x + dx,
            nz = z + dz,
            what = kind(nx, nz);
          if (
            what === 'wall' ||
            (what === 'wet' && !swims) ||
            (what === 'door' && wild) ||
            parked.has(cellKey(nx, nz)) ||
            !along(x, z, d) ||
            !along(nx, nz, d)
          )
            return;
          const next = here + (what === 'road' ? ROAD : 1),
            at = cellKey(nx, nz);
          if (cost.has(at) && cost.get(at) <= next) return;
          cost.set(at, next);
          back.set(at, [x, z]);
          open.push([nx, nz]);
        });
      }
      return {
        cost: (x, z) => cost.get(cellKey(x, z)),
        to(x, z) {
          if (!cost.has(cellKey(x, z))) return null;
          const list = [];
          for (let at = [x, z]; at && (at[0] !== x0 || at[1] !== z0); at = back.get(cellKey(...at))) list.unshift(at);
          return list;
        },
      };
    },
  };
}
