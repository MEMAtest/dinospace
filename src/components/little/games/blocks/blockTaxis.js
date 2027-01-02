// Everything his friends can ride in: where the seats are, and how a ride is called, held and let go.
// Trains, cars and boats on a line come along it; what he built himself comes straight over.
import { PIECE } from './blockCatalog.js';
import { noseOf } from './blockLife.js';
import { flatKey, occupied, tall } from './blockLogic.js';
import { cellKey } from './blockWays.js';

const { cos, sin, hypot, PI } = Math;
// In each ready-made one: how far along it, how high, and how small he is drawn.
const SEAT = {
  bike: [-0.14, 0.42, 0.74],
  car: [-0.05, 0.62, 0.6],
  boat: [0.12, 0.34, 0.62],
  lorry: [-0.16, 0.42, 0.66],
  wagon: [0, 0.42, 0.8],
  rover: [0, 0.56, 0.7],
  sledge: [-0.06, 0.33, 0.76],
  bus: [0, 0.9, 0.62],
  coach: [0, 0.86, 0.62],
  engine: [-0.29, 0.88, 0.56],
};
const NO_SEAT = new Set([
  'prop',
  'jet',
  'lamp',
  'sail',
  'flag',
  'face',
  'window',
  'door',
  'roof',
  'spike',
  'dome',
  'switch',
  'rhead',
  'rarm',
  'rclaw',
  'radar',
  'dhead',
  'dneck',
  'dtail',
  'dplate',
  'dwing',
]);
// Nobody rides on top of a tree.
const NEVER = new Set([
  'tree',
  'pine',
  'palm',
  'bush',
  'flower',
  'mushroom',
  'campfire',
  'snowman',
  'swing',
  'slide',
  'fence',
  'signal',
  'tunnel',
  'station',
]);
const MOST = 3; // friends in one thing he built
const LONGEST = 3.4; // as far as anyone can jump, unless the thing itself is bigger

// The best places to sit on something he built: a chair, or else flat on top, near the middle.
function seatsIn(blocks, group) {
  const top = new Map();
  for (const i of group.list) {
    const at = cellKey(blocks[i].x, blocks[i].z);
    if (!top.has(at) || blocks[top.get(at)].y < blocks[i].y) top.set(at, i);
  }
  const all = [...top.values()].map((i) => {
    const b = blocks[i],
      kind = PIECE[b.k];
    const away = hypot(b.x + 0.5 - group.box.cx, b.z + 0.5 - group.box.cz);
    return {
      group,
      x: b.x + 0.5,
      z: b.z + 0.5,
      y: b.y + (kind.bed ?? (NO_SEAT.has(b.k) ? tall(b.k) - 0.3 : tall(b.k) - 0.04)),
      size: 1,
      who: null,
      taken: kind.friend || kind.perch === false || NEVER.has(b.k),
      worth: (kind.bed ? -5 : 0) + (NO_SEAT.has(b.k) ? 20 : 0) + (b.k === 'wheel' ? 3 : 0) + away,
    };
  });
  const good = all.filter((s) => !s.taken).sort((a, z) => a.worth - z.worth);
  const flat = good.filter((s) => s.worth < 20);
  return flat.length ? flat.slice(0, MOST) : good.slice(0, 1);
}

// Where a seat is now, and which way it faces.
export function seatNow({ group, x, y, z, size }) {
  const { box, pose } = group,
    c = cos(pose.turn),
    s = sin(pose.turn);
  return {
    x: box.cx + (x - box.cx) * c + (z - box.cz) * s + pose.dx,
    y: y + pose.dy,
    z: box.cz - (x - box.cx) * s + (z - box.cz) * c + pose.dz,
    turn: PI / 2 - noseOf(box) + pose.turn,
    size,
    lean: 0,
    lie: false,
  };
}

