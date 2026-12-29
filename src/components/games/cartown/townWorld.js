import { Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { arrowShape } from '../../little/games/train/trainModels.js';
import { buildCritter } from '../critters/critters.js';
import { createStage, smooth } from '../dinos/stage.js';
import { snapThing } from '../worldquest/questModels.js';
import { buildTownCar } from './carModels.js';
import { SIZE, TOWS } from './cars.js';
import { BAY, HALF, LEGS, MIDDLE, NODES, ZEBRAS, behind, goOn, onStreet, routeTo, spot, stopAt, stopOf } from './streets.js'; // prettier-ignore
import { isKind, makeOthers, makeOwn } from './townCars.js';
import { makeDriver } from './driver.js';
import { buildLand } from './townLand.js';
import { FRIEND_OUT, buildPlaces } from './townPlaces.js';
import { makeTraffic } from './traffic.js';

export const VIEWS = Object.freeze(['follow', 'cab', 'above']);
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
  const me = makeDriver(traffic, (name, what) => {
    if (name === 'crossed') {
      crossed(what);
      return;
    }
    if (name === 'stop') still = true;
    on(name, what);
  });
  let view = 'follow',
    asked = '',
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
  // ---- who wants to walk over the stripes? ------------------------------------------------------------------------------------
  const zebras = Object.fromEntries(
    ZEBRAS.map(({ id, street, part }) => {
      const ends = [-1, 1].map((one) => {
        const e = onStreet(street, MIDDLE[street].long * part, one * (HALF + 0.9));
        return new Vector3(e.x, 0.07, e.z);
      });
      return [id, { ends, now: 0 }];
    }),
  );
  const look2 = (g, from, there) => (g.rotation.y = Math.atan2(-(there.z - from.z), there.x - from.x));
  Object.entries(zebras).forEach(([id, { ends }]) => {
    places.walkers[id].position.copy(ends[0]);
    look2(places.walkers[id], ends[0], ends[1]);
  });
  function crossing() {
    const { walk } = me;
    if (!walk?.t) return;
    const { ends, now } = zebras[walk.id],
      g = places.walkers[walk.id],
      [from, there] = [ends[now], ends[1 - now]];
    g.busy = true;
    look2(g, from, there);
    g.position.lerpVectors(from, there, walk.t);
    g.position.y = 0.12 + (reduced ? 0 : Math.abs(Math.sin(walk.t * Math.PI * 7)) * 0.22);
  }
  function crossed(id) {
    const zebra = zebras[id],
      g = places.walkers[id],
      from = zebra.ends[zebra.now];
    zebra.now = 1 - zebra.now;
    g.busy = false;
    g.position.copy(zebra.ends[zebra.now]);
    look2(g, zebra.ends[zebra.now], from);
  }

  function ask() {
    const { way, zone, goal, chosen, going, leg, pick } = me,
      open = me.fork(),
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
    const { way, zone, at, speed, leg, pick } = me;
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
    me.tick(dt);
    crossing();
    const { way, speed, zone } = me;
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
      car.set(next);
      me.size(car.long(), SIZE[next.kind].top);
    },
    place(id) {
      me.place(id);
      cut = still = true;
    },
    go: me.go,
    fast: me.fast,
    under: (part) => (under = part),
    where: () => behind(me.way, 0, me.zone),
    route: (id) => routeTo(me.way, id)?.lanes ?? [],
    view(next) {
      view = next;
      still = false;
    },
    choose: me.choose,
    goal: me.aim,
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
      const { x, z } = behind(me.way, 2, me.zone);
      for (let i = -1; i < 2; i += 1) burst(new Vector3(x + i * 3, 5, z), 26, { speed: 7, life: 1.8, size: 1.6, fall: 5 });
    },
    snap: (id, colour) =>
      snapThing(stage.renderer, k, id, {
        ratio: stage.ratio(),
        px: 300,
        build: (kit, name) => (isKind(name) || TOWS.includes(name) ? buildTownCar(kit, name, colour) : buildCritter(kit, name)),
      }),
    // For the tests and for the buttons.
    state: () => ({ leg: me.way.trail[0], s: me.way.s, speed: me.speed, going: me.going, at: me.at, goal: me.goal, held: me.held, walk: me.walk?.id ?? null, view: look, side, info: stage.renderer.info.render }), // prettier-ignore
    jump(next) {
      me.jump(next);
      cut = true;
    },
    traffic,
    ratio: stage.ratio,
    dispose() {
      car.dispose();
      stage.dispose();
    },
  };
}
