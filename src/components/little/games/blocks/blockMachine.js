// Moving parts. A hinge lifts whatever hangs on its front, a pulley whatever stands under it, a motor turns whatever is in front of it, and gears, axles
// and propellers pass the turning on. Pure: what hangs on what, and where it all is after a while.
import { beltsOf, carriedOn, PACE } from './blockBelts.js';
import { PIECE } from './blockCatalog.js';
import { key, occupied, SIX, tall, touching } from './blockLogic.js';
import { hoist } from './blockPulley.js';

export const OPEN = 1.25; // how far a hinge opens: about 70 degrees
export const PIN = 0.2; // where the pin of a hinge is, from its middle to its front
const AHEAD = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const MOST_STUCK = 24; // more than this is a house, not something that turns
const ROCKS = 0.09;
const UNTURNED = new Set(['motor', 'hinge', 'pulley', 'belt', 'battery']); // a motor does not swing these round
const SPIN = 1.5; // how fast a motor turns
const glued = ({ k }) => !PIECE[k].friend && !PIECE[k].loose && !PIECE[k].flat;
const passes = (b) => Boolean(b && PIECE[b.k].axle);
const ahead = (b, n = 1) => [b.x + AHEAD[b.r % 4][0] * n, b.y, b.z + AHEAD[b.r % 4][1] * n];
// Shafts run along x (0) or along z (1). Turning is counted round +x or +z, so a piece that looks back turns the other way.
const runs = (b) => b.r % 2;
const side = (b) => (b.r % 4 < 2 ? 1 : -1);
// Two gears that touch must not have their teeth in the same place.
export const halfTooth = (b) => (((b.y + (runs(b) ? b.x : b.z)) % 2) + 2) % 2 === 1;

