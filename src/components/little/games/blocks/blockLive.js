// "Go!": everything on the board comes alive. Trains, cars and boats travel, rockets fly,
// friends walk about, and buttons, doors, lamps and lights can be pressed.
import { PIECE, PIECES } from './blockCatalog.js';
import { createFolk } from './blockFolk.js';
import { axleOf, extent, fly, flyRadius, guided, hoverer, noseOf, wanderer } from './blockLife.js';
import { groups } from './blockLogic.js';
import { createMachine } from './blockMachine.js';
import { createOutline } from './blockOutline.js';
import { createPower } from './blockPower.js';
import { createRides, loadOn } from './blockRides.js';
import { WAYS } from './blockTracks.js';

const FLIGHT = 9; // seconds
const ROUND = 0.7; // how fast a turner goes round
const START = 1.7; // with friends about, everything waits this long, so that they can get in
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Where the driver's eyes are: along the ride, and above the ground.
const SEATS = {
  engine: [-0.42, 1.36],
  car: [-0.3, 1.15],
  bus: [0, 1.25],
  bike: [0.1, 1.25],
  lorry: [0.1, 1.2],
  boat: [-0.35, 1.2],
  rover: [0.1, 1.25],
  sledge: [0.1, 1.15],
};
const SPEEDS = { mill: 1.1, ufo: 3 };
export const PRESSABLE = new Set(['switch', 'sensor', ...PIECES.filter((p) => p.works && p.works !== 'jet').map((p) => p.id)]);
export const RIDEABLE = new Set(['ride', 'drive', 'sail', 'fly', 'hover']);

const leadOf = (train) => train.cars.find((c) => c.engine) ?? train.cars[0];

