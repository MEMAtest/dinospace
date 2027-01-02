// His friends, once it is alive: they walk to what he built, ride in it, play on it, press its
// buttons and say hello to each other. Or they go where he sends them. Pure motion.
import { PIECE } from './blockCatalog.js';
import { createTaxis, seatNow } from './blockTaxis.js';
import { facing, poseOn, swingAt, thingsOn } from './blockThings.js';
import { cellKey, cellOf, createWays } from './blockWays.js';

const STEP = 0.4, // seconds for one step
  RIDE = [11, 17], // seconds in a ride before he gets off
  PATIENCE = 11, // seconds he waits for one
  MARK = 1.5; // seconds a heart or a star is in the air
const { PI, abs, sin, min, max, hypot, floor } = Math;
const ease = (u) => u * u * (3 - 2 * u);

// `life`: { groups, rides, wheelOf, goes, mine(group), press(i), openDoor(i) }
// `eager(i, { group, thing })`: this is just what he came for, so he goes there first.
// `on(what, i)` hears what they do: board, off, slide, bounce, hello, press.
export function createFolk(blocks, size, { life, random = Math.random, on = () => {}, eager = () => false }) {
  const carried = new Set(life.groups.filter((g) => ['ride', 'drive', 'sail', 'walk'].includes(g.act)).flatMap((g) => g.list));
  const aboard = new Set(life.groups.flatMap((g) => g.list));
  const ways = createWays(blocks, size, carried);
  const things = thingsOn(blocks, aboard);
  const taxis = createTaxis(blocks, { ...life, ways, size });
  const marks = [];
  const folk = [];
  blocks.forEach((b, i) => {
    if (!PIECE[b.k].friend || aboard.has(i) || b.y > 0) return;
    folk.push({
      i,
      swims: Boolean(PIECE[b.k].swims),
      wild: Boolean(PIECE[b.k].wild),
      at: { x: b.x + 0.5, y: 0, z: b.z + 0.5, turn: (-b.r * PI) / 2, size: 1, lean: 0, lie: false },
      want: (-b.r * PI) / 2,
      state: 'idle',
      t: 0.3 + folk.length * 0.4,
      path: [],
      did: new Map(),
      cell: [b.x, b.z],
    });
  });
  const walkers = life.groups.filter((g) => g.act === 'walk');
  const byIndex = new Map(folk.map((f) => [f.i, f]));

  const mark = (f, kind, up = 1.15) => marks.push({ kind, x: f.at.x, y: f.at.y + up * f.at.size, z: f.at.z, age: 0 });
  const look = (f, x, z) => {
    if (hypot(x - f.at.x, z - f.at.z) > 0.05) f.want = facing(x - f.at.x, z - f.at.z);
  };
  const rest = (f, t = 0.5 + random()) => Object.assign(f, { state: 'idle', t, plan: null, path: [] });

  // ---- moving about -----------------------------------------------------------
  const steady = (f) => Object.assign(f.at, { y: 0, size: 1, lean: 0, lie: false });
  // Where something is standing just now.
  const parked = () => {
    const cells = new Set();
    for (const g of life.groups) {
      if (g.act === 'ride') cells.add(cellKey(...cellOf(g.box.cx + g.pose.dx, g.box.cz + g.pose.dz)));
    }
    const standing = [...taxis.filter((t) => t.group.act === 'drive').map((t) => t.under), ...walkers.map((g) => g.move.under)];
    for (let x = 0; x < size; x += 1)
      for (let z = 0; z < size; z += 1) if (standing.some((under) => under(x, z))) cells.add(cellKey(x, z));
    return cells;
  };
  // Something is coming: he waits for it to go by.
  const danger = (x, z) =>
    walkers.some((g) => g.move.under(x, z)) ||
    life.groups.some((g) => {
      if (!['ride', 'drive'].includes(g.act) || !((g.act === 'ride' ? g.car.train?.moving : g.pose.moving) > 0.1)) return false;
      return hypot(g.box.cx + g.pose.dx - x - 0.5, g.box.cz + g.pose.dz - z - 0.5) < 0.9 + max(g.box.wide, g.box.deep) / 2;
    });
  function walk(f, path, then) {
    Object.assign(f, { state: 'walk', path, then, u: 0, from: [f.at.x, f.at.z], waited: 0 });
    steady(f);
  }
  function walking(f, dt) {
    const next = f.path[0];
    if (!next) {
      f.at.y = 0;
      f.then();
      return;
    }
    if (!f.u) {
      look(f, next[0] + 0.5, next[1] + 0.5);
      if (ways.kind(...f.cell) !== 'road' && danger(...next) && !walkers.some((g) => g.move.under(...f.cell))) {
        f.waited += dt;
        if (f.waited > (f.sent ? 12 : 5)) giveUp(f);
        return;
      }
      const door = ways.doorAt(...next);
      if (door !== undefined) life.openDoor(door);
      f.waited = 0;
    }
    f.u = min(1, f.u + dt / STEP);
    const u = ease(f.u);
    f.at.x = f.from[0] + (next[0] + 0.5 - f.from[0]) * u;
    f.at.z = f.from[1] + (next[1] + 0.5 - f.from[1]) * u;
    f.at.y = sin(f.u * PI) * 0.26;
    if (f.u < 1) return;
    f.cell = f.path.shift();
    f.from = [f.at.x, f.at.z];
    f.u = 0;
  }
  // A jump onto something, or off it again. `to()` may be moving.
  function hop(f, to, then) {
    const goal = to();
    const far = hypot(goal.x - f.at.x, goal.z - f.at.z);
    Object.assign(f, { state: 'hop', u: 0, start: { ...f.at }, to, then, long: 0.45 + far * 0.08 + abs(goal.y - f.at.y) * 0.07 });
  }
  function hopping(f, dt) {
    f.u = min(1, f.u + dt / f.long);
    const a = f.start,
      b = f.to(),
      u = ease(f.u);
    const turn = Math.atan2(sin(b.turn - a.turn), Math.cos(b.turn - a.turn));
    Object.assign(f.at, {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u + sin(f.u * PI) * 0.8,
      z: a.z + (b.z - a.z) * u,
      turn: a.turn + turn * u,
      size: a.size + (b.size - a.size) * u,
      lean: b.lean * u,
      lie: b.lie && f.u > 0.8,
    });
    if (f.u < 1) return;
    f.want = b.turn;
    f.then();
  }
  const ground = ([x, z], turn) => ({ x: x + 0.5, y: 0, z: z + 0.5, turn, size: 1, lean: 0, lie: false });
  function hopDown(f, cell) {
    f.cell = cell;
    const turn = facing(cell[0] + 0.5 - f.at.x, cell[1] + 0.5 - f.at.z);
    hop(
      f,
      () => ground(cell, turn),
      () => rest(f),
    );
  }

  // ---- what he does -----------------------------------------------------------
  const did = (f, id) => f.did.set(id, (f.did.get(id) ?? 0) + 1);
  function giveUp(f) {
    const { taxi, thing, pal } = f.plan ?? {};
    taxi?.leave(f);
    if (f.plan?.seat) f.plan.seat.who = null;
    if (thing?.who === f) thing.who = null;
    if (pal?.plan?.pal === f) rest(pal);
    if (taxi || thing) did(f, (taxi ?? thing).id);
    steady(f);
    rest(f, 0.4);
  }
  // Is somebody else on the way to this square, or on it?
  const taken = (f, x, z) => folk.some((o) => o !== f && o.state !== 'ride' && cellKey(...(o.goal ?? o.cell)) === cellKey(x, z));

  function goPlay(f, thing, cell, path) {
    thing.who = f;
    f.plan = { thing };
    f.goal = cell;
    walk(f, path, () => {
      look(f, thing.b.x + 0.5, thing.b.z + 0.5);
      did(f, thing.id);
      const begin = () => Object.assign(f, { state: 'use', t: 0, beats: -1, marked: 0, pressed: false });
      if (thing.use.on) hop(f, () => poseOn(thing, 0), begin);
      else begin();
    });
  }
  function using(f, dt) {
    const { thing } = f.plan,
      { use } = thing;
    f.t += dt;
    if (use.on) Object.assign(f.at, poseOn(thing, f.t));
    else if (use.press) {
      f.at.y = f.t < 1 ? abs(sin(f.t * PI)) * 0.6 : 0;
      if (f.t > use.press && !f.pressed) {
        f.pressed = true;
        life.press(thing.i);
        on('press', thing.i);
      }
    } else f.at.y = abs(sin(f.t * 5)) * (use.hop ?? 0.05);
    f.want = use.on ? f.at.turn : f.want;
    const beat = use.beat ? floor((f.t - 0.25) / use.beat) : -1;
    if (beat > f.beats) {
      f.beats = beat;
      on(use.noise, thing.i);
    }
    if (use.mark && f.t - f.marked > 1.2) {
      f.marked = f.t;
      mark(f, use.mark, thing.use.pose?.(0).lie ? 0.5 : 1.15);
    }
    if (f.t < use.time) return;
    thing.who = null;
    if (use.on) hopDown(f, f.cell);
    else {
      steady(f);
      rest(f);
    }
  }

  function takeRide(f, taxi, order, path) {
    f.plan = { taxi, order };
    f.goal = order.cell;
    taxi.ask(f, order);
    did(f, taxi.id);
    walk(f, path, () => {
      f.state = 'wait';
      f.t = 0;
    });
  }
  function waiting(f, dt) {
    const { taxi, order } = f.plan;
    f.t += dt;
    const now = seatNow(taxi.seats[0]);
    look(f, now.x, now.z);
    f.at.y = abs(sin(f.t * 6)) * 0.12;
    if (f.t > PATIENCE || taxi.mine()) {
      giveUp(f);
      return;
    }
    if (!taxi.here(order.cell)) return;
    const seat = taxi.seatFor(f.cell);
    if (!seat) return;
    seat.who = f;
    f.plan.seat = seat;
    f.goal = null;
    on('board', f.i);
    hop(
      f,
      () => seatNow(seat),
      () => {
        taxi.leave(f);
        mark(f, 'heart');
        Object.assign(f, { state: 'ride', t: RIDE[0] + random() * (RIDE[1] - RIDE[0]), leaving: null });
      },
    );
  }
  function riding(f, dt) {
    const { taxi, seat } = f.plan;
    Object.assign(f.at, seatNow(seat));
    f.want = f.at.turn;
    f.t -= dt;
    if (taxi.mine()) {
      // He is driving it now: everybody stays in.
      if (f.leaving) taxi.leave(f);
      f.leaving = null;
      f.t = max(f.t, 3);
      return;
    }
    if (f.t > 0) return;
    if (!f.leaving) {
      f.leaving = taxi.offer(null);
      if (f.leaving) taxi.ask(f, f.leaving);
      else f.t = 2;
      return;
    }
    if (f.t < -PATIENCE) {
      taxi.leave(f);
      f.leaving = null;
      f.t = 6;
      return;
    }
    if (!taxi.here(f.leaving.cell)) return;
    // The nearest grass beside his seat.
    let best = null,
      near = max(3.6, taxi.jump);
    const [cx, cz] = cellOf(f.at.x, f.at.z);
    const wide = Math.ceil(near);
    for (let x = cx - wide; x <= cx + wide; x += 1) {
      for (let z = cz - wide; z <= cz + wide; z += 1) {
        const far = hypot(x + 0.5 - f.at.x, z + 0.5 - f.at.z);
        if (far < near && ways.free(x, z) && !taxi.under(x, z) && !taken(f, x, z)) [best, near] = [[x, z], far];
      }
    }
    if (!best) return;
    seat.who = null;
    taxi.leave(f);
    on('off', f.i);
    hopDown(f, best);
  }

  // Two of them say hello.
  function meet(f, pal, cell, path) {
    f.plan = { pal };
    pal.plan = { pal: f };
    pal.state = 'hold';
    pal.t = 8;
    f.goal = cell;
    walk(f, path, () => {
      for (const [a, b] of [
        [f, pal],
        [pal, f],
      ]) {
        look(a, b.at.x, b.at.z);
        Object.assign(a, { state: 'hello', t: 0, marked: -1 });
      }
      on('hello', f.i);
    });
  }
  function greeting(f, dt) {
    f.t += dt;
    f.at.y = abs(sin(f.t * 5)) * 0.32;
    if (f.t - f.marked > 0.9) {
      f.marked = f.t;
      mark(f, 'heart');
    }
    if (f.t < 2.5) return;
    steady(f);
    rest(f);
  }

  // The best square beside a thing that he can get to.
  const beside = (f, thing, paths) => {
    let best = null;
    for (const [x, z] of thing.cells) {
      const cost = paths.cost(x, z);
      if (cost === undefined || (ways.kind(x, z) !== undefined && !(f.swims && ways.kind(x, z) === 'wet')) || taken(f, x, z))
        continue;
      if (!best || cost < best.cost) best = { cell: [x, z], cost };
    }
    return best;
  };
  function choose(f) {
    const paths = ways.from(...f.cell, f.swims, parked(), f.wild);
    const all = [];
    // With some of them riding already, the others find something else to do.
    const busy = folk.filter((o) => o.plan?.taxi).length / folk.length;
    const ride = busy < 0.5 ? 7 : 1;
    const add = (id, worth, cost, go) => all.push({ score: worth - (f.did.get(id) ?? 0) * 9 - cost * 0.25 + random() * 3, go });
    for (const taxi of taxis) {
      if (taxi.mine() || !taxi.room()) continue;
      const order = taxi.offer(paths, (x, z) => taken(f, x, z));
      if (order)
        add(taxi.id, eager(f.i, { group: taxi.group }) ? 99 : ride, order.cost * 1.4, () =>
          takeRide(f, taxi, order, paths.to(...order.cell)),
        );
    }
    for (const thing of things) {
      const spot = thing.who ? null : beside(f, thing, paths);
      const worth = eager(f.i, { thing }) ? 99 : (thing.use.worth ?? (thing.use.on ? 5 : thing.use.press ? 4 : 2));
      if (spot) add(thing.id, worth, spot.cost, () => goPlay(f, thing, spot.cell, paths.to(...spot.cell)));
    }
    for (const pal of folk) {
      if (pal === f || pal.state !== 'idle' || pal.plan) continue;
      const [x, z] = pal.cell;
      const spot = beside(f, { cells: [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] }, paths); // prettier-ignore
      if (spot) add(`pal${pal.i}`, 1, spot.cost, () => { did(f, `pal${pal.i}`); meet(f, pal, spot.cell, paths.to(...spot.cell)); }); // prettier-ignore
    }
    // Or just a little walk.
    const near = [];
    for (let x = f.cell[0] - 2; x <= f.cell[0] + 2; x += 1)
      for (let z = f.cell[1] - 2; z <= f.cell[1] + 2; z += 1)
        if ((ways.free(x, z) || (f.swims && ways.kind(x, z) === 'wet')) && paths.cost(x, z) && !taken(f, x, z)) near.push([x, z]);
    if (near.length) {
      const cell = near[floor(random() * near.length)];
      add('walk', 0, 0, () => {
        f.goal = cell;
        did(f, 'walk');
        walk(f, paths.to(...cell), () => rest(f));
      });
    }
    f.goal = null;
    f.sent = false;
    if (!all.length) rest(f, 1);
    else all.reduce((a, b) => (b.score > a.score ? b : a)).go();
  }

  const STATES = {
    idle(f, dt) {
      f.t -= dt;
      f.at.y = abs(sin(f.t * 3)) * 0.04;
      if (f.t <= 0) choose(f);
    },
    hold(f, dt) {
      f.t -= dt;
      if (f.t <= 0) rest(f);
    },
    picked(f, dt) {
      f.t += dt;
      f.at.y = abs(sin(f.t * 6)) * 0.35;
    },
    walk: walking,
    hop: hopping,
    use: using,
    wait: waiting,
    ride: riding,
    hello: greeting,
  };

  return {
    folk,
    marks,
    taxis,
    things,
    get: (i) => byIndex.get(i),
    // Somebody is standing on this square, so a car stops for him. Or, with `soon`, is stepping onto it.
    standsOn: (x, z, soon) =>
      folk.some(
        (f) =>
          f.state !== 'ride' &&
          ((f.at.y < 0.5 && floor(f.at.x) === x && floor(f.at.z) === z) ||
            (soon && f.state === 'walk' && f.u > 0 && f.path[0]?.[0] === x && f.path[0]?.[1] === z)),
      ),
    // How far it is to the nearest one on foot.
    gap: (x, z) =>
      folk.reduce(
        (near, f) => (f.state === 'ride' || f.state === 'hop' ? near : min(near, hypot(f.at.x - x, f.at.z - z))),
        Infinity,
      ),
    swing(i) {
      const f = folk.find((o) => o.state === 'use' && o.plan.thing.i === i);
      return f ? swingAt(f.t, f.plan.thing.use.time) : 0;
    },
    rides: (group) => folk.some((f) => f.state === 'ride' && f.plan.seat.group === group),
    // He taps a friend, and the friend looks up and waits to be told.
    canPick: (i) => ['idle', 'walk', 'wait', 'use', 'hello', 'hold', 'picked'].includes(byIndex.get(i)?.state),
    // Can the one he picked go and say hello to this one?
    canMeet: (i) => ['idle', 'walk', 'hold'].includes(byIndex.get(i)?.state),
    pick(i) {
      const f = byIndex.get(i);
      if (f.state === 'use' && f.plan.thing.use.on) Object.assign(f.at, ground(f.cell, f.at.turn));
      if (f.state === 'walk') {
        // Back to the middle of the nearest square.
        const [x, z] = f.u > 0.5 && f.path[0] ? f.path[0] : f.cell;
        f.cell = [x, z];
        Object.assign(f.at, { x: x + 0.5, z: z + 0.5 });
      }
      giveUp(f);
      Object.assign(f, { state: 'picked', t: 0, goal: null });
    },
    drop(i) {
      const f = byIndex.get(i);
      if (f?.state === 'picked') rest(f, 0.6);
    },
    // Sends the one he picked to a thing, a ride, another friend or a square. Says whether he can go.
    send(i, { block, cell }) {
      const f = byIndex.get(i),
        paths = ways.from(...f.cell, f.swims, parked(), f.wild);
      const taxi = taxis.find((t) => t.has(block)),
        thing = things.find((t) => t.i === block),
        pal = byIndex.get(block);
      let go = null;
      if (taxi) {
        const order = !taxi.mine() && taxi.room() && taxi.offer(paths, (x, z) => taken(f, x, z));
        if (order) go = () => takeRide(f, taxi, order, paths.to(...order.cell));
      } else if (thing) {
        if (thing.who && thing.who !== f) giveUp(thing.who);
        const spot = beside(f, thing, paths);
        if (spot) go = () => goPlay(f, thing, spot.cell, paths.to(...spot.cell));
      } else if (pal && pal !== f && this.canMeet(block)) {
        const [x, z] = pal.state === 'walk' ? (pal.path.at(-1) ?? pal.cell) : pal.cell;
        const spot = beside(f, { cells: [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] }, paths); // prettier-ignore
        if (spot) {
          if (pal.state === 'walk') {
            const [px, pz] = pal.cell;
            Object.assign(pal.at, { x: px + 0.5, z: pz + 0.5, y: 0 });
          }
          giveUp(pal);
          go = () => meet(f, pal, spot.cell, paths.to(...spot.cell));
        }
      } else if (cell && paths.cost(...cell) !== undefined) {
        go = () => {
          f.goal = cell;
          walk(f, paths.to(...cell), () => {
            mark(f, 'star');
            rest(f, 3);
          });
        };
      }
      if (go) {
        steady(f);
        f.plan = null;
        f.sent = true; // he keeps at it longer than on his own
        go();
      }
      return Boolean(go);
    },
    step(dt) {
      for (const taxi of taxis) {
        // A bike waits for somebody to ride it, unless he rides it himself.
        if (taxi.parks) taxi.park(folk.length > 0 && !taxi.mine() && !taxi.job && !taxi.seats.some((s) => s.who));
        if (taxi.job && taxi.mine()) {
          taxi.job = null;
          taxi.free();
        }
      }
      for (const f of folk) {
        STATES[f.state](f, dt);
        if (!['hop', 'use', 'ride'].includes(f.state) || (f.state === 'use' && !f.plan?.thing.use.on))
          f.at.turn += Math.atan2(sin(f.want - f.at.turn), Math.cos(f.want - f.at.turn)) * min(1, dt * 11);
      }
      for (const m of marks) {
        m.age += dt / MARK;
        m.y += dt * 0.5;
      }
      while (marks[0]?.age >= 1) marks.shift();
    },
  };
}
