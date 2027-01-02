import { Box3, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { arrowShape } from '../../little/games/train/trainModels.js';
import { createStage, smooth } from '../dinos/stage.js';
import { snapThing } from '../../shared/snap.js';
import { buildCritter } from '../critters/critters.js';
import { buildLand, heightAt } from './railLand.js';
import { makeRailToys } from './railToys.js';
import { makeLife } from './railLife.js';
import {
  MAP,
  SKY_STOP,
  bridgeAt,
  STOPS,
  behind,
  goOn,
  inTunnel,
  nextFork,
  nextStop,
  routeTo,
  spot,
  startAt,
  stopAt,
  stopOf,
} from './railMap.js';
import { DECK, buildPlaces } from './railPlaces.js';
import { makeTrain } from './railTrain.js';
import { CROSSING } from './roads.js';
import { ENGINES, WAGONS, buildVehicle } from './trainModels.js';

export const PACE = Object.freeze({ slow: 9.5, fast: 17 });
export const VIEWS = Object.freeze(['follow', 'cab', 'above']);
const ASK = 62, // from here on he can choose the way
  SLOW = 6, // how fast it goes before points where he has not chosen yet
  HIGH = 26; // how far from above
const crossing = (() => {
  // Where the road crosses its line.
  const { list } = MAP[CROSSING.line];
  return list.reduce((best, p) => (Math.abs(p.x - CROSSING.x) < Math.abs(best.x - CROSSING.x) ? p : best)).s;
})();
const DAY = { top: '#3f9ff0', low: '#d9f3ff', fog: '#c7ebf7', air: ['#ffffff', '#a8cf8d', 1.75], sun: ['#fff1cf', 2.5] };

// The world of the Big Railway. It never moves by itself: the train goes only after `go(true)`, and stops at every stop.
// `on(name, what)`: stop, leave, fork (the lines he can choose from, or null), chuff, tunnel, brake.
export function createRailWorld(canvas, { reduced = false, onLost, on }) {
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 30 }),
    { scene, camera, size, burst, own, k } = stage;
  scene.fog.near = 120;
  scene.fog.far = 420;
  camera.far = 700;
  stage.sky('rail-day', DAY);
  const land = buildLand(stage),
    places = buildPlaces(stage),
    life = makeLife(stage),
    toys = makeRailToys(stage, places.taken, (sound) => on('sound', sound)),
    train = makeTrain(stage),
    eye = new Vector3(),
    to = new Vector3(),
    wantEye = new Vector3(),
    wantTo = new Vector3(),
    p = {},
    front = {},
    q = {};
  let way = startAt(stopOf('shed')),
    speed = 0,
    going = false,
    pace = 'slow',
    view = 'follow',
    goal = null,
    chosen = null,
    asked = '',
    at = 'shed', // the stop where it stands
    dark = false,
    cut = true,
    look = 0,
    under = 0, // so much of the picture is behind buttons
    seen = '',
    still = true, // it looks at the platform, until he wants to see something else
    lean = -5; // to which side of the train the camera is

  // Green arrows on the line that he has chosen.
  const green = own(new MeshBasicMaterial({ color: '#22e07a', transparent: true, opacity: 0.95 })),
    arrows = Array.from({ length: 5 }, () => {
      const g = new Group(),
        one = new Mesh(own(arrowShape()), green);
      one.rotation.set(-Math.PI / 2, 0, 0);
      g.add(one);
      g.scale.setScalar(2.6);
      g.visible = false;
      scene.add(g);
      return g;
    });

  const pick = (lines) => {
    if (goal) {
      const route = routeTo(way, goal);
      if (route?.lines.length && lines.includes(route.lines[0])) return route.lines[0];
    }
    return chosen && lines.includes(chosen) ? chosen : lines[0];
  };
  function drive(dt) {
    const only = goal ?? null,
      stop = nextStop(way, way.trail[0] === 'sky' ? null : only),
      far = stop?.far ?? 999,
      fork = nextFork(way),
      // It asks when no other stop comes first, also while the train still stands there: then he has time to think.
      open = fork && fork.far < ASK && (!stop || stop.far > fork.far) ? fork.lines : null,
      sure = !open || Boolean(goal) || open.includes(chosen),
      top = going ? (sure ? PACE[pace] : Math.min(PACE[pace], SLOW)) : 0,
      want = Math.min(top, Math.sqrt(2 * 5.5 * Math.max(0, far - 0.05)));
    speed = want < speed ? Math.max(want, speed - (going ? 16 : 8) * dt) : Math.min(want, speed + 4.2 * dt);
    if (going || speed > 0.01) {
      const step = Math.min(speed * dt, far);
      way = goOn(way, step, pick);
      if (step > 0) at = null;
      // It stands at the platform.
      if (stop && far - step < 0.12) {
        const s = stopAt(stop.stop);
        way = { ...way, s };
        speed = 0;
        going = false;
        at = stop.stop.id;
        still = true;
        if (goal === at) goal = null;
        chosen = null;
        on('stop', at);
      }
    } else speed = 0;
    ask();
  }
  // At the next points: which ways are there, and which one will it take?
  function ask() {
    const stop = nextStop(way, way.trail[0] === 'sky' ? null : goal),
      fork = nextFork(way),
      open = fork && fork.far < ASK && (!stop || stop.far > fork.far) ? fork.lines : null,
      key = open ? `${open.join()}>${pick(open)}>${Boolean(goal)}` : '';
    if (key !== asked) {
      asked = key;
      on('fork', open && { lines: open, now: pick(open), sure: Boolean(goal) });
    }
    arrows.forEach((g, i) => {
      g.visible = Boolean(open);
      if (!open) return;
      const s = ((stage.clock() * (reduced ? 0 : 5) + i * 4) % 20) + 4;
      spot(pick(open), s, 0, 0.5, p);
      g.position.set(p.x, p.y, p.z);
      g.rotation.y = Math.atan2(-p.dz, p.dx) - Math.PI / 2;
    });
  }

  function watch(dt) {
    const tall = size.width < size.height,
      fov = tall ? 60 : 48;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const frame = `${size.width}x${size.height}x${under}`;
    if (frame !== seen) {
      seen = frame;
      if (under) camera.setViewOffset(size.width, size.height, 0, (size.height * under) / 2, size.width, size.height);
      else camera.clearViewOffset();
    }
    const line = way.trail[0],
      cave = inTunnel(line, way.s, 5) || (line === 'tunnel' && way.s > 40 && way.s < 106),
      tail = train.long();
    let mode = view;
    if (at && speed === 0 && (still || view === 'follow')) mode = 'stop';
    else if (cave) mode = 'cab';
    behind(way, 0, 0, 0, p);
    if (mode === 'cab') {
      behind(way, -0.6, 0, 0, q);
      wantEye.set(q.x, q.y + 2.7, q.z);
      const ahead = goOn(way, 14, pick);
      behind(ahead, 0, 0, 1.6, q);
      wantTo.set(q.x, q.y, q.z);
    } else if (mode === 'stop') {
      const stop = at === 'sky' ? { side: 1 } : stopOf(at),
        mid = behind(way, tall ? 2.6 : 4.6, 0, 0, q),
        away = tall ? 14.5 : 10.5,
        ahead = 8.5;
      wantTo.set(mid.x, mid.y + (tall ? 1.4 : 1.7), mid.z);
      wantEye.set(p.x - p.dz * -stop.side * away + p.dx * ahead, p.y + (tall ? 7.4 : 5.2), p.z + p.dx * -stop.side * away + p.dz * ahead); // prettier-ignore
    } else if (mode === 'above') {
      behind(way, 4, 0, 0, q);
      wantTo.set(q.x, q.y, q.z - 1);
      wantEye.set(q.x, q.y + HIGH * (tall ? 1.8 : 1.5), q.z + HIGH * 0.42);
    } else {
      // Behind it and a little to the side, from where he sees his train and the way.
      const by = STOPS.find((one) => one.line === line && way.s > stopAt(one) - 45 && way.s < stopAt(one) + 22);
      // On a bridge it goes out to the side, so that no tower or arch stands in the way.
      const over = bridgeAt(line, way.s, 16) ? 14 : 9;
      lean += ((by ? by.side * -over : lean > 0 ? over : -over) - lean) * Math.min(1, dt * 1.2);
      behind(way, tail * 0.55 + (tall ? 15 : 9), lean, 0, q);
      wantEye.set(q.x, p.y + (tall ? 11 : 8), q.z);
      // The whole train is in the picture, and the way before it.
      behind(way, tail * (tall ? 0.3 : 0.22), 0, 1.4, q);
      wantTo.set(q.x, q.y, q.z);
    }
    if (mode !== 'cab') wantEye.y = Math.max(wantEye.y, heightAt(wantEye.x, wantEye.z) + 2.4);
    // Into the tunnel and to a new place it jumps; otherwise it glides.
    const hard = cut || (mode === 'cab') !== (look === 'cab');
    const f = hard || mode === 'cab' ? 1 : 1 - Math.exp(-dt * (mode === 'stop' ? 2.2 : 3.2));
    eye.lerp(wantEye, f);
    to.lerp(wantTo, hard ? 1 : 1 - Math.exp(-dt * (mode === 'cab' ? 7 : mode === 'stop' ? 2.6 : 4.5)));
    cut = false;
    look = mode;
    camera.position.copy(eye);
    camera.lookAt(to);
    camera.updateMatrixWorld();
    if (cave !== dark) {
      dark = cave;
      if (cave) on('tunnel');
    }
    stage.shine(to.distanceTo(eye) > 30 ? to : new Vector3(p.x, p.y, p.z));
  }

  // ---- somebody gets in or out: a hop between the platform and the train --------------------------------------------------------
  const hops = [];
  let rider = null;
  const hop = (g, from, there, then) => hops.push({ g, from, there, then, t: 0 });
  function leap(dt) {
    for (const one of [...hops]) {
      one.t = Math.min(1, one.t + dt / 0.75);
      one.g.position.lerpVectors(one.from, one.there, smooth(one.t));
      one.g.position.y += Math.sin(one.t * Math.PI) * 1.7;
      if (one.t < 1) continue;
      hops.splice(hops.indexOf(one), 1);
      one.then?.();
    }
  }

  // He looks out of the carriage behind the engine, and everybody can see him.
  const box = new Box3();
  let high = 3;
  function seated() {
    const { g } = train.units()[1] ?? train.units()[0];
    g.position.set(0, 0, 0);
    g.rotation.set(0, 0, 0);
    g.updateMatrixWorld(true);
    high = box.setFromObject(g).max.y - 0.75;
  }
  const seat = (out) => {
    const { g } = train.units()[1] ?? train.units()[0];
    return out.set(0, high, 0).applyEuler(g.rotation).add(g.position);
  };
  function tick(dt, clock) {
    drive(dt);
    train.tick(dt, clock, way, speed, () => on('chuff', train.kind()));
    if (rider?.sits) {
      seat(rider.friend.position);
      rider.friend.rotation.set(0, (train.units()[1] ?? train.units()[0]).g.rotation.y + Math.PI / 2, 0);
    }
    const near = way.trail[0] === CROSSING.line && way.s > crossing - 40 && way.s < crossing + 1,
      over = train
        .units()
        .some(({ g }) => Math.hypot(g.position.x - CROSSING.x, g.position.z - CROSSING.z) < 5.4 && g.position.y < 5);
    life.tick(dt, clock, (near && at !== 'shed') || over);
    land(dt);
    places.tick(dt, clock);
    toys.tick(dt, clock, behind(way, 1, 0, 0, front), speed);
    leap(dt);
    watch(dt);
  }

  return {
    setTrain(next) {
      train.set(next);
      seated();
    },
    // Puts the train at a stop.
    place(id) {
      way = startAt(id === 'sky' ? SKY_STOP : stopOf(id));
      if (id === 'sky') way = { trail: ['sky', 'sky'], s: stopAt(SKY_STOP) };
      speed = 0;
      going = false;
      chosen = goal = null;
      at = id;
      cut = still = true;
    },
    go(yes) {
      if (yes && at) on('leave', at);
      going = yes;
    },
    pace: (next) => (pace = next),
    under: (part) => (under = part),
    // Where the front of the train is, for the map.
    where: () => spot(way.trail[0], way.s),
    route: (id) => routeTo(way, id)?.lines ?? [],
    view(next) {
      view = next;
      still = false;
    },
    choose(line) {
      chosen = line;
      goal = null;
    },
    goal(id) {
      goal = id && routeTo(way, id) ? id : null;
    },
    toot() {
      train.puff(1.5);
      train.puff(1.2);
    },
    // Who stands on this platform and could come along?
    waiting: (id) => places.friends.find((one) => one.stop === id && one.visible)?.who ?? null,
    board(id, then) {
      const friend = places.friends.find((one) => one.stop === id && one.visible);
      if (!friend) return;
      rider = { friend, home: friend.position.clone(), sits: false };
      hop(friend, friend.position.clone(), seat(new Vector3()), () => {
        if (rider?.friend !== friend) return;
        rider.sits = true;
        burst(friend.position.clone(), 14, { speed: 3 });
        then?.();
      });
    },
    // He was on the train already when the game was opened.
    seat(from) {
      const friend = places.friends.find((one) => one.stop === from);
      if (!friend) return;
      rider = { friend, home: friend.position.clone(), sits: true };
    },
    // He arrives: out on this platform, and later he is at home again.
    alight(id, then) {
      if (!rider) return;
      const { friend, home } = rider,
        stop = stopOf(id),
        there = spot(stop.line, stopAt(stop) + 1.9, stop.side * 2.5, DECK);
      rider = null;
      friend.rotation.set(0, Math.atan2(there.dx * stop.side, there.dz * stop.side), 0);
      hop(friend, friend.position.clone(), new Vector3(there.x, there.y, there.z), () => {
        burst(friend.position.clone().setY(friend.position.y + 2), 30, { speed: 5, size: 1.3 });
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
      const { x, y, z } = behind(way, 4);
      for (let i = -1; i < 2; i += 1) burst(new Vector3(x + i * 4, y + 6, z), 26, { speed: 7, life: 1.8, size: 1.6, fall: 5 });
    },
    snap: (id, colour) =>
      snapThing(stage.renderer, k, id, {
        ratio: stage.ratio(),
        px: 300,
        build: (kit, name) => ((ENGINES[name] ?? WAGONS[name]) ? buildVehicle(kit, name, colour) : buildCritter(kit, name)),
      }),
    // For the tests and for the buttons.
    state: () => ({
      line: way.trail[0],
      s: way.s,
      speed,
      going,
      at,
      goal,
      view: look,
      pace,
      long: train.long(),
      pictures: scene.children.length,
      toys: toys.spots(),
      info: { ...stage.renderer.info.render },
    }),
    jump(next) {
      way = { ...way, ...next };
      at = null;
      cut = true;
    },
    cars: life.cars,
    ratio: stage.ratio,
    dispose() {
      train.dispose();
      stage.dispose();
    },
  };
}