export function machineOf(blocks) {
  const used = occupied(blocks),
    at = (x, y, z) => used.get(key(x, y, z));
  // It has solid blocks under it all the way down.
  const stands = (b) => {
    for (let y = b.y - 1; y >= 0; y -= 1) {
      const under = blocks[at(b.x, y, b.z)];
      if (!under || !glued(under)) return false;
    }
    return true;
  };
  const loaded = (b) => {
    const [one, two] = [1, 2].map((n) => blocks[at(b.x, b.y + tall(b.k) - 1 + n, b.z)]);
    return Boolean(one && two && glued(one) && glued(two));
  };
  // One thing that stands there can be rocked a little; a wall or a house cannot.
  const slim = (list) => list.length <= MOST_STUCK && list.filter((j) => blocks[j].y === 0).length <= 1;
  // With everybody and everything that stands on top.
  function withRiders(list) {
    const all = new Set(list);
    blocks
      .map((b, j) => [b, j])
      .filter(([b]) => PIECE[b.k].friend || (PIECE[b.k].loose && !PIECE[b.k].flat))
      .sort(([a], [b]) => a.y - b.y)
      .forEach(([b, j]) => all.has(at(b.x, b.y - 1, b.z)) && all.add(j));
    return [...all];
  }
  // Everything in front of block i that hangs on it, and what stands on top of that. A tower stays where it is.
  function hangingOn(i) {
    const me = blocks[i],
      [dx, dz] = AHEAD[me.r % 4],
      first = at(...ahead(me));
    const before = (b) => (b.x - me.x) * dx + (b.z - me.z) * dz >= 1;
    const fixed = (b) => (me.y === 0 ? b.y === 0 && loaded(b) : stands(b));
    const may = (b) => glued(b) && before(b) && !fixed(b);
    if (first === undefined || !glued(blocks[first])) return null;
    if (may(blocks[first])) return { first, list: withRiders(touching(blocks, first, may, used)), stuck: false };
    // It stands on the ground: the hinge tries, and it only rocks.
    const list = touching(blocks, first, (b) => glued(b) && before(b) && b.k !== 'hinge', used);
    return slim(list) ? { first, list: withRiders(list), stuck: true } : null;
  }

  const arms = [];
  blocks.forEach((b, i) => {
    if (b.k !== 'hinge') return;
    const found = hangingOn(i);
    if (!found) return;
    const { first, list, stuck } = found;
    // Hinges side by side lift the same thing together.
    const twin = arms.find(
      (arm) =>
        arm.r === b.r % 4 && arm.y === b.y && arm.stuck === stuck && arm.list.includes(first) && arm.list.length === list.length,
    );
    if (twin) twin.hinges.push(i);
    else arms.push({ kind: 'hinge', hinges: [i], first, list, stuck, r: b.r % 4, y: b.y, x: b.x, z: b.z });
  });
  // Two hinges that look at each other lift half each, like Tower Bridge. One that stands on the other's deck is
  // carried along by it.
  const carries = (one, other) => other.hinges.every((h) => one.list.includes(h));
  const share = (one, other) => {
    const near = (arm, j) =>
      Math.min(
        ...arm.hinges.map(
          (h) => Math.abs(blocks[h].x - blocks[j].x) + Math.abs(blocks[h].y - blocks[j].y) + Math.abs(blocks[h].z - blocks[j].z),
        ),
      );
    const his = new Set(one.list.filter((j) => other.list.includes(j) && near(one, j) <= near(other, j)));
    for (const [arm, rest] of [
      [one, other],
      [other, one],
    ]) {
      const may = new Set(
        arm.list.filter((j) => !rest.hinges.includes(j) && (!rest.list.includes(j) || his.has(j) === (arm === one))),
      );
      const kept = (b) => may.has(at(b.x, b.y, b.z)) && glued(b);
      arm.next = may.has(arm.first) ? withRiders(touching(blocks, arm.first, kept, used)) : [];
    }
    for (const arm of [one, other]) arm.list = arm.next;
  };
  arms.forEach((one, n) =>
    arms.slice(n + 1).forEach((other) => {
      const shared = one.list.some((j) => other.list.includes(j)) || carries(one, other) || carries(other, one);
      if (shared && carries(one, other) === carries(other, one)) share(one, other);
    }),
  );
  for (let n = arms.length - 1; n >= 0; n -= 1) if (!arms[n].list.length) arms.splice(n, 1);
  // A pulley on the arm of a crane takes its load along with the arm.
  const ropes = new Map();
  blocks.forEach((b, i) => {
    if (b.k !== 'pulley') return;
    const { list, rise, stuck, rope } = hoist(blocks, i, used);
    ropes.set(i, rope);
    for (const arm of arms)
      if (arm.kind === 'hinge' && arm.list.includes(i)) arm.list.push(...list.filter((j) => !arm.list.includes(j)));
    // Two pulleys on one load lift it together, as far as both can.
    const twin = arms.find((arm) => arm.kind === 'lift' && arm.list.some((j) => list.includes(j)));
    if (!twin) arms.push({ kind: 'lift', hinges: [i], list, rise, stuck, r: 0, x: b.x, y: b.y, z: b.z });
    else {
      twin.hinges.push(i);
      twin.list = [...new Set([...twin.list, ...list])];
      twin.rise = Math.min(twin.rise, rise);
      twin.stuck ||= stuck;
    }
  });
  const held = (j) => arms.filter((arm) => arm.kind !== 'spin' && arm.list.includes(j));

  // From every motor on, through all that passes it on. `turns`: block -> [the motor, which way round].
  const turns = new Map(),
    motors = blocks.map((_, i) => i).filter((i) => blocks[i].k === 'motor');
  for (const motor of motors) {
    const me = blocks[motor],
      way = runs(me);
    turns.set(motor, [motor, side(me)]);
    const shaft = (from, [x, y, z], sign) => {
      const j = at(x, y, z),
        b = blocks[j];
      if (!b || turns.has(j)) return null;
      if (passes(b) && runs(b) === way) {
        turns.set(j, [motor, sign]);
        return j;
      }
      if (passes(b) || UNTURNED.has(b.k) || !glued(b)) return null;
      // Ordinary blocks on the end of it go round as one.
      const start = blocks[from],
        dir = Math.sign(way ? z - start.z : x - start.x),
        r = (way ? 1 : 0) + (dir > 0 ? 0 : 2);
      const before = (o) => (way ? o.z - start.z : o.x - start.x) * dir >= 1;
      // What hangs on a hinge cannot go round as well, unless the motor hangs there too.
      const mine = (o) => held(at(o.x, o.y, o.z)).every((arm) => arm.list.includes(motor));
      const near = (o) => glued(o) && before(o) && mine(o);
      const may = (o) => near(o) && !(o.y > 0 && stands(o)) && !(o.y === 0 && loaded(o));
      if (!near(b)) return null;
      const free = may(b),
        list = touching(blocks, j, free ? may : near, used);
      // What holds the gears up from behind stays where it is, and so does a house.
      if (!free && (dir !== side(me) || !slim(list))) return null;
      // When it would hit the ground it only rocks, so he sees that it has to go higher.
      const far = Math.max(...list.map((n) => Math.hypot(blocks[n].y - y, way ? blocks[n].x - x : blocks[n].z - z)));
      arms.push({ kind: 'spin', motor, sign: sign * (r < 2 ? 1 : -1), list, r, x, y, z, stuck: !free || far > y + 0.1 });
      list.forEach((n) => turns.set(n, [motor, 0]));
      return null;
    };
    const next = [shaft(motor, ahead(me), side(me))].filter((j) => j !== null);
    for (const i of next) {
      const b = blocks[i],
        [, sign] = turns.get(i);
      for (const [dx, dy, dz] of SIX) {
        const to = [b.x + dx, b.y + dy, b.z + dz],
          along = way ? dz : dx;
        if (along) {
          const j = shaft(i, to, sign);
          if (j !== null) next.push(j);
        } else {
          const j = at(...to),
            o = blocks[j];
          if (b.k !== 'gear' || o?.k !== 'gear' || runs(o) !== way || turns.has(j)) continue;
          turns.set(j, [motor, -sign]);
          next.push(j);
        }
      }
    }
  }
  // A motor that touches a hinge or a pulley works it up and down, again and again.
  for (const arm of arms)
    if (arm.kind !== 'spin')
      arm.motor = motors.find((m) =>
        arm.hinges.some(
          (h) =>
            Math.abs(blocks[m].x - blocks[h].x) + Math.abs(blocks[m].y - blocks[h].y) + Math.abs(blocks[m].z - blocks[h].z) === 1,
        ),
      );
  // What is carried by something that is carried itself comes first.
  arms.sort((a, b) => a.list.length - b.list.length);
  const belts = beltsOf(blocks, used);
  const on = blocks.map((_, i) => arms.filter((arm) => arm.list.includes(i)));
  return {
    arms,
    turns,
    motors,
    on,
    ropes,
    belts,
    // The arm that he works by touching block i: a hinge, or whatever hangs on one or goes round.
    armOf: (i) => arms.find((arm) => arm.hinges?.includes(i) || arm.list.includes(i)),
    // The one hinge or motor that works whatever moves with block i.
    lead(i) {
      const arm = arms.find((one) => one.hinges?.includes(i));
      if (belts.lineOf.has(i)) return belts.lineOf.get(i).cells[0];
      return arm ? (arm.motor ?? arm.hinges[0]) : (turns.get(i)?.[0] ?? i);
    },
    // Everywhere that it can come to, so that it stays in the picture.
    reach() {
      return arms.flatMap((arm) =>
        (arm.stuck
          ? []
          : arm.kind === 'hinge'
            ? [OPEN]
            : arm.kind === 'lift'
              ? [arm.rise]
              : [0.25, 0.5, 0.75].map((n) => n * 2 * Math.PI)
        ).flatMap((angle) =>
          arm.list.map((j) => {
            const b = blocks[j],
              [x, y, z] = carriedBy({ ...arm, angle }, [b.x + 0.5, b.y + 0.5, b.z + 0.5]);
            return { k: 'block', x: x - 0.5, y: y - 0.5, z: z - 0.5 };
          }),
        ),
      );
    },
  };
}

