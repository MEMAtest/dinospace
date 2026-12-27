// "Go!": everything on the board comes alive. Trains, cars and boats travel, rockets fly,
// friends walk about, and buttons, doors, lamps and lights can be pressed.
import { PIECE } from './blockCatalog.js';
import { extent, fly, flyRadius, guided, hover, noseOf, wanderer } from './blockLife.js';
import { groups } from './blockLogic.js';
import { createRides, loadOn } from './blockRides.js';
import { wires } from './blockSwitch.js';
import { WAYS } from './blockTracks.js';

const FLIGHT = 9; // seconds
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Where the driver's eyes are: along the ride, and above the ground.
const SEATS = { engine: [-0.42, 1.36], car: [-0.3, 1.15], bus: [0, 1.25], lorry: [0.1, 1.2], boat: [-0.35, 1.2] };
export const PRESSABLE = new Set(['switch', 'door', 'lamp', 'signal']);
export const RIDEABLE = new Set(['ride', 'drive', 'fly', 'hover']);

const leadOf = (train) => train.cars.find((c) => c.engine) ?? train.cars[0];

export function createLife(blocks, size, { onStation, onCouple } = {}) {
  const actors = new Map(),
    list = [];
  const add = (indexes, act, make, more = {}) => {
    const box = more.box ?? extent(blocks, indexes);
    const group = { act, box, list: indexes, pose: { dx: 0, dy: 0, dz: 0, turn: 0 }, move: make?.(box), ...more };
    indexes.forEach((i) => actors.set(i, group));
    list.push(group);
    return group;
  };

  // What each button works, and how everything that can be worked is now.
  const links = wires(blocks);
  const wired = new Set([...links.values()].flat());
  const state = new Map();
  blocks.forEach((b, i) => {
    if (b.k === 'switch' || PIECE[b.k].works)
      state.set(i, { on: b.k === 'door' && !wired.has(i), amount: 0, touched: wired.has(i) });
  });
  const redBy = (flat) => {
    const f = blocks[flat];
    return blocks.find(
      (b, i) =>
        b.k === 'signal' && state.get(i).on && b.y === f.y && WAYS.some(([dx, dz]) => b.x + dx === f.x && b.z + dz === f.z),
    );
  };
  const isRed = (flat) => Boolean(redBy(flat));

  const rides = createRides(blocks, { closed: isRed, onStation, onCouple });
  const onWay = (train) => train.kind !== 'road' || rides.canGo(train);
  for (const car of [...rides.trains.filter(onWay).flatMap((train) => train.cars), ...rides.parked]) {
    const b = blocks[car.i];
    add(car.list, 'ride', null, { car, pose: car.pose, box: { cx: b.x + 0.5, cz: b.z + 0.5, wide: 1, deep: 1, y: b.y, r: b.r } });
  }

  const ground = (skip = []) => {
    const mine = new Set(skip);
    return new Set(blocks.filter((b, i) => b.y === 0 && !PIECE[b.k].friend && !mine.has(i)).map((b) => `${b.x},${b.z}`));
  };
  let rockets = 0,
    spinners = 0;
  // A car with no road, or with only one square of it, drives about on the board.
  blocks.forEach((b, i) => {
    if (PIECE[b.k].rides !== 'road' || b.y > 0 || actors.has(i)) return;
    add(loadOn(blocks, i), 'drive', null, { box: { cx: b.x + 0.5, cz: b.z + 0.5, wide: 1, deep: 1, r: b.r }, kind: b.k });
  });
  for (const found of groups(blocks)) {
    const indexes = found.list.filter((i) => !actors.has(i));
    if (!indexes.length) continue;
    if (found.act === 'drive') {
      add(indexes, 'drive');
    } else if (found.act === 'fly') {
      const n = rockets,
        waits = indexes.some((i) => blocks[i].k === 'jet' && wired.has(i));
      rockets += 1;
      const group = add(indexes, 'fly', () => (s) => {
        if (!waits) return fly(s, n);
        const t = group.launched === undefined ? 0 : s - group.launched;
        return t < FLIGHT ? fly(t) : fly(0);
      });
    } else if (found.act === 'hover') {
      const n = spinners;
      spinners += 1;
      add(indexes, 'hover', (box) => (s) => hover(s, box, size, n));
    } else if (found.act === 'walk')
      add(indexes, 'walk', (box) => wanderer(box, ground(indexes), size, Math.random, blocks[indexes[0]].r));
  }
  blocks.forEach((b, i) => {
    if (actors.has(i) || !PIECE[b.k].friend) return;
    if (b.y === 0) add([i], 'walk', (box) => wanderer(box, ground(), size, Math.random, b.r));
    else add([i], 'hop', () => (s) => ({ dy: Math.abs(Math.sin(s * 4 + i)) * 0.3, turn: Math.sin(s * 1.3 + i) * 0.8 }));
  });

  // Nothing that can move or be pressed? Then the whole build does a happy little dance.
  if (!list.length && !blocks.some((b) => PRESSABLE.has(b.k))) {
    const all = blocks.map((_, i) => i);
    add(all, 'dance', () => (s) => ({ dy: Math.abs(Math.sin(s * 5)) * 0.35, turn: Math.sin(s * 2.5) * 0.12 }));
  }

  // Steering for one built car, plane or helicopter, round whatever stands in its way.
  function wheelOf(group) {
    if (group.guide) return group.guide;
    const mine = new Set(group.list),
      wall = new Set();
    blocks.forEach((b, i) => {
      if (!mine.has(i) && !PIECE[b.k].friend && !PIECE[b.k].flat && !actors.has(i) && b.y <= 1) wall.add(`${b.x},${b.z}`);
    });
    const wide = Math.min(group.box.wide, group.box.deep) / 2 - 0.2;
    const corners = [
      [-wide, 0],
      [wide, 0],
      [0, -wide],
      [0, wide],
      [0, 0],
    ];
    const middle = (g) => [g.box.cx + g.pose.dx, g.box.cz + g.pose.dz];
    const others = list.filter((g) => g !== group && (g.act === 'drive' || g.act === 'ride'));
    const inTheWay = (x, z) =>
      others.some((g) => {
        const [ox, oz] = middle(g),
          [mx, mz] = middle(group);
        const next = Math.hypot(ox - x, oz - z);
        return (
          next < (Math.max(g.box.wide, g.box.deep) + Math.max(group.box.wide, group.box.deep)) / 2 &&
          next < Math.hypot(ox - mx, oz - mz)
        );
      });
    const onGround = group.act === 'drive';
    const blocked = onGround
      ? (x, z) => corners.some(([dx, dz]) => wall.has(`${Math.floor(x + dx)},${Math.floor(z + dz)}`)) || inTheWay(x, z)
      : undefined;
    group.wall = wall;
    group.guide = guided(group.box, size, group.pose, { blocked, high: onGround ? 0 : 3, speed: onGround ? 3.8 : 4.6 });
    return group.guide;
  }
  const margin = (group) => Math.min(size / 2, Math.max(group.box.wide, group.box.deep) / 2);
  // Left to itself, a car drives from one free place on the board to another.
  function roam(group, dt) {
    const guide = wheelOf(group);
    group.still = group.pose.moving > 0.15 ? 0 : (group.still ?? 1) + dt;
    if (group.still < 0.7 || clock < (group.sent ?? 0)) return;
    group.still = 0;
    const { x, z } = guide.at(),
      edge = margin(group);
    group.stuck = group.from && Math.hypot(group.from.x - x, group.from.z - z) < 0.3 ? (group.stuck ?? 0) + 1 : 0;
    group.from = { x, z };
    for (let i = 0; i < 20; i += 1) {
      const gx = edge + Math.random() * (size - 2 * edge),
        gz = edge + Math.random() * (size - 2 * edge);
      if (Math.hypot(gx - x, gz - z) < 2.5 || group.wall.has(`${Math.floor(gx)},${Math.floor(gz)}`)) continue;
      guide.hurry(false);
      guide.to(gx, gz);
      return;
    }
  }
  // Nowhere to go at all: it rocks on the spot, so he can see that it is trying.
  const rock = (i) => ({ dy: Math.abs(Math.sin(clock * 5 + i)) * 0.14, turn: Math.sin(clock * 2.5 + i) * 0.16 });

  let clock = 0;
  const life = {
    groups: list,
    actors,
    get clock() {
      return clock;
    },
    acts: [...new Set(list.map((g) => g.act))],

    step(dt) {
      clock += dt;
      rides.step(dt);
      for (const group of list) {
        if (group.act === 'ride') {
          if (group.car.train && !life.goes(group)) Object.assign(group.pose, rock(group.car.i));
          continue;
        }
        if (group.act === 'drive') roam(group, dt);
        if (group.guide) {
          Object.assign(group.pose, group.guide.step(dt, clock));
          group.rolled = (group.rolled ?? 0) - dt * 9 * group.pose.moving;
          if (group.stuck > 1) group.pose.dy += rock(group.list[0]).dy;
        } else if (group.move) Object.assign(group.pose, group.move(clock));
      }
      for (const one of state.values()) {
        one.amount += (Number(one.on) - one.amount) * Math.min(1, dt * 7);
        if (one.pushed) one.pushed = Math.max(0, one.pushed - dt * 3);
      }
    },

    // Presses a button, a door, a lamp or a light. Returns everything it worked.
    press(i) {
      const { k } = blocks[i];
      if (!PRESSABLE.has(k)) return null;
      const me = state.get(i),
        done = k === 'switch' ? links.get(i) : [i];
      if (k === 'switch') {
        me.on = !me.on;
        me.pushed = 1;
      }
      for (const j of done) {
        const one = state.get(j);
        one.touched = true;
        if (blocks[j].k === 'jet') {
          const group = actors.get(j);
          if (group?.act === 'fly' && (group.launched === undefined || clock - group.launched > FLIGHT)) group.launched = clock;
        } else if (blocks[j].k === 'lamp' && k !== 'switch') one.on = !(one.lamp ?? wired.has(j) === false);
        else one.on = !one.on;
        one.lamp = one.on;
      }
      return { kind: k, list: done };
    },

    // How block i is moving now.
    motion(i) {
      const b = blocks[i],
        actor = actors.get(i),
        one = state.get(i);
      if (!actor && !one && !PIECE[b.k].loose && b.k !== 'tv' && b.k !== 'prop') return null;
      const out = actor ? { pose: actor.pose, box: actor.box } : {};
      if (actor?.act === 'drive' && b.k === 'wheel') out.quarter = actor.box.deep > actor.box.wide ? 1 : 0;
      if (actor?.act === 'ride') {
        out.roll = actor.car.rolled;
        if (b.k === 'engine') out.puff = (actor.car.train?.moving ?? 0) > 0.3 ? clock + 0.01 : 0;
      } else if (actor?.act === 'drive' && (b.k === 'wheel' || PIECE[b.k].rides))
        out.roll = actor.guide ? (actor.rolled ?? 0) : -clock * 7;
      if (b.k === 'door') out.door = one.amount * 1.5;
      else if (b.k === 'lamp') out.lit = one.touched ? one.on : undefined;
      else if (b.k === 'signal') out.red = one.on;
      else if (b.k === 'switch') out.press = Math.max(one.amount, one.pushed ?? 0);
      else if (b.k === 'tv') out.screen = clock + 0.01;
      else if (b.k === 'campfire') out.flicker = clock + 0.01;
      else if (PIECE[b.k].friend) out.wave = Math.sin(clock * 6 + i) * 0.4;
      else if (b.k === 'flag') out.wave = Math.sin(clock * 3 + i) * 0.16;
      else if (PIECE[b.k].shelf === 'land') out.sway = Math.sin(clock * 2 + i) * 0.05;
      if (b.k === 'prop') out.spin = clock * (actor?.act === 'hover' ? 16 : 5);
      if (actor?.act === 'fly' && b.k === 'jet' && actor.pose.flame) out.flame = clock + 0.01;
      return out;
    },

    goes: (g) => g.act !== 'ride' || Boolean(g.car.train && rides.canGo(g.car.train)),

    // Things he can get into: the front of each train, every car, boat, rocket and spinner.
    vehicles() {
      return list.filter((g) => RIDEABLE.has(g.act) && (g.act !== 'ride' || (life.goes(g) && g.car.i === leadOf(g.car.train).i)));
    },

    // The driver's seat: where his eyes are, and which way he looks (as an angle from +x to +z).
    seat(group) {
      const { box, pose } = group;
      if (group.act === 'ride') {
        // With wagons pushed in front, he moves up to the first of them.
        const { train } = group.car,
          front = train.dir > 0 ? train.cars[0] : group.car,
          b = blocks[front.i];
        const angle = front.angle === null ? (b.r * Math.PI) / 2 : front.angle - (front.flip ?? 0);
        // With something piled on top, he sits at the very front of it.
        const [along, up] = front !== group.car || front.list.length > 1 ? [0.5, 1.15] : (SEATS[b.k] ?? [0, 1.2]);
        // Held at a red light, he looks across at it.
        const light = train.held === undefined ? undefined : redBy(train.held);
        const at = light && Math.atan2(light.z - b.z - front.pose.dz, light.x - b.x - front.pose.dx);
        const glance = light ? Math.atan2(Math.sin(at - angle), Math.cos(at - angle)) * 0.7 : 0;
        return {
          x: b.x + 0.5 + front.pose.dx + Math.cos(angle) * along,
          y: b.y + front.pose.dy + up,
          z: b.z + 0.5 + front.pose.dz + Math.sin(angle) * along,
          angle: angle + glance,
        };
      }
      const angle = -(pose.turn - noseOf(box));
      // In what he built, he sits right at the front, so nothing is in the way.
      const top = Math.max(...group.list.map((i) => blocks[i].y + (PIECE[blocks[i].k].tall ?? 1))),
        low = Math.min(...group.list.map((i) => blocks[i].y));
      const front = [Math.max(box.wide, box.deep) / 2 + 0.15, low + Math.max(1, (top - low) * 0.6)];
      const [along, up] = group.kind ? (group.list.length > 1 ? [0.5, 1.15] : SEATS[group.kind]) : front;
      return {
        x: box.cx + pose.dx + Math.cos(angle) * along,
        y: up + pose.dy,
        z: box.cz + pose.dz + Math.sin(angle) * along,
        angle,
      };
    },

    // Sends a built car or plane to a place on the ground.
    lead(group, gx, gz) {
      const guide = wheelOf(group),
        edge = margin(group);
      const inside = (v) => (group.act === 'drive' ? clamp(v, edge, size - edge) : v);
      group.sent = clock + 7; // it stays a while where he sent it
      group.stuck = 0;
      guide.hurry(true);
      guide.to(inside(gx), inside(gz));
      return [inside(gx), inside(gz)];
    },
    far: flyRadius(size),
  };
  return life;
}
