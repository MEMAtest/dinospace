import { Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { arrowShape } from '../../little/games/train/trainModels.js';
import { buildCritter } from '../critters/critters.js';
import { createStage, smooth } from '../dinos/stage.js';
import { snapThing } from '../worldquest/questModels.js';
import { buildTownCar } from './carModels.js';
import { SIZE, TOWS } from './cars.js';
import { BAY, HALF, LEGS, MIDDLE, NODES, ZEBRAS, behind, choices, goOn, inZone, nextStop, nextZebra, onStreet, routeTo, spot, startAt, stopAt, stopOf } from './streets.js'; // prettier-ignore
import { isKind, makeOthers, makeOwn } from './townCars.js';
import { buildLand } from './townLand.js';
import { FRIEND_OUT, buildPlaces } from './townPlaces.js';
import { makeTraffic } from './traffic.js';

export const VIEWS = Object.freeze(['follow', 'cab', 'above']);
const SLOW = 8,
  UNSURE = 4.5, // before a corner where he has not chosen yet
  ASK = 34, // from here on he can choose the way
  STRIPES = 24, // so far away somebody may want to cross
  WALK = 3.8; // seconds to walk over the street
const DAY = { top: '#3f9ff0', low: '#d9f3ff', fog: '#c7ebf7', air: ['#ffffff', '#a8cf8d', 1.75], sun: ['#fff1cf', 2.5] };

// The world of Car Town. His car never moves by itself: only after `go(true)`, and it waits at every stop, at a red light and at the stripes.
// `on(name, what)`: stop, leave, fork (the lanes that he can choose, or null), wait ({ why, free } or null), ring.
export function createTownWorld(canvas, { reduced = false, driver = 'amari', onLost, on }) {
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 26 }),
    { scene, camera, size, burst, own, k } = stage;
  scene.fog.near = 90;
  scene.fog.far = 330;
  camera.far = 620;
  stage.sky('town-day', DAY);
  const places = buildPlaces(stage),
    land = buildLand(stage, places.taken),
    many = stage.light ? 6 : 9,
    traffic = makeTraffic({ many }),
    others = makeOthers(stage, many),
    car = makeOwn(stage, driver),
    eye = new Vector3(),
    to = new Vector3(),
    wantEye = new Vector3(),
    wantTo = new Vector3(),
    p = {},
    q = {};
  let way = startAt(stopOf('garage')),
    zone = stopOf('garage'), // the stop where it pulls in or out
    speed = 0,
    going = false,
    fast = false,
    top = 16,
    view = 'follow',
    goal = null,
    chosen = null,
    asked = '',
    at = 'garage', // the stop where it stands
    held = null, // { why, free }: it waits here until he presses again
    walk = null, // { id, t }: somebody at the stripes
    passed = '', // on this lane nobody else wants to cross
    count = 0,
    cut = true,
    under = 0, // so much of the picture is behind buttons
    seen = '',
    lift = 0,
    still = true, // it looks at the stop, until he wants to see something else
    look = '',
    side = 0;

  // ---- green arrows on the way that he has chosen ----------------------------------------------------------------------------
  const green = own(new MeshBasicMaterial({ color: '#22e07a', transparent: true, opacity: 0.95 })),
    arrows = Array.from({ length: 4 }, () => {
      const g = new Group(),
        one = new Mesh(own(arrowShape()), green);
      one.rotation.set(-Math.PI / 2, 0, 0);
      g.add(one);
      g.scale.setScalar(2);
      g.visible = false;
      scene.add(g);
      return g;
    });
  const pick = (list) => {
    if (goal) {
      const lane = routeTo(way, goal)?.lanes[0];
      if (list.some((one) => one.lane === lane)) return lane;
    }
    return (list.find((one) => one.lane === chosen) ?? list.find((one) => !one.turn) ?? list[0]).lane;
  };
  const leg = () => LEGS[way.trail[0]],
    rest = () => leg().long - way.s,
    byOf = () => (leg().kind === 'street' ? choices(leg().id).find((one) => one.lane === pick(choices(leg().id))).by : null);
  // The ways at the next corner, when no stop comes first.
  const forkNow = () =>
    leg().kind === 'street' && rest() < ASK && !nextStop(way, goal) && !(walk && nextZebra(way)) ? choices(leg().id) : null;

  // ---- how far it may drive -----------------------------------------------------------------------------------------------------
  function freeWay() {
    let far = 99,
      why = null;
    const cap = (much, name) => {
        if (much < far) [far, why] = [Math.max(0, much), name];
      },
      line = leg(),
      stop = nextStop(way, goal);
    if (stop) {
      cap(stop.far, 'stop');
      // It turns in only when nobody is in its way.
      if (stop.far < 40) zone = stop.stop;
      if (stop.far > 17 && !traffic.clear(stop.stop)) cap(stop.far - 18, 'car');
    }
    if (at && !traffic.clear(stopOf(at))) cap(0, 'car');
    if (!at) cap(traffic.ahead(way, byOf()), 'car');
    if (line.kind === 'street') {
      const zebra = nextZebra(way);
      if (zebra && walk?.id === zebra.zebra.id) cap(zebra.far, 'walk');
      const light = traffic.light(line.id),
        mine = held?.why !== 'red' && traffic.free(line.to) && (light === 'none' || light === 'green');
      if (light !== 'none' && light !== 'green' && rest() > 0.8) cap(rest() - 0.9, 'red');
      else if (!traffic.free(line.to)) cap(rest() - 0.9, 'car');
      else if (mine && going && rest() < 12) traffic.hold(line.to);
    }
    return { far, why, stop };
  }
  function drive(dt) {
    const { far, why, stop } = freeWay(),
      fork = forkNow(),
      sure = !fork || fork.length < 2 || Boolean(goal) || fork.some((one) => one.lane === chosen),
      most = going ? (sure ? (fast ? top : SLOW) : UNSURE) * (leg().kind === 'turn' || rest() < 7 ? 0.8 : 1) : 0,
      want = Math.min(most, Math.sqrt(2 * 6 * Math.max(0, far - 0.04)));
    speed = want < speed ? Math.max(want, speed - (going ? 18 : 9) * dt) : Math.min(want, speed + 5 * dt);
    if (speed < 0.02 && !going) speed = 0;
    const step = Math.min(speed * dt, far),
      was = way.trail[0];
    if (step > 0) {
      way = goOn(way, step, (list) => pick(list));
      at = null;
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
    // The corner is free again when all of it has left.
    if (leg().kind === 'street' && way.s > car.long() && rest() > 12) traffic.leave();
    if (!going && speed === 0 && leg().kind === 'street' && way.s > car.long()) traffic.leave();
    if (stop && far - step < 0.1 && why === 'stop') {
      way = { ...way, s: stopAt(stop.stop, leg().id) };
      speed = 0;
      going = false;
      at = stop.stop.id;
      zone = stop.stop;
      still = true;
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
      const open = held.why === 'red' ? traffic.light(leg().id) === 'green' && traffic.free(leg().to) : !walk;
      if (open) {
        held = { ...held, free: true };
        on('wait', held);
      }
    }
  }
  // ---- who wants to walk over the stripes? ------------------------------------------------------------------------------------
  const zebras = Object.fromEntries(
    ZEBRAS.map(({ id, street, part }) => {
      const ends = [-1, 1].map((one) => {
        const e = onStreet(street, MIDDLE[street].long * part, one * (HALF + 0.9));
        return new Vector3(e.x, 0.07, e.z);
      });
      return [id, { street, part, ends, now: 0 }];
    }),
  );
  const look2 = (g, from, there) => (g.rotation.y = Math.atan2(-(there.z - from.z), there.x - from.x));
  Object.entries(zebras).forEach(([id, { ends }]) => {
    places.walkers[id].position.copy(ends[0]);
    look2(places.walkers[id], ends[0], ends[1]);
  });
  function stripes(dt) {
    const next = nextZebra(way);
    if (next && going && !walk && passed !== way.trail[0] && next.far < STRIPES && next.far > 8) {
      passed = way.trail[0];
      count += 1;
      // The first time always, and then two times out of three.
      if (count % 3 !== 2) walk = { id: next.zebra.id, t: 0 };
    }
    if (!walk) return;
    const { ends, now, street, part } = zebras[walk.id],
      g = places.walkers[walk.id],
      [from, there] = [ends[now], ends[1 - now]],
      mark = MIDDLE[street].long * part,
      // Every car has to stand still, or be somewhere else.
      safe = traffic.cars().every(({ trail: [id], s, speed: v }) => LEGS[id].street !== street || v < 0.05 || Math.abs((LEGS[id].dir > 0 ? s : LEGS[id].long - s) - mark) > 9); // prettier-ignore
    g.busy = walk.t > 0;
    if (!walk.t && (speed > 0.05 || !safe)) return;
    if (!walk.t) look2(g, from, there);
    walk.t = Math.min(1, walk.t + dt / WALK);
    g.position.lerpVectors(from, there, walk.t);
    g.position.y = 0.12 + (reduced ? 0 : Math.abs(Math.sin(walk.t * Math.PI * 7)) * 0.22);
    if (walk.t < 1) return;
    g.busy = false;
    zebras[walk.id].now = 1 - now;
    look2(g, there, from);
    walk = null;
  }

  function ask() {
    const open = forkNow(),
      list = open && open.length > 1 ? open : null,
      now = open && pick(open),
      sure = Boolean(goal) || open?.some((one) => one.lane === chosen),
      key = list ? `${list.map((one) => one.lane)}>${now}>${Boolean(goal)}` : '';
    if (key !== asked) {
      asked = key;
      on('fork', list && { ways: list, now, sure });
    }
    side = 0;
    if (leg().kind === 'turn') side = leg().turn;
    else if (open && (sure || going)) side = open.find((one) => one.lane === now).turn;
    if (zone && going && leg().street === zone.street && Math.abs(stopAt(zone, leg().id) - way.s) < 16) side = zone.side * leg().dir * (stopAt(zone, leg().id) > way.s ? 1 : -1); // prettier-ignore
    arrows.forEach((g, i) => {
      g.visible = Boolean(list);
      if (!list) return;
      const s = ((stage.clock() * (reduced ? 0 : 5) + i * 4) % 16) + 2;
      spot(now, Math.min(s, LEGS[now].long), null, 0, p);
      g.position.set(p.x, 0.4, p.z);
      g.rotation.y = Math.atan2(-p.dz, p.dx) - Math.PI / 2;
    });
  }

  // ---- the camera --------------------------------------------------------------------------------------------------------------
  function watch(dt) {
    const tall = size.width < size.height,
      fov = tall ? 60 : 48;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    let mode = view;
    if (at && speed === 0 && (still || view === 'follow')) mode = 'stop';
    behind(way, car.carLong() / 2, zone, 0, p);
    if (mode === 'cab') {
      behind(way, -0.2, zone, 0, q);
      wantEye.set(q.x, 2.5, q.z);
      const ahead = goOn(way, 11, (list) => pick(list));
      behind(ahead, 0, zone, 0, q);
      wantTo.set(q.x, 1.3, q.z);
    } else if (mode === 'stop') {
      // From over the street: his car, and behind it the place where he is.
      const stop = stopOf(at),
        mid = stopAt(stop, `${stop.street}+`),
        { dir } = leg();
      onStreet(stop.street, mid - dir * (tall ? 1.6 : 1), stop.side * (BAY + (tall ? 3 : 2.6)), q);
      wantTo.set(q.x, tall ? 1.6 : 1.7, q.z);
      onStreet(stop.street, mid + dir * (tall ? 4 : 6.5), stop.side * -(tall ? 9.5 : 3), q);
      wantEye.set(q.x, tall ? 9 : 5.2, q.z);
    } else if (mode === 'above') {
      wantTo.set(p.x, 0, p.z - 1);
      wantEye.set(p.x, tall ? 46 : 38, p.z + 12);
    } else {
      const back = car.long() + (tall ? 11.5 : 8);
      behind(way, back, zone, 0, q);
      wantEye.set(q.x, tall ? 10.5 : 7, q.z);
      const ahead = goOn(way, 4, (list) => pick(list));
      behind(ahead, 0, zone, 0, q);
      wantTo.set(q.x, 0.9, q.z);
    }
    // The picture sits higher when something covers its lower part: the car tray, or the arrows on a low screen.
    const low = under || (mode !== 'follow' || tall ? 0 : size.height < 560 ? 0.27 : 0.12);
    lift = cut || under ? low : lift + (low - lift) * (1 - Math.exp(-dt * 3));
    const frame = `${size.width}x${size.height}x${lift.toFixed(3)}`;
    if (frame !== seen) {
      seen = frame;
      if (lift > 0.002) camera.setViewOffset(size.width, size.height, 0, (size.height * lift) / 2, size.width, size.height);
      else camera.clearViewOffset();
    }
    const hard = cut || (mode === 'cab') !== (look === 'cab');
    eye.lerp(wantEye, hard || mode === 'cab' ? 1 : 1 - Math.exp(-dt * (mode === 'stop' ? 2.4 : 3)));
    to.lerp(wantTo, hard ? 1 : 1 - Math.exp(-dt * (mode === 'cab' ? 6 : mode === 'stop' ? 2.8 : 4.5)));
    cut = false;
    look = mode;
    camera.position.copy(eye);
    camera.lookAt(to);
    camera.updateMatrixWorld();
    car.front().visible = mode !== 'cab';
    stage.shine(new Vector3(p.x, 0, p.z));
  }

  // ---- somebody gets in or out: a hop between the pavement and the car ----------------------------------------------------------
  const hops = [];
  let rider = null;
  const hop = (g, from, there, then) => hops.push({ g, from, there, then, t: 0 });
  function leap(dt) {
    for (const one of [...hops]) {
      one.t = Math.min(1, one.t + dt / 0.75);
      one.g.position.lerpVectors(one.from, one.there, smooth(one.t));
      one.g.position.y += Math.sin(one.t * Math.PI) * 1.9;
      if (one.t < 1) continue;
      hops.splice(hops.indexOf(one), 1);
      one.then?.();
    }
  }
  function tick(dt, clock) {
    stripes(dt);
    drive(dt);
    const line = leg(),
      wants = going && line.kind === 'street' && rest() < 12 && ['none', 'green'].includes(traffic.light(line.id));
    traffic.tick(dt, {
      leg: line.id,
      s: way.s,
      wants,
      off: Boolean(at) && !going,
      zone: going || !at ? zone : null,
      walk: walk?.id,
    });
    ask();
    others(dt, traffic.cars(), eye);
    car.tick(dt, clock, way, speed, zone, side);
    if (rider?.sits) {
      car.seat(rider.friend.position);
      rider.friend.rotation.set(0, car.front().rotation.y, 0);
      rider.friend.visible = look !== 'cab';
    }
    land(dt, traffic.light);
    places.tick(dt, clock);
    leap(dt);
    watch(dt);
  }

  return {
    setCar(next) {
      ({ top } = SIZE[next.kind]);
      car.set(next);
    },
    place(id) {
      zone = stopOf(id);
      way = startAt(zone);
      speed = 0;
      going = false;
      chosen = goal = held = walk = null;
      at = id;
      cut = still = true;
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
    under: (part) => (under = part),
    where: () => behind(way, 0, zone),
    route: (id) => routeTo(way, id)?.lanes ?? [],
    view(next) {
      view = next;
      still = false;
    },
    choose(lane) {
      chosen = lane;
      goal = null;
    },
    goal(id) {
      goal = id && routeTo(way, id) ? id : null;
    },
    waiting: (id) => places.friends.find((one) => one.stop === id && one.visible)?.who ?? null,
    board(id, then) {
      const friend = places.friends.find((one) => one.stop === id && one.visible);
      if (!friend) return;
      rider = { friend, home: friend.position.clone(), sits: false };
      hop(friend, friend.position.clone(), car.seat(new Vector3()), () => {
        if (rider?.friend !== friend) return;
        rider.sits = true;
        burst(friend.position.clone(), 14, { speed: 3 });
        then?.();
      });
    },
    seat(from) {
      const friend = places.friends.find((one) => one.stop === from);
      if (!friend) return;
      rider = { friend, home: friend.position.clone(), sits: true };
    },
    alight(id, then) {
      if (!rider) return;
      const { friend, home } = rider,
        stop = stopOf(id),
        there = onStreet(stop.street, stopAt(stop, `${stop.street}+`) - stop.side * 1.2, stop.side * FRIEND_OUT);
      rider = null;
      friend.visible = true;
      friend.rotation.set(0, Math.atan2(there.dz * stop.side, -there.dx * stop.side) - Math.PI / 2, 0);
      hop(friend, friend.position.clone(), new Vector3(there.x, 0.07, there.z), () => {
        burst(friend.position.clone().setY(2), 30, { speed: 5, size: 1.3 });
        then?.();
      });
      friend.stop = '';
      friend.back = home;
    },
    // Everybody is where he was at first, except who is standing here.
    tidy() {
      places.friends.forEach((one, i) => {
        if (!one.back) return;
        one.position.copy(one.back);
        one.back = null;
        one.stop = places.friends[i ^ 1].stop;
      });
    },
    party() {
      const { x, z } = behind(way, 2, zone);
      for (let i = -1; i < 2; i += 1) burst(new Vector3(x + i * 3, 5, z), 26, { speed: 7, life: 1.8, size: 1.6, fall: 5 });
    },
    snap: (id, colour) =>
      snapThing(stage.renderer, k, id, {
        ratio: stage.ratio(),
        px: 300,
        build: (kit, name) => (isKind(name) || TOWS.includes(name) ? buildTownCar(kit, name, colour) : buildCritter(kit, name)),
      }),
    // For the tests and for the buttons.
    state: () => ({ leg: way.trail[0], s: way.s, speed, going, at, goal, held, walk: walk?.id ?? null, view: look, side, info: stage.renderer.info.render }), // prettier-ignore
    jump(next) {
      way = { ...way, ...next };
      at = null;
      zone = null;
      held = null;
      cut = true;
      traffic.leave();
    },
    traffic,
    ratio: stage.ratio,
    dispose() {
      car.dispose();
      stage.dispose();
    },
  };
}