export function createLife(blocks, size, { onStation, onCouple, onFolk, onRing, eager, random = Math.random } = {}) {
  const actors = new Map(),
    list = [];
  let clock = 0,
    folk = null,
    his = null; // what the child is riding in himself
  const add = (indexes, act, make, more = {}) => {
    const box = more.box ?? extent(blocks, indexes);
    const group = { act, box, list: indexes, pose: { dx: 0, dy: 0, dz: 0, turn: 0 }, move: make?.(box), ...more };
    indexes.forEach((i) => actors.set(i, group));
    list.push(group);
    return group;
  };

  // What each button works, and how everything that can be worked is now.
  const machine = createMachine(blocks, (i) => state.get(i).on);
  const launch = (i) => {
    const group = actors.get(i);
    if (group?.act === 'fly' && (group.launched === undefined || clock - group.launched > FLIGHT)) group.launched = clock;
  };
  // Where the middle of block i is now, if it can go anywhere at all.
  const placeOf = (i) => {
    const friend = folk.get(i);
    if (friend) return [friend.at.x, friend.at.y + 0.5, friend.at.z];
    const b = blocks[i],
      actor = actors.get(i),
      shift = machine.shiftOf(i),
      { dx, dy, dz } = actor?.pose ?? { dx: 0, dy: 0, dz: 0 };
    if (shift) return [b.x + 0.5 + shift[0] + dx, b.y + 0.5 + shift[1] + dy, b.z + 0.5 + shift[2] + dz];
    return actor || PIECE[b.k].friend ? [b.x + 0.5 + dx, b.y + 0.5 + dy, b.z + 0.5 + dz] : null;
  };
  const movers = blocks.map((_, i) => i).filter((i) => blocks[i].k !== 'sensor' && !PIECE[blocks[i].k].flat);
  const near = (b, far) =>
    movers.some((i) => {
      const at = placeOf(i);
      return at && Math.abs(at[1] - b.y - 0.5) < 1.6 && Math.hypot(at[0] - b.x - 0.5, at[2] - b.z - 0.5) < far;
    });
  const power = createPower(blocks, machine.lead, { near, launch, onRing }),
    { state, links, wired } = power;
  const redBy = (flat) => {
    const f = blocks[flat];
    return blocks.find(
      (b, i) =>
        b.k === 'signal' && state.get(i).on && b.y === f.y && WAYS.some(([dx, dz]) => b.x + dx === f.x && b.z + dz === f.z),
    );
  };
  // A car stops at a red light, and for anyone crossing the road.
  const isRed = (flat) => Boolean(redBy(flat)) || Boolean(folk?.standsOn(blocks[flat].x, blocks[flat].z));

  const rides = createRides(blocks, { closed: isRed, onStation, onCouple, random });
  const onWay = (train) => train.kind !== 'road' || rides.canGo(train);
  for (const car of [...rides.trains.filter(onWay).flatMap((train) => train.cars), ...rides.parked]) {
    const b = blocks[car.i];
    add(car.list, 'ride', null, { car, pose: car.pose, box: { cx: b.x + 0.5, cz: b.z + 0.5, wide: 1, deep: 1, y: b.y, r: b.r } });
  }

  const ground = (skip = []) => {
    const mine = new Set(skip);
    return new Set(blocks.filter((b, i) => b.y === 0 && !PIECE[b.k].friend && !mine.has(i)).map((b) => `${b.x},${b.z}`));
  };
  const feet = blocks.map((b, i) => i).filter((i) => PIECE[blocks[i].k].friend && blocks[i].y === 0);
  const early = () => feet.length > 0 && clock < START;
  if (feet.length)
    rides.trains.forEach((train) => {
      train.wait = START;
    });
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
        waits = indexes.some((i) => blocks[i].k === 'jet' && wired(i));
      rockets += 1;
      const group = add(indexes, 'fly', () => (s) => {
        // Back on the ground it goes again by itself, unless a button or a friend getting in must come first.
        if (!waits && !group.hold && !early() && (group.launched === undefined || s - group.launched >= FLIGHT))
          group.launched = s + (group.launched === undefined ? n * 0.6 : 0);
        const t = group.launched === undefined ? 0 : s - group.launched;
        return t < FLIGHT ? fly(t) : fly(0);
      });
      // Its jets have power from the start.
      if (waits && indexes.some((i) => blocks[i].k === 'jet' && state.get(i).on)) group.launched = 0.6;
    } else if (found.act === 'hover') {
      const n = spinners;
      spinners += 1;
      const group = add(indexes, 'hover', (box) => {
        const to = hoverer(box, size, n);
        return (s, dt) => to(dt, group.hold || early());
      });
    } else if (found.act === 'turn') {
      const { x, z } = blocks[found.on],
        far = Math.max(...indexes.map((i) => Math.max(Math.abs(blocks[i].x - x), Math.abs(blocks[i].z - z)))) * 2 + 1;
      let pace = 0,
        turn = 0;
      const group = add(
        indexes,
        'turn',
        () => (s, dt) => {
          pace += ((group.hold ? 0 : 1) - pace) * Math.min(1, dt * 2.5);
          turn += dt * ROUND * pace;
          return { turn, moving: pace };
        },
        { box: { cx: x + 0.5, cz: z + 0.5, wide: far, deep: far }, on: found.on },
      );
    } else if (found.act === 'sail') add(indexes, 'sail');
    else if (found.act === 'walk')
      add(indexes, 'walk', (box) =>
        wanderer(box, ground(indexes), size, random, blocks[indexes[0]].r, (x, z) => Boolean(folk?.standsOn(x, z, true))),
      );
  }
  // Friends on the ground look after themselves: see blockFolk.js.
  blocks.forEach((b, i) => {
    if (actors.has(i) || !PIECE[b.k].friend || b.y === 0 || machine.shiftOf(i)) return;
    add([i], 'hop', () => (s) => ({ dy: Math.abs(Math.sin(s * 4 + i)) * 0.3, turn: Math.sin(s * 1.3 + i) * 0.8 }));
  });

  // Nothing that can move or be pressed? Then the whole build does a happy little dance.
  if (!list.length && !feet.length && !blocks.some((b) => PRESSABLE.has(b.k))) {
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
    const sailing = group.act === 'sail',
      water = new Set(blocks.filter((b) => b.k === 'water' && !b.y).map((b) => `${b.x},${b.z}`));
    const wet = (x, z) => water.has(`${Math.floor(x)},${Math.floor(z)}`) && !wall.has(`${Math.floor(x)},${Math.floor(z)}`);
    const dry = (x, z) => !wall.has(`${Math.floor(x)},${Math.floor(z)}`) && !water.has(`${Math.floor(x)},${Math.floor(z)}`);
    const wide = Math.min(group.box.wide, group.box.deep) / 2 - 0.2;
    const corners = [
      [-wide, 0],
      [wide, 0],
      [0, -wide],
      [0, wide],
      [0, 0],
    ];
    const middle = (g) => [g.box.cx + g.pose.dx, g.box.cz + g.pose.dz];
    const others = list.filter((g) => g !== group && ['drive', 'ride', 'sail'].includes(g.act));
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
    // It never drives over anyone.
    const beside = Math.max(0.45, wide + 0.4);
    const overSomeone = (x, z) => {
      const gap = folk?.gap(x, z) ?? Infinity;
      return gap < beside && gap < folk.gap(...middle(group));
    };
    const onGround = group.act === 'drive' || sailing;
    const open = sailing ? wet : dry;
    // Something long minds its whole outline, unless it is wedged in a corner for good.
    const outline = createOutline(group.box, {
      open,
      people: () => folk?.folk.filter((f) => f.state !== 'ride' && f.state !== 'hop').map((f) => f.at) ?? [],
    });
    const nowhere = () => false;
    const blocked = onGround
      ? (x, z) => corners.some(([dx, dz]) => !open(x + dx, z + dz)) || inTheWay(x, z) || (!sailing && overSomeone(x, z))
      : undefined;
    group.open = open;
    group.guide = guided(group.box, size, group.pose, {
      blocked,
      outline:
        onGround && Math.max(group.box.wide, group.box.deep) > 1
          ? (...now) => (group.stuck > 4 ? nowhere : outline(...now))
          : undefined,
      high: onGround ? 0 : 3,
      speed: sailing ? 2.4 : onGround ? 3.8 : 4.6,
      bump: sailing ? 0 : 0.05,
    });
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
      const gx = edge + random() * (size - 2 * edge),
        gz = edge + random() * (size - 2 * edge);
      if (Math.hypot(gx - x, gz - z) < 2.5 || !group.open(gx, gz)) continue;
      guide.hurry(false);
      guide.to(gx, gz);
      return;
    }
  }
  // Nowhere to go at all: it rocks on the spot, so he can see that it is trying.
  const rock = (i) => ({ dy: Math.abs(Math.sin(clock * 5 + i)) * 0.14, turn: Math.sin(clock * 2.5 + i) * 0.16 });

  const life = {
    groups: list,
    actors,
    get clock() {
      return clock;
    },
    acts: [...new Set(list.map((g) => g.act)), ...(machine.runs ? ['machine'] : [])],

    step(dt) {
      clock += dt;
      rides.step(dt);
      for (const group of list) {
        if (group.act === 'ride') {
          if (group.car.train && !life.goes(group)) Object.assign(group.pose, rock(group.car.i));
          continue;
        }
        if ((group.act === 'drive' || group.act === 'sail') && !group.hold && !early()) roam(group, dt);
        if (group.guide) {
          Object.assign(group.pose, group.guide.step(dt, clock));
          group.rolled = (group.rolled ?? 0) - dt * 9 * group.pose.moving;
          if (group.act === 'sail') group.pose.dy += Math.sin(clock * 2 + group.list[0]) * 0.05;
          if (group.stuck > 1) group.pose.dy += rock(group.list[0]).dy;
        } else if (group.move) Object.assign(group.pose, group.move(clock, dt));
      }
      folk.step(dt);
      machine.step(dt);
      power.step(dt);
    },

    armsOn: (i) => machine.on[i],
    // Everywhere that something can come to, so that it stays in the picture: a tall one that goes about can be at any
    // edge of the board.
    reach() {
      const tops = list
          .filter((g) => ['drive', 'walk', 'sail'].includes(g.act))
          .map((g) => Math.max(...g.list.map((i) => blocks[i].y + (PIECE[blocks[i].k].tall ?? 1)))),
        y = Math.max(0, ...tops) - 1;
      if (y < 2) return machine.reach();
      const corners = [0.5, size - 1.5].flatMap((x) => [0.5, size - 1.5].map((z) => ({ k: 'block', x, y, z })));
      return [...machine.reach(), ...corners];
    },
    shiftOf: machine.shiftOf,
    // What he works by touching block i: itself, or the hinge or motor that moves it.
    handle(i) {
      if (blocks[i].k === 'switch' || blocks[i].k === 'sensor') return i;
      const arm = machine.armOf(i),
        works = arm
          ? (arm.motor ?? arm.hinges?.[0])
          : machine.lead(i) !== i
            ? machine.lead(i)
            : PRESSABLE.has(blocks[i].k)
              ? i
              : undefined;
      // In a circuit, its button does it.
      return works === undefined ? undefined : (power.gateOf(works) ?? works);
    },
    // Presses a button, a door, a lamp or a light. Returns everything it worked.
    press(touched) {
      const i = life.handle(touched);
      if (i === undefined) return null;
      const { k } = blocks[i],
        flowed = power.press(i);
      if (flowed) return { kind: k, list: flowed };
      const me = state.get(i),
        done = k === 'switch' ? links.get(i) : [i];
      if (k === 'switch') {
        me.on = !me.on;
      }
      for (const j of done) {
        const one = state.get(j);
        one.touched = true;
        if (['jet', 'pop'].includes(PIECE[blocks[j].k].works)) power.begin(j);
        else if (PIECE[blocks[j].k].works === 'lamp' && k !== 'switch') one.on = !(one.lamp ?? wired(j) === false);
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
      const friend = folk.get(i);
      if (friend) return { at: friend.at, wave: Math.sin(clock * (friend.state === 'picked' ? 12 : 6) + i) * 0.4 };
      if (b.k === 'swing') return { ...(actor ? { pose: actor.pose, box: actor.box } : {}), swing: folk.swing(i) };
      const arms = machine.on[i],
        cog = machine.turnOf(i),
        shift = machine.shiftOf(i);
      if (
        !actor &&
        !one &&
        !shift &&
        !arms.length &&
        cog === undefined &&
        !power.inCircuit(i) &&
        !PIECE[b.k].loose &&
        !PIECE[b.k].limb &&
        b.k !== 'tv' &&
        b.k !== 'prop'
      )
        return null;
      const out = actor ? { pose: actor.pose, box: actor.box } : {};
      if (arms.length) out.arms = arms;
      if (shift) out.shift = shift;
      if (power.inCircuit(i)) out.live = power.isLive(i);
      if (cog !== undefined) out.cog = cog;
      if (actor?.act === 'drive' && PIECE[b.k].rolls) out.quarter = axleOf(actor.box);
      if (actor?.act === 'ride') {
        out.roll = actor.car.rolled;
        if (b.k === 'engine') out.puff = (actor.car.train?.moving ?? 0) > 0.3 ? clock + 0.01 : 0;
      } else if (actor?.act === 'drive' && (PIECE[b.k].rolls || PIECE[b.k].rides || PIECE[b.k].limb))
        out.roll = actor.guide ? (actor.rolled ?? 0) : -clock * 7;
      const { works } = PIECE[b.k];
      out.time = clock + 0.01;
      if (works === 'door') out.door = one.amount * 1.5;
      else if (works === 'pop') out.pop = power.popOf(i);
      else if (works === 'lamp') out.lit = one.touched ? one.on : undefined;
      else if (works === 'pulley') out.rope = machine.ropeOf(i);
      else if (works === 'belt') out.run = machine.runOf(i);
      else if (b.k === 'sensor') out.sees = one.on;
      else if (b.k === 'signal') out.red = one.on;
      else if (b.k === 'switch') out.press = Math.max(one.amount, one.pushed ?? 0);
      else if (b.k === 'tv') out.screen = clock + 0.01;
      else if (b.k === 'campfire') out.flicker = clock + 0.01;
      else if (PIECE[b.k].friend) out.wave = Math.sin(clock * 6 + i) * 0.4;
      else if (b.k === 'flag' || b.k === 'jolly') out.wave = Math.sin(clock * 3 + i) * 0.16;
      else if (PIECE[b.k].shelf === 'land' || b.k === 'xmas') out.sway = Math.sin(clock * 2 + i) * 0.05;
      out.round = list.find((g) => g.act === 'turn' && g.on === i)?.pose.turn ?? clock * (SPEEDS[b.k] ?? ROUND);
      if (PIECE[b.k].limb) out.stride = actor?.act === 'drive' ? (actor.pose.moving ?? 0) : 0;
      if (b.k === 'prop') out.spin = clock * (actor?.act === 'hover' ? 16 : 5);
      if (actor?.act === 'fly' && b.k === 'jet' && actor.pose.flame) out.flame = clock + 0.01;
      return out;
    },

    goes: (g) => g.act !== 'ride' || Boolean(g.car.train && rides.canGo(g.car.train)),

    // Things he can get into: the front of each train, every car, boat, rocket and spinner.
    vehicles() {
      return list.filter((g) => RIDEABLE.has(g.act) && (g.act !== 'ride' || (life.goes(g) && g.car.i === leadOf(g.car.train).i)));
    },

    // Who he is steering or riding in himself.
    take(group) {
      his = group ?? null;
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
        const [along, up] =
          front !== group.car || front.list.length > 1 || folk.rides(group) ? [0.5, 1.15] : (SEATS[b.k] ?? [0, 1.2]);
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
      const [along, up] = group.kind ? (group.list.length > 1 || folk.rides(group) ? [0.5, 1.15] : SEATS[group.kind]) : front;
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
      const inside = (v) => (group.act === 'drive' || group.act === 'sail' ? clamp(v, edge, size - edge) : v);
      group.sent = clock + 7; // it stays a while where he sent it
      group.stuck = 0;
      guide.hurry(true);
      guide.to(inside(gx), inside(gz));
      return [inside(gx), inside(gz)];
    },
    far: flyRadius(size),
  };
  folk = createFolk(blocks, size, {
    random,
    on: onFolk,
    eager,
    life: {
      groups: list,
      rides,
      wheelOf,
      goes: life.goes,
      // His own hands are on it: he is inside, or has just sent it somewhere.
      mine: (g) => g === his || (g.sent ?? 0) > clock,
      press: life.press,
      openDoor(i) {
        if (actors.has(i)) return;
        state.get(i).on = true;
      },
    },
  });
  life.folk = folk;
  if (feet.length) life.acts.push('walk');
  return life;
}
