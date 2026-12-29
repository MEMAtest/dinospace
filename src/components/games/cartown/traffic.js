import { LEGS, NODES, ZEBRAS, choices, goOn, inZone } from './streets.js';

// The other cars, the traffic lights and who may drive over a corner. Pure: everything is moved by `tick`.
// Only one car at a time is on a corner, so nobody ever bumps into anybody. He always goes first.
export const GREEN = 7,
  YELLOW = 1.4,
  PAUSE = 0.8;
const GAP = 5.4; // from the front of one car to the front of the next
const LIGHTS = Object.keys(NODES).filter((id) => NODES[id].kind === 'lights');
// Which lights are green together: the ones that face each other.
const pairOf = (leg) => {
  const { list } = LEGS[leg],
    [ax, az] = list[list.length - 2],
    [bx, bz] = list[list.length - 1];
  return Math.abs(bx - ax) > Math.abs(bz - az) ? 0 : 1;
};
export const PAIR = Object.freeze(
  Object.fromEntries(
    Object.values(LEGS)
      .filter(({ kind, to }) => kind === 'street' && LIGHTS.includes(to))
      .map(({ id }) => [id, pairOf(id)]),
  ),
);
export function makeTraffic({ many = 9, seed = 3 } = {}) {
  let dice = seed;
  const roll = (n) => {
      dice = (dice * 1103515245 + 12345) % 2147483648;
      return Math.floor((dice / 2147483648) * n);
    },
    lanes = Object.values(LEGS).filter(({ kind }) => kind === 'street'),
    lights = Object.fromEntries(LIGHTS.map((id, i) => [id, { green: i % 2, t: i * 2, state: 'green' }])),
    held = {}, // corner: who is on it
    cars = Array.from({ length: many }, (_, i) => {
      const { id, long, ways } = lanes[(i * 11 + 4) % lanes.length];
      return { i, trail: [id, Object.keys(LEGS).find((leg) => leg.endsWith(`>${id}`))], s: long * (0.15 + (i % 3) * 0.1), speed: 0, top: 6 + (i % 3) * 0.8, by: ways[i % ways.length] }; // prettier-ignore
    });
  const light = (leg) => {
    // What the driver on this lane sees.
    const one = lights[LEGS[leg].to];
    if (!one || LEGS[leg].kind === 'turn') return 'none';
    return one.green === PAIR[leg] ? one.state : 'red';
  };
  // `me`: { leg, s, wants, zone }: the lane that he is on, whether he is about to go over the corner, and the stop where he pulls in or out.
  function changeLights(dt, me) {
    LIGHTS.forEach((id) => {
      const one = lights[id],
        mine = me && LEGS[me.leg].to === id && LEGS[me.leg].long - me.s < 14;
      one.t += dt;
      if (one.state === 'green') {
        // It does not get red again under his nose, and he never waits long for it.
        if (mine && one.green === PAIR[me.leg]) one.t = Math.min(one.t, GREEN - 0.5);
        if (one.t < (mine && one.green !== PAIR[me.leg] ? 2.4 : GREEN)) return;
        one.state = 'yellow';
        one.t = 0;
      } else if (one.state === 'yellow' && one.t >= YELLOW) {
        one.state = 'red';
        one.t = 0;
      } else if (one.state === 'red' && one.t >= PAUSE) {
        one.green = 1 - one.green;
        one.state = 'green';
        one.t = 0;
      }
    });
  }
  // How much room is there before the front of car `one`?
  function room(one, me) {
    const [leg] = one.trail,
      { long, kind, street, dir, to } = LEGS[leg],
      next = kind === 'street' ? one.by : LEGS[leg].next,
      others = [
        ...cars.filter((car) => car !== one).map(({ trail, s }) => [trail[0], s]),
        ...(me && !me.off ? [[me.leg, me.s]] : []),
      ];
    let free = 99;
    others.forEach(([at, s]) => {
      if (at === leg && (s > one.s || (s === one.s && one.i))) free = Math.min(free, s - one.s - GAP);
      else if (at === next) free = Math.min(free, long - one.s + s - GAP);
      else if (kind === 'street' && at === LEGS[next].next) free = Math.min(free, long - one.s + LEGS[next].long + s - GAP);
    });
    if (kind === 'street') {
      const edge = long - one.s - 0.6,
        beyond = others.some(([at, s]) => at === LEGS[next].next && s < GAP + 1.5),
        mine = held[to] === one.i,
        closed = ['red', 'yellow'].includes(light(leg)) || (held[to] !== undefined && !mine) || beyond || (me?.wants && LEGS[me.leg].to === to && me.leg !== leg); // prettier-ignore
      if (!mine && closed) free = Math.min(free, edge);
      const zebra = ZEBRAS.find((z) => z.street === street);
      if (zebra && me?.walk === zebra.id) {
        const line = long * (dir > 0 ? zebra.part : 1 - zebra.part) - 4.4 - one.s;
        if (line > -0.5) free = Math.min(free, Math.max(0, line));
      }
      // Where he drives in or out, nobody comes near.
      if (me?.zone && !inZone(me.zone, leg, one.s) && LEGS[leg].street === me.zone.street) {
        let far = 0;
        while (far < 12 && !inZone(me.zone, leg, one.s + far)) far += 0.5;
        if (far < 12) free = Math.min(free, Math.max(0, far - 0.5));
      }
    }
    return Math.max(0, free);
  }
  return {
    cars: () => cars,
    lights: () => lights,
    light,
    // May he drive over this corner now? Somebody may still be on it.
    free: (node) => held[node] === undefined || held[node] === 'me',
    hold: (node) => (held[node] = 'me'),
    leave() {
      Object.keys(held).forEach((node) => held[node] === 'me' && delete held[node]);
    },
    // Is another car where he wants to pull in or out?
    clear: (stop) => !cars.some(({ trail: [leg], s }) => LEGS[leg].kind === 'street' && inZone(stop, leg, s)),
    // How far he can go until he is behind another car.
    ahead(way, by) {
      const [leg] = way.trail,
        { long, kind } = LEGS[leg],
        next = kind === 'street' ? by : LEGS[leg].next,
        then = kind === 'street' ? LEGS[next]?.next : null;
      return cars.reduce((far, { trail: [at], s }) => {
        if (at === leg && s > way.s) return Math.min(far, s - way.s - GAP);
        if (at === next) return Math.min(far, long - way.s + s - GAP);
        if (then && at === then) return Math.min(far, long - way.s + LEGS[next].long + s - GAP);
        return far;
      }, 99);
    },
    tick(dt, me = null) {
      changeLights(dt, me);
      cars.forEach((one) => {
        const free = room(one, me),
          want = Math.min(one.top, Math.sqrt(2 * 7 * free));
        one.speed = want < one.speed ? Math.max(want, one.speed - 16 * dt) : Math.min(want, one.speed + 4 * dt);
        const step = Math.min(one.speed * dt, free),
          was = one.trail[0],
          { kind, to, long, node } = LEGS[was];
        if (kind === 'street' && long - one.s < 1.2 && step > 0 && held[to] === undefined) held[to] = one.i;
        const way = goOn(one, step, () => LEGS[one.by].next);
        one.trail = way.trail;
        one.s = way.s;
        if (one.trail[0] === was) return;
        const now = LEGS[one.trail[0]];
        if (now.kind === 'turn') held[now.node] = one.i;
        else {
          if (held[node] === one.i) delete held[node];
          one.by = LEGS[one.trail[0]].ways[roll(now.ways.length)];
        }
      });
    },
    choices,
  };
}
