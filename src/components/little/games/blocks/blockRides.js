// Trains, cars and boats, going where the track, road or water goes. Pure motion.
import { PIECE } from './blockCatalog.js';
import { flatKey, occupied, tall } from './blockLogic.js';
import { facing, formOf, joins, WAYS } from './blockTracks.js';

const SPEED = { track: 1.9, road: 1.7, water: 1.1 };
const HELD = 0.15; // seconds between looks, while it is asked to wait
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const angleBetween = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const wayOf = (from, to) => WAYS.findIndex(([dx, dz]) => dx === Math.sign(to.x - from.x) && dz === Math.sign(to.z - from.z));

// Everything stacked on a wagon goes with it.
export function loadOn(blocks, i, used = occupied(blocks)) {
  const list = [i],
    b = blocks[i];
  for (let y = b.y + tall(b.k); ;) {
    const j = used.get(`${b.x},${y},${b.z}`);
    if (j === undefined || blocks[j].y !== y || PIECE[blocks[j].k].rides) return list;
    list.push(j);
    y += tall(blocks[j].k);
  }
}

// `closed(i)` says a light beside flat piece i is red; `random` picks a way at a junction.
export function createRides(blocks, { closed = () => false, onStation, onCouple, random = Math.random } = {}) {
  const used = occupied(blocks);
  const net = new Map(); // flat piece -> the pieces it leads to
  const under = new Map(); // train, car or boat -> the flat piece it stands on
  const above = new Map(); // and back again
  blocks.forEach((b, i) => {
    if (PIECE[b.k].flat) net.set(i, joins(blocks, i, used));
    const flat = PIECE[b.k].rides ? used.get(flatKey(b.x, b.y, b.z)) : undefined;
    if (flat !== undefined && blocks[flat].k === PIECE[b.k].rides) {
      under.set(i, flat);
      above.set(flat, i);
    }
  });
  const stations = new Set();
  blocks.forEach((b) => {
    if (b.k !== 'station') return;
    WAYS.forEach(([dx, dz]) => {
      const j = used.get(flatKey(b.x + dx, b.y, b.z + dz));
      if (j !== undefined && blocks[j].k === 'track') stations.add(j);
    });
  });

  // Coupled up: from the engine, forward to the front of the train and back to its end.
  const taken = new Set();
  const trains = [];
  const chain = (start, first) => {
    const list = [];
    let at = start,
      way = first;
    while (way !== undefined && net.get(at)[way] !== undefined) {
      const next = net.get(at)[way],
        ride = above.get(next);
      if (ride === undefined || taken.has(ride) || PIECE[blocks[ride].k].rides !== 'track') break;
      taken.add(ride);
      list.push(ride);
      const from = wayOf(blocks[next], blocks[at]);
      at = next;
      way = [way, 0, 1, 2, 3].find((d) => d !== from && net.get(next)[d] !== undefined);
    }
    return list;
  };
  const carOf = (i) => ({
    i,
    engine: blocks[i].k === 'engine',
    list: loadOn(blocks, i, used),
    pose: { dx: 0, dy: 0, dz: 0, turn: 0, tilt: 0 },
    rolled: 0,
    angle: null,
    train: null,
  });
  const start = (list, dir) => {
    const cells = list.map((i) => under.get(i));
    const train = {
      cars: list.map(carOf),
      trail: [...cells].reverse(),
      s: cells.length - 0.5,
      dir,
      wait: 0.3,
      seen: new Set(),
      moving: 0,
      kind: PIECE[blocks[list[0]].k].rides,
    };
    train.cars.forEach((car) => {
      car.train = train;
    });
    trains.push(train);
  };
  for (const [i] of [...under].filter(([j]) => blocks[j].k === 'engine')) {
    if (taken.has(i)) continue;
    taken.add(i);
    const flat = under.get(i),
      list = net.get(flat);
    let nose = blocks[i].r;
    if (list[nose] === undefined && list[(nose + 2) % 4] === undefined) nose = facing(blocks, blocks[i], used) ?? nose;
    const ahead = list[nose] !== undefined ? chain(flat, nose) : [];
    const tail = [(nose + 2) % 4, (nose + 1) % 4, (nose + 3) % 4].find((d) => list[d] !== undefined && above.has(list[d]));
    const behind = tail === undefined ? [] : chain(flat, tail);
    start([...ahead.reverse(), i, ...behind], 1);
  }
  for (const [i] of under) if (PIECE[blocks[i].k].rides !== 'track') start([i], 1);
  // Wagons nobody is pulling wait on the track until a train comes along.
  const parked = [...under.keys()].filter((i) => PIECE[blocks[i].k].rides === 'track' && !taken.has(i)).map(carOf);
  parked.forEach((car) => {
    const { k, r } = formOf(blocks, under.get(car.i), used);
    if (k !== 'track.slope') return;
    const same = r === blocks[car.i].r;
    Object.assign(car.pose, { dy: 0.5, tilt: same ? Math.PI / 4 : r === (blocks[car.i].r + 2) % 4 ? -Math.PI / 4 : 0 });
  });
  const waitingAt = (cell) => parked.find((car) => !car.train && under.get(car.i) === cell);
  function pickUp(train, car) {
    car.train = train;
    train.cars.unshift(car);
    train.s += 1;
    train.next = undefined;
    train.wait = 0.4;
    onCouple?.();
  }

  const cellsOf = (train) => {
    const cells = new Set(train.cars.map((_, n) => train.trail[Math.floor(train.s - n)]));
    if (train.next && train.s % 1 > 0.5) cells.add(train.trail[Math.floor(train.s) + 1]);
    return cells;
  };
  const busy = (cell, me) => trains.some((other) => other !== me && cellsOf(other).has(cell));

  // How many squares it is from this one to every other one on the same line.
  function farFrom(flat) {
    const far = new Map([[flat, 0]]);
    for (const at of far.keys())
      for (const next of net.get(at)) if (next !== undefined && !far.has(next)) far.set(next, far.get(at) + 1);
    return far;
  }

  // Straight on if it can, and now and then a turning.
  function wayOn(train, at) {
    const list = net.get(at),
      j = Math.floor(train.s);
    const before = train.trail[j - 1];
    const from =
      before === undefined ? (blocks[train.cars[0].i].r + (train.dir > 0 ? 2 : 0)) % 4 : wayOf(blocks[at], blocks[before]);
    const ways = [0, 1, 2, 3].filter((d) => d !== from && list[d] !== undefined);
    if (!ways.length) return before === undefined ? list[from] : undefined;
    const straight = (from + 2) % 4;
    // Somebody is waiting for it: the shortest way there.
    if (train.call?.has(at)) return list[ways.reduce((a, d) => (train.call.get(list[d]) < train.call.get(list[a]) ? d : a))];
    const stay = train.kind === 'water' ? 0.8 : 0.6;
    if (ways.includes(straight) && (ways.length === 1 || random() < stay)) return list[straight];
    const turns = ways.filter((d) => d !== straight);
    return list[
      (turns.length ? turns : ways)[Math.floor(random() * (turns.length || ways.length)) % (turns.length || ways.length)]
    ];
  }

  // Back the way it came: the last wagon leads.
  function reverse(train) {
    const j = Math.floor(train.s),
      n = train.cars.length;
    const trail = [];
    if (train.next) trail.push(train.trail[j + 1]);
    for (let k = 0; k < n; k += 1) trail.push(train.trail[j - k]);
    const past = train.trail[j - n];
    train.trail = trail;
    train.s = trail.length - 0.5;
    train.cars.reverse();
    if (n > 1 || train.kind === 'track') train.dir *= -1;
    // The way out is the way it came in.
    train.next = past !== undefined;
    if (train.next) trail.push(past);
    train.seen.clear();
  }

  // Where along the trail, as a point and the way it points.
  function spot(train, u) {
    const j = clamp(Math.floor(u), 0, train.trail.length - 1),
      t = u - j;
    const here = blocks[train.trail[j]],
      prev = blocks[train.trail[j - 1]],
      next = blocks[train.trail[j + 1]];
    let out = next ? wayOf(here, next) : -1,
      into = prev ? wayOf(here, prev) : -1;
    if (out < 0 && into < 0) into = (blocks[train.cars[0].i].r + (train.dir > 0 ? 2 : 0)) % 4;
    if (out < 0) out = (into + 2) % 4;
    if (into < 0) into = (out + 2) % 4;
    const edge = (d, other) => [
      here.x + 0.5 + WAYS[d][0] / 2,
      other ? Math.max(here.y, other.y) : here.y,
      here.z + 0.5 + WAYS[d][1] / 2,
    ];
    const a = edge(into, prev),
      c = edge(out, next),
      mid = [here.x + 0.5, (a[1] + c[1]) / 2, here.z + 0.5];
    const at = [0, 1, 2].map((n) => (1 - t) * (1 - t) * a[n] + 2 * t * (1 - t) * mid[n] + t * t * c[n]);
    const go = [0, 1, 2].map((n) => 2 * (1 - t) * (mid[n] - a[n]) + 2 * t * (c[n] - mid[n]));
    return { at, angle: Math.atan2(go[2], go[0]), climb: Math.atan2(go[1], Math.hypot(go[0], go[2]) || 1) };
  }

  let clock = 0;
  function step(dt) {
    clock += dt;
    const settled = Math.min(1, clock / 0.5);
    for (const train of trains) {
      let go = SPEED[train.kind] * dt;
      const before = train.s,
        pulled = train.cars.length;
      if (train.wait > 0) {
        train.wait -= dt;
        go = 0;
      }
      while (go > 0) {
        const j = Math.floor(train.s),
          middle = j + 0.5;
        if (train.next === undefined || train.next === false) {
          const on = wayOn(train, train.trail[j]);
          train.next = on !== undefined;
          if (train.next) train.trail[j + 1] = on;
        }
        if (train.s < middle - 1e-6) {
          const part = Math.min(go, middle - train.s);
          train.s += part;
          go -= part;
          continue;
        }
        // In the middle of a square: a station, a red light, or something in the way?
        const cell = train.trail[j];
        train.here = false;
        if (train.s < middle + 1e-6) {
          if (train.parked || train.call?.get(cell) === 0) {
            train.held = undefined;
            train.here = true;
            train.wait = HELD;
            break;
          }
          if (stations.has(cell) && !train.seen.has(cell)) {
            train.seen.add(cell);
            train.wait = 1.7;
            onStation?.();
            break;
          }
          train.held = undefined;
          // It stops one square before a red light, where the light can be seen.
          if (train.next && closed(train.trail[j + 1])) {
            train.held = train.trail[j + 1];
            train.wait = 0.2;
            break;
          }
          if (!train.next) {
            train.wait = 0.5;
            reverse(train);
            break;
          }
          const found = train.kind === 'track' && waitingAt(train.trail[j + 1]);
          if (found) {
            pickUp(train, found);
            break;
          }
          if (busy(train.trail[j + 1], train)) {
            train.stuck = (train.stuck ?? 0) + 1;
            train.wait = 0.25;
            if (train.stuck > 5) {
              train.stuck = 0;
              reverse(train);
            }
            break;
          }
        }
        train.stuck = 0;
        const part = Math.min(go, j + 1 - train.s);
        train.s += part;
        go -= part;
        if (train.s >= j + 1 - 1e-6) {
          train.s = j + 1;
          train.next = undefined;
          if (stations.size && !stations.has(train.trail[j + 1])) train.seen.clear();
          // Forget the squares far behind.
          const spare = j + 1 - train.cars.length - 1;
          if (spare > 0) {
            train.trail.splice(0, spare);
            train.s -= spare;
          }
        }
      }
      const speed = Math.abs(train.s - before - (train.cars.length - pulled));
      train.moving += ((speed > 0 ? 1 : 0) - train.moving) * Math.min(1, dt * 6);
      train.cars.forEach((car, n) => {
        const { at, angle, climb } = spot(train, train.s - n);
        const b = blocks[car.i];
        // A wagon may be put down either way round, and stays that way.
        const along = angle + (train.dir > 0 ? 0 : Math.PI);
        if (car.flip === undefined) {
          const other = Math.abs(angleBetween(along, (b.r * Math.PI) / 2)) > 2;
          car.flip = other && train.kind === 'track' && b.k !== 'engine' ? Math.PI : 0;
        }
        const want = along + car.flip;
        // Cars and boats swing round on the spot; trains are held by the rails.
        if (car.angle === null) car.angle = want;
        car.angle += angleBetween(want, car.angle) * (train.kind === 'track' ? 1 : Math.min(1, dt * 7));
        const turn = angleBetween(-car.angle, (-b.r * Math.PI) / 2);
        const bob = train.kind === 'water' ? Math.sin(clock * 2 + car.i) * 0.03 : 0;
        Object.assign(car.pose, {
          dx: (at[0] - b.x - 0.5) * settled,
          dy: at[1] - b.y + bob,
          dz: (at[2] - b.z - 0.5) * settled,
          turn: turn * settled,
          tilt: climb * train.dir * (car.flip ? -1 : 1) * settled,
        });
        car.rolled -= speed * 7 * train.dir;
      });
    }
  }
  const canGo = (train) => train.cars.some((car) => net.get(under.get(car.i)).some((j) => j !== undefined));
  return {
    trains,
    parked,
    step,
    canGo,
    farFrom,
    onNet: (i) => under.has(i),
    flatOf: (train) => train.trail[Math.floor(train.s)],
    // Asks it to come to this square and wait there, until it is let go.
    call(train, flat) {
      train.call = farFrom(flat);
      train.wait = Math.min(train.wait, HELD);
    },
    isHeld: (train) => Boolean(train.here && train.call?.get(train.trail[Math.floor(train.s)]) === 0),
    release(train) {
      train.call = undefined;
    },
  };
}