export function createTaxis(blocks, { groups, rides, ways, wheelOf, goes, mine, size }) {
  const used = occupied(blocks);
  const base = (group, kin, seats) => ({ group, kin, seats, job: null, parks: false });

  // ---- on a line --------------------------------------------------------------
  const onLine = (group) => {
    const { train } = group.car;
    const kin = train.cars.map((car) => groups.find((g) => g.car === car));
    const seats = kin.flatMap((g) => {
      const b = blocks[g.car.i],
        [along, up, small] = SEAT[b.k];
      if (g.list.length > 1) return [];
      const a = (b.r * PI) / 2;
      const seat = { group: g, x: b.x + 0.5 + cos(a) * along, y: b.y + up, z: b.z + 0.5 + sin(a) * along };
      return [{ ...seat, size: small, who: null }];
    });
    return {
      ...base(group, kin, seats),
      parks: blocks[group.car.i].k === 'bike',
      // The nicest place to get on or off: near him, and near where it is.
      jump: LONGEST,
      offer(paths, skip = () => false) {
        const near = rides.farFrom(rides.flatOf(train));
        let best = null;
        for (const [flat, far] of near) {
          if (this.job && this.job.order.flat !== flat) continue;
          const { x, y, z } = blocks[flat];
          if (y) continue;
          for (let dx = -1; dx <= 1; dx += 1) {
            for (let dz = -1; dz <= 1; dz += 1) {
              if (!ways.free(x + dx, z + dz) || skip(x + dx, z + dz)) continue;
              const walk = paths ? paths.cost(x + dx, z + dz) : 0;
              if (walk === undefined) continue;
              const cost = walk + far * 0.8 + (dx && dz ? 0.6 : 0);
              if (!best || cost < best.cost) best = { cell: [x + dx, z + dz], cost, flat };
            }
          }
        }
        return best;
      },
      call: (order) => rides.call(train, order.flat),
      here: () => rides.isHeld(train),
      free: () => rides.release(train),
      park(on) {
        train.parked = on;
      },
    };
  };

  // ---- something he built -----------------------------------------------------
  const middle = (g) => [g.box.cx + g.pose.dx, g.box.cz + g.pose.dz];
  const reach = (g) => Math.max(g.box.wide, g.box.deep) / 2 + 1.25;
  // Is this square clear of the thing itself?
  const outside = (g, x, z) => {
    const [mx, mz] = middle(g),
      c = cos(g.pose.turn),
      s = sin(g.pose.turn),
      dx = x + 0.5 - mx,
      dz = z + 0.5 - mz;
    return Math.abs(dx * c - dz * s) > g.box.wide / 2 + 0.2 || Math.abs(dx * s + dz * c) > g.box.deep / 2 + 0.2;
  };
  const nearWater = (x, z) => {
    for (let dx = -1; dx <= 1; dx += 1)
      for (let dz = -1; dz <= 1; dz += 1) if (blocks[used.get(flatKey(x + dx, 0, z + dz))]?.k === 'water') return true;
    return false;
  };
  const built = (group) => {
    const air = group.act === 'fly' || group.act === 'hover';
    return {
      ...base(group, [group], seatsIn(blocks, group)),
      jump: Math.max(LONGEST, hypot(group.box.wide, group.box.deep) / 2 + 2),
      offer(paths, skip = () => false) {
        const [mx, mz] = middle(group);
        let best = null;
        for (let x = 0; x < size; x += 1) {
          for (let z = 0; z < size; z += 1) {
            if (!ways.free(x, z) || !outside(group, x, z) || skip(x, z)) continue;
            const walk = paths ? paths.cost(x, z) : 0,
              far = hypot(x + 0.5 - mx, z + 0.5 - mz);
            if (walk === undefined || ((air || group.act === 'turn' || this.job) && far > reach(group))) continue;
            if (group.act === 'sail' && far > reach(group) && !nearWater(x, z)) continue;
            const cost = walk + far * 0.8;
            if (!best || cost < best.cost) best = { cell: [x, z], cost };
          }
        }
        return best;
      },
      call({ cell }) {
        group.hold = true;
        this.goal = cell;
      },
      here(cell = this.goal) {
        if (air) return group.pose.dy < 0.1 && !group.pose.flame;
        if (group.act === 'turn') return group.pose.moving < 0.1;
        const [mx, mz] = middle(group),
          far = hypot(cell[0] + 0.5 - mx, cell[1] + 0.5 - mz);
        const guide = wheelOf(group);
        if (far > reach(group)) {
          if (!group.guided) guide.to(cell[0] + 0.5, cell[1] + 0.5);
          group.guided = true;
          return false;
        }
        guide.stop();
        group.guided = false;
        return (group.pose.moving ?? 0) < 0.3;
      },
      free() {
        group.hold = false;
        group.guided = false;
      },
      park() {},
    };
  };

  const taxis = groups.flatMap((g) => {
    if (g.act === 'ride') return goes(g) && g.car.train.cars[0] === g.car ? [onLine(g)] : [];
    // Nobody climbs to the top of something tall that goes round.
    if (g.act === 'turn' && seatsIn(blocks, g).some((s) => s.y > 4)) return [];
    return ['drive', 'sail', 'fly', 'hover', 'turn'].includes(g.act) ? [built(g)] : [];
  });
  const list = taxis.filter((t) => t.seats.length);
  for (const taxi of list) {
    Object.assign(taxi, {
      id: `ride${taxi.group.list[0]}`,
      mine: () => taxi.kin.some(mine),
      has: (i) => taxi.kin.some((g) => g.list.includes(i)),
      // A free seat that nobody is on his way to.
      room: () => taxi.seats.filter((s) => !s.who).length > [...(taxi.job?.who ?? [])].filter((f) => !f.plan?.seat).length,
      // Is it standing over this square?
      under: (x, z) => taxi.group.act !== 'ride' && !outside(taxi.group, x, z),
      // The free seat nearest to him, if he can jump that far.
      seatFor([x, z]) {
        let best = null,
          near = taxi.jump;
        for (const seat of taxi.seats) {
          const now = seatNow(seat),
            far = hypot(now.x - x - 0.5, now.z - z - 0.5);
          if (!seat.who && far < near) [best, near] = [seat, far];
        }
        return best;
      },
      // Asks it to stop there. Others may join in while it waits.
      ask(who, order) {
        taxi.job ??= { order, who: new Set(), age: 0 };
        taxi.job.who.add(who);
        taxi.call(taxi.job.order);
      },
      leave(who) {
        if (!taxi.job?.who.delete(who) || taxi.job.who.size) return;
        taxi.job = null;
        taxi.free();
      },
    });
  }
  return list;
}