// Where a point of something that hangs on `arm` is now.
export function carriedBy({ kind, x, y, z, r, angle }, [px, py, pz]) {
  if (kind === 'lift') return [px, py + angle, pz];
  const [dx, dz] = AHEAD[r],
    c = Math.cos(angle),
    s = Math.sin(angle),
    [cx, cy, cz] = [x + 0.5, y + 0.5, z + 0.5];
  let along = (px - cx) * dx + (pz - cz) * dz,
    across = -(px - cx) * dz + (pz - cz) * dx,
    up = py - cy;
  if (kind === 'hinge') [along, up] = [PIN + (along - PIN) * c - up * s, (along - PIN) * s + up * c];
  else [up, across] = [up * c - across * s, up * s + across * c];
  return [cx + along * dx - across * dz, cy + up, cz + along * dz + across * dx];
}

// Runs the machine. `isOn(i)`: is this hinge open, or this motor running?
export function createMachine(blocks, isOn) {
  const machine = machineOf(blocks),
    speed = new Map(machine.motors.map((i) => [i, 0])),
    gone = new Map(machine.motors.map((i) => [i, 0]));
  for (const arm of machine.arms) Object.assign(arm, { angle: 0, amount: 0, time: 0 });
  return {
    ...machine,
    runs: machine.arms.length > 0 || machine.turns.size > 0 || machine.belts.lines.length > 0,
    step(dt) {
      for (const i of machine.motors) {
        speed.set(i, speed.get(i) + (Number(isOn(i)) - speed.get(i)) * Math.min(1, dt * 2.5));
        gone.set(i, gone.get(i) + speed.get(i) * SPIN * dt);
      }
      for (const line of machine.belts.lines) if (isOn(machine.lead(line.cells[0]))) line.gone += dt * PACE;
      for (const arm of machine.arms) {
        // Something that goes up high takes longer.
        const pace = arm.kind === 'lift' ? 0.75 / Math.max(1, arm.rise / 1.6) : 0.75,
          half = Math.max(3.5, 1 / pace + 1.6);
        if (arm.kind === 'spin') {
          const turn = gone.get(arm.motor) * arm.sign;
          arm.angle = arm.stuck ? Math.sin(gone.get(arm.motor) * 3) * 0.12 : turn;
          continue;
        }
        let want = isOn(arm.hinges[0]) ? 1 : 0;
        if (arm.motor !== undefined) {
          // Up, a moment's rest, down, and a rest.
          arm.time += dt * speed.get(arm.motor);
          want = arm.time % (half * 2) < half ? 1 : 0;
          if (!isOn(arm.motor)) want = arm.amount;
        }
        const step = dt * pace;
        arm.amount += Math.max(-step, Math.min(step, want - arm.amount));
        arm.angle = arm.stuck
          ? Math.abs(Math.sin((arm.tried = (arm.tried ?? 0) + dt * 5))) * ROCKS * arm.amount
          : arm.amount * arm.amount * (3 - 2 * arm.amount) * (arm.kind === 'lift' ? arm.rise : OPEN);
      }
    },
    // Everything back to where it was before it was started.
    rest() {
      for (const i of machine.motors) {
        speed.set(i, 0);
        gone.set(i, 0);
      }
      for (const arm of machine.arms) Object.assign(arm, { angle: 0, amount: 0, time: 0, tried: 0 });
      for (const line of machine.belts.lines) line.gone = 0;
    },
    // How long the rope of pulley i is now.
    ropeOf(i) {
      const arm = machine.arms.find((one) => one.kind === 'lift' && one.hinges.includes(i));
      return arm && machine.ropes.get(i) - arm.angle;
    },
    // How far belt i has run, and how far something on a belt has come: [dx, dy, dz, size].
    runOf: (i) => machine.belts.lineOf.get(i)?.gone,
    shiftOf(i) {
      const item = machine.belts.items.get(i);
      return item && carriedOn(blocks, item);
    },
    // How far round gear, axle, propeller or motor i is, as seen from its own front.
    turnOf(i) {
      const [motor, sign] = machine.turns.get(i) ?? [];
      return sign ? gone.get(motor) * sign * side(blocks[i]) : undefined;
    },
  };
}
