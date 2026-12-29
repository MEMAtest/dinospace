import { LEGS, MIDDLE, NODES, REACH, ZEBRAS, behind, choices, crosses, goOn, inZone, nextStop, nextZebra, routeTo, startAt, stopAt, stopOf } from './streets.js'; // prettier-ignore

// How his car drives. Pure, without pictures: the world asks it where the car is, and the tests drive for hours with it.
// It never moves by itself: only after `go(true)`, and it waits at every stop, at a red light and at the stripes.
const SLOW = 8,
  UNSURE = 4.5, // before a corner where he has not chosen yet
  ASK = 34, // from here on he can choose the way
  STRIPES = 24, // so far away somebody may want to cross
  WALK = 3.8, // seconds to walk over the street
  PATIENCE = 9; // after so many seconds behind the others, they make room for him

// `on(name, what)`: stop, leave, wait ({ why, free } or null), ring, crossed (the stripes that somebody has walked over).
export function makeDriver(traffic, on = () => {}) {
  let long = 3, // with what it pulls
    top = 16,
    way = startAt(stopOf('garage')),
    zone = stopOf('garage'), // the stop where it pulls in or out
    claim = null, // the stop behind the corner that he is about to take
    speed = 0,
    going = false,
    fast = false,
    goal = null,
    chosen = null,
    at = 'garage', // the stop where it stands
    held = null, // { why, free }: it waits here until he presses again
    walk = null, // { id, t }: somebody at the stripes
    passed = '', // on this lane nobody else wants to cross
    count = 0,
    waited = 0;

  const leg = () => LEGS[way.trail[0]],
    rest = () => leg().long - way.s,
    pick = (list) => {
      if (goal) {
        const lane = routeTo(way, goal)?.lanes[0];
        if (list.some((one) => one.lane === lane)) return lane;
      }
      return (list.find((one) => one.lane === chosen) ?? list.find((one) => !one.turn) ?? list[0]).lane;
    },
    byOf = () => (leg().kind === 'street' ? choices(leg().id).find((one) => one.lane === pick(choices(leg().id))).by : null),
    // Where he stops next. When he only now wants to stop here and it is too late to pull in, he drives past.
    stopNow = () => {
      const next = nextStop(way, goal);
      return next && (next.stop === zone || next.far > REACH) ? next : null;
    },
    // The ways at the next corner, when no stop comes first.
    fork = () => (leg().kind === 'street' && rest() < ASK && !stopNow() && !(walk && nextZebra(way)) ? choices(leg().id) : null);

  // ---- how far it may drive -----------------------------------------------------------------------------------------------------
  function freeWay() {
    let far = 99,
      why = null;
    const cap = (much, name) => {
        if (much < far) [far, why] = [Math.max(0, much), name];
      },
      line = leg(),
      stop = stopNow(),
      by = byOf();
    claim = null;
    if (stop) {
      cap(stop.far, 'stop');
      // It turns in only when nobody comes from the front.
      if (stop.far < 40) zone = stop.stop;
      if (stop.far > REACH + 2 && !traffic.clear(stop.stop, line.id)) cap(stop.far - REACH - 3, 'car');
    }
    if (at && !traffic.clear(stopOf(at), line.id)) cap(0, 'car');
    const ahead = traffic.ahead(way, by);
    cap(ahead, 'car');
    if (line.kind !== 'street') return { far, why, stop };
    const zebra = nextZebra(way);
    if (zebra && walk?.id === zebra.zebra.id) cap(zebra.far, 'walk');
    const light = traffic.light(line.id),
      dark = light !== 'none' && light !== 'green',
      node = line.to;
    let enter = false;
    if (dark && rest() > 0.8) cap(rest() - 0.9, 'red');
    else if (rest() < 14 && going) {
      // Over the corner only when there is room for all of the car behind it, and nobody in the way of the stop there.
      const lane = LEGS[by].next,
        next = nextStop({ trail: [lane], s: 0 }, goal);
      if (next && crosses(next.stop, lane)) claim = next.stop;
      enter =
        traffic.free(node) &&
        ahead >= rest() + LEGS[by].long + long &&
        (!claim || traffic.clear(claim, lane)) &&
        !(held?.why === 'red' && !held.free);
      if (!enter && !traffic.mine(node)) cap(rest() - 0.9, 'car');
    }
    if (enter && rest() < 12) traffic.hold(node);
    else if (way.s > long && !traffic.mine(node)) traffic.leave();
    return { far, why, stop };
  }
  function drive(dt) {
    const { far, why, stop } = freeWay(),
      open = fork(),
      sure = !open || open.length < 2 || Boolean(goal) || open.some((one) => one.lane === chosen),
      most = going ? (sure ? (fast ? top : SLOW) : UNSURE) * (leg().kind === 'turn' || rest() < 7 ? 0.8 : 1) : 0,
      want = Math.min(most, Math.sqrt(2 * 6 * Math.max(0, far - 0.04)));
    speed = want < speed ? Math.max(want, speed - (going ? 18 : 9) * dt) : Math.min(want, speed + 5 * dt);
    if (speed < 0.02 && !going) speed = 0;
    const step = Math.min(speed * dt, far),
      was = way.trail[0];
    if (step > 0) {
      way = goOn(way, step, pick);
      at = null;
    }
    // Nobody has to wait for ever: then the others make room.
    waited = going && why === 'car' && step < 0.002 ? waited + dt : 0;
    if (waited > PATIENCE) {
      waited = 0;
      traffic.makeRoom(way, byOf(), claim ?? zone);
    }
    if (way.trail[0] !== was) {
      const now = leg();
      if (now.kind === 'turn') {
        if (NODES[now.node].kind === 'ring') on('ring');
      } else {
        chosen = null;
        passed = '';
      }
    }
    if (zone && !at && (leg().street !== zone.street || (!inZone(zone, leg().id, way.s) && !stop))) zone = null;
    // The corner is free again when all of it has left, or when he stops before it.
    if (leg().kind === 'street' && way.s > long && (rest() > 14 || (!going && speed === 0))) traffic.leave();
    if (stop && far - step < 0.1 && why === 'stop') {
      way = { ...way, s: stopAt(stop.stop, leg().id) };
      speed = 0;
      going = false;
      at = stop.stop.id;
      zone = stop.stop;
      if (goal === at) goal = null;
      chosen = null;
      on('stop', at);
    } else if (going && speed < 0.3 && far < 0.3 && (why === 'red' || why === 'walk')) {
      speed = 0;
      going = false;
      held = { why, free: false };
      on('wait', held);
    }
    if (held && !held.free) {
      const green = held.why === 'red' ? traffic.light(leg().id) === 'green' && traffic.free(leg().to) : !walk;
      if (green) {
        held = { ...held, free: true };
        on('wait', held);
      }
    }
  }
  // ---- who wants to walk over the stripes? ------------------------------------------------------------------------------------
  function stripes(dt) {
    const next = nextZebra(way);
    if (next && going && !walk && passed !== way.trail[0] && next.far < STRIPES && next.far > 8) {
      passed = way.trail[0];
      count += 1;
      // The first time always, and then two times out of three.
      if (count % 3 !== 2) walk = { id: next.zebra.id, t: 0 };
    }
    if (!walk) return;
    const { street, part } = ZEBRAS.find(({ id }) => id === walk.id),
      mark = MIDDLE[street].long * part,
      // Every car has to stand still, or be somewhere else.
      safe = traffic.cars().every(({ trail: [id], s, speed: v }) => LEGS[id].street !== street || v < 0.05 || Math.abs((LEGS[id].dir > 0 ? s : LEGS[id].long - s) - mark) > 9); // prettier-ignore
    if (!walk.t && (speed > 0.05 || !safe)) return;
    walk.t = Math.min(1, walk.t + dt / WALK);
    if (walk.t < 1) return;
    const { id } = walk;
    walk = null;
    on('crossed', id);
  }
  return {
    get way() {
      return way;
    },
    get zone() {
      return zone;
    },
    get speed() {
      return speed;
    },
    get going() {
      return going;
    },
    get at() {
      return at;
    },
    get goal() {
      return goal;
    },
    get chosen() {
      return chosen;
    },
    get held() {
      return held;
    },
    get walk() {
      return walk;
    },
    leg,
    rest,
    pick,
    fork,
    size(next, fastest) {
      long = next;
      top = fastest;
    },
    place(id) {
      zone = stopOf(id);
      way = startAt(zone);
      speed = 0;
      going = false;
      chosen = goal = held = walk = null;
      at = id;
      traffic.leave();
    },
    // Says whether it goes: at a red light and at the stripes it does not.
    go(yes) {
      if (yes && held && !held.free) return false;
      if (yes && at) on('leave', at);
      if (held) {
        held = null;
        on('wait', null);
      }
      going = yes;
      return true;
    },
    fast: (yes) => (fast = yes),
    choose(lane) {
      chosen = lane;
      goal = null;
    },
    aim(id) {
      goal = id && routeTo(way, id) ? id : null;
    },
    // For the tests.
    jump(next) {
      way = { ...way, ...next };
      at = zone = held = null;
      traffic.leave();
    },
    tick(dt) {
      stripes(dt);
      drive(dt);
      const back = behind(way, long, null, 0, {});
      traffic.tick(dt, {
        leg: way.trail[0],
        s: way.s,
        long,
        tail: { leg: back.leg, s: back.s },
        off: Boolean(at) && !going,
        zones: [going || !at ? zone : null, going ? claim : null].filter(Boolean),
        walk: walk?.id,
      });
    },
  };
}
