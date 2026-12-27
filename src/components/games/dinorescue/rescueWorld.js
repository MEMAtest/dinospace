import { CircleGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildCar } from '../garage/carModels.js';
import { createDino, DINO_SIZE } from '../dinos/dinoActor.js';
import { along, disc, landOf, makeLoop, plant, ribbon, sheet, water } from '../dinos/jungle.js';
import { clamp, createStage, fitView, lerp, odd, smooth } from '../dinos/stage.js';
import { DEEP, WIDE, makeCamp } from './rescueCamp.js';
import { snapPicture } from './rescuePictures.js';
import { CAGE, GAP, makeBridge, makeCage, makeForks } from './rescueStops.js';

const ROAD = 2.9,
  HIGH = 1.15, // how high the road climbs to the bridge
  AT = Object.freeze([0.16, 0.37, 0.58, 0.8]), // how far round the four stops are
  CAGE_SIDE = -10.5,
  SKY = ['day', 'sunset', 'day', 'night'];

const starOf = (size) => {
  const line = new Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? size * 0.5 : size;
    line[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  line.closePath();
  return new ExtrudeGeometry(line, { depth: 0.16, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 2 }).translate(
    0,
    0,
    -0.08,
  );
};

export function createRescueWorld(canvas, { reduced = false, who = 'amari', on = () => {}, onLost } = {}) {
  let bridgeAt = 0;
  const climb = (s) => HIGH * smooth(clamp(1 - (Math.abs(s - bridgeAt) - GAP / 2) / 13, 0, 1)),
    track = makeLoop({ a: 62, b: 43, wobble: 3.4, rise: climb }),
    L = track.long,
    stops = AT.map((f) => f * L);
  bridgeAt = stops[1];
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 22 }),
    { k, solid, glow, scene, burst, own } = stage;

  // ---- the land -------------------------------------------------------------------------------
  disc(stage, '#69bb55', 0, -0.06, 0, 320);
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.4,
      r = 20 + odd(i) * 95;
    disc(
      stage,
      ['#5fb150', '#76c560', '#58a94f'][i % 3],
      Math.cos(a) * r,
      -0.05 + i * 0.0006,
      Math.sin(a) * r * 0.8,
      9 + odd(i + 3) * 12,
      7 + odd(i + 5) * 9,
    );
  }
  const wet = water(stage),
    river = new Group(),
    mid = track.spot(bridgeAt),
    flow = sheet(stage, wet, GAP + 1.4, 190);
  river.position.set(mid.x, 0.03, mid.z);
  river.rotation.y = along(mid);
  flow.position.z = -76;
  for (const z of [-1, 1]) {
    const bank = sheet(stage, own(new MeshStandardMaterial({ color: '#d9b878', roughness: 1 })), 2, 190);
    bank.position.set(z * (GAP / 2 + 1.5), -0.012, -76);
    river.add(bank);
  }
  river.add(flow);
  scene.add(river);
  disc(stage, '#d9b878', -6, 0.005, -4, 25, 17);
  disc(stage, '#3fb8e8', -6, 0.036, -4, 23.4, 15.4, { roughness: 0.2 });
  const foam = [],
    white = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false })),
    streak = own(new CircleGeometry(1, 12));
  for (let i = 0; i < 16; i += 1) {
    const m = new Mesh(streak, white);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(0.13, 1.3, 1);
    m.position.set((odd(i) - 0.5) * GAP * 0.9, 0.03, 0);
    m.userData.z = odd(i + 20) * 60;
    river.add(m);
    foam.push(m);
  }
  // The road, with a gap where the bridge should be, and sloping sides where it climbs.
  const from = bridgeAt + GAP / 2,
    to = bridgeAt - GAP / 2 + L,
    high = (up) => (s) => climb(s % L) + up;
  ribbon(stage, track, {
    from,
    to,
    colour: '#a97c4c',
    across: [
      [-ROAD - 2.6, -0.03],
      [-ROAD - 0.35, high(0.015)],
      [ROAD + 0.35, high(0.015)],
      [ROAD + 2.6, -0.03],
    ],
  });
  ribbon(stage, track, {
    from,
    to,
    colour: '#e3c08a',
    across: [
      [-ROAD, high(0.05)],
      [ROAD, high(0.05)],
    ],
  });
  for (const x of [-1.05, 1.05])
    ribbon(stage, track, {
      from,
      to,
      colour: '#cfa66d',
      across: [
        [x - 0.24, high(0.065)],
        [x + 0.24, high(0.065)],
      ],
    });
  [stops[0], stops[2]].forEach((s) => {
    const p = track.spot(s - 4);
    disc(stage, '#a97c4c', p.x, 0.02, p.z, 15.5);
    disc(stage, '#e3c08a', p.x, 0.056, p.z, 14.8);
  });

  // ---- where he stops -----------------------------------------------------------------------------
  const fork = makeForks(stage, track),
    forks = { 0: fork(stops[0]), 2: fork(stops[2]) },
    bridge = makeBridge(stage, track, bridgeAt),
    cage = makeCage(stage, track, stops[3], CAGE_SIDE),
    campAt = track.spot(0, -(ROAD + DEEP + 4.5)),
    gate = track.spot(0),
    camp = makeCamp(stage, new Vector3(campAt.x, 0, campAt.z), Math.atan2(gate.x - campAt.x, gate.z - campAt.z));
  disc(stage, '#8ecf66', campAt.x, -0.02, campAt.z, WIDE + 5, DEEP + 5);
  disc(stage, '#a5d977', campAt.x, -0.01, campAt.z, WIDE + 2.4, DEEP + 2.6);
  {
    const p = track.spot(stops[3], CAGE_SIDE);
    disc(stage, '#a5d977', p.x, -0.015, p.z, CAGE + 2);
  }

  // ---- the jungle ------------------------------------------------------------------------------------
  const smoke = landOf(stage, { volcano: [-58, -148] });
  {
    const list = [],
      keep = [
        [campAt.x, campAt.z, WIDE + 6],
        ...[stops[0], stops[2]].map((s) => {
          const p = track.spot(s - 4);
          return [p.x, p.z, 16.5];
        }),
        ...[17, 27]
          .flatMap((back) => [stops[0] - back, stops[2] - back])
          .map((s) => {
            const p = track.spot(s);
            return [p.x, p.z, 13];
          }),
        ...[
          [stops[3], CAGE_SIDE, CAGE + 4.5],
          [stops[3], 6, 11],
          [bridgeAt, 9, 14],
          [bridgeAt + 9, -2, 8],
        ].map(([s, side, r]) => {
          const p = track.spot(s, side);
          return [p.x, p.z, r];
        }),
        [-6, -4, 22],
      ],
      line = Array.from({ length: 120 }, (_, i) => track.spot((i / 120) * L)),
      way = new Vector3(Math.sin(along(mid)), 0, Math.cos(along(mid))),
      free = (x, z, r) => {
        if (keep.some(([a, b, far]) => Math.hypot(a - x, b - z) < far + r * 0.4)) return false;
        if (line.some((p) => Math.hypot(p.x - x, p.z - z) < 5.6 + r)) return false;
        const dx = x - mid.x,
          dz = z - mid.z;
        return Math.abs(dx * way.z - dz * way.x) > GAP / 2 + 2 + r;
      },
      put = (id, x, z, size, seed, r) => free(x, z, r) && list.push([id, x, z, size, seed]);
    const many = stage.light ? 0.6 : 1;
    for (let i = 0; i < 260 * many; i += 1) {
      const a = i * 2.39996,
        r = 12 + Math.sqrt(i / (260 * many)) * 118;
      put(
        ['giant', 'palm', 'palm', 'giant', 'palm'][i % 5],
        Math.cos(a) * r,
        Math.sin(a) * r * 0.86,
        0.85 + odd(i) * 0.5,
        i,
        i % 5 === 0 || i % 5 === 3 ? 3 : 1.6,
      );
    }
    for (let i = 0; i < 300 * many; i += 1) {
      const side = (i % 2 ? 1 : -1) * (5 + odd(i) * 6),
        p = track.spot(odd(i + 70) * L, side);
      put(['fern', 'leaves', 'bloom', 'rock', 'fern', 'mushroom', 'bloom'][i % 7], p.x, p.z, 0.8 + odd(i + 4) * 0.6, i, 0.1);
    }
    plant(stage, list);
  }
  const sky = createDino(stage, 'ptero', { size: 2, seed: 4 });
  scene.add(sky.body);

  // ---- the jeep ----------------------------------------------------------------------------------------
  const jeep = new Group(),
    body = bake(buildCar(k, { body: 'jeep', colour: who === 'askia' ? 'Orange' : 'Gelb', driver: who }), solid, glow),
    under = new Mesh(
      own(new CircleGeometry(1, 28)),
      own(new MeshBasicMaterial({ color: '#1c2a18', transparent: true, opacity: 0.25, depthWrite: false })),
    );
  under.rotation.x = -Math.PI / 2;
  under.scale.set(2, 1.15, 1);
  under.position.y = 0.09;
  jeep.add(body, under);
  jeep.scale.setScalar(1.3);
  scene.add(jeep);
  const egg = new Group();
  {
    const shell = k.egg(egg, '#fff3d6', [0, 0.75, 0], [1.15, 1.5, 1.15]);
    shell.castShadow = true;
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4,
        y = -0.5 + (i / 8) * 1.05,
        r = Math.sqrt(Math.max(0.05, 1 - (y / 0.75) ** 2)) * 0.56;
      k.egg(egg, ['#4fc3ff', '#ff8a5c', '#8ad95f'][i % 3], [Math.cos(a) * r, 0.75 + y, Math.sin(a) * r], [0.22, 0.26, 0.22]);
    }
    bake(egg, solid, glow);
  }
  const go = { s: 0, side: 0, want: 0, speed: 0, held: false, until: 0, to: 0, lean: 0, y: 0, v: 0 };
  let mode = 'camp', // camp, drive, stop, glide
    here = -1, // which stop he is at; 4 is home
    glide = null,
    stars = [],
    captive = null,
    friend = null, // who is running beside the jeep
    carried = false,
    happy = false,
    beside = 0;
  const starShape = own(starOf(0.62)),
    gold = own(new MeshStandardMaterial({ color: '#ffd21f', emissive: '#c98a00', roughness: 0.35 })),
    // Puddles to splash through and bumps to jump over.
    puddles = [0.045, 0.225, 0.435, 0.655, 0.87].map((f, i) => {
      const s = f * L,
        p = track.spot(s, i % 2 ? 1.1 : -1.1);
      disc(stage, '#6fcff0', p.x, 0.075, p.z, 1.9, 1.5, { roughness: 0.15 });
      return { s, side: i % 2 ? 1.1 : -1.1, wet: false };
    }),
    bumps = [0.075, 0.275, 0.48, 0.71, 0.93].map((f) => {
      const s = f * L,
        p = track.spot(s),
        g = new Group();
      k.egg(g, '#c08d52', [0, 0, 0], [2.6, 0.9, ROAD * 1.9]);
      k.egg(g, '#ffe14a', [0, 0.1, 0], [1, 0.86, ROAD * 1.5]);
      bake(g, solid, glow);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = along(p);
      scene.add(g);
      return { s, over: false };
    });
  const stopFor = (i) => (i === 4 ? L - 1 : i === 1 ? bridgeAt - GAP / 2 - 3.4 : i === 3 ? stops[3] - 11 : stops[i] - 15.5);

  function dust(n) {
    const p = track.spot(go.s - 1.9, go.side + (Math.random() - 0.5) * 1.3);
    burst(new Vector3(p.x, p.y + 0.25, p.z), n, { colours: ['#e8cd9b', '#f6e6c4'], speed: 1.3, fall: -0.4, life: 0.8, size: 2 });
  }
  function drive(dt, now) {
    if (glide) {
      // He has chosen: the jeep takes the way he pressed.
      glide.t += dt / glide.time;
      const e = smooth(Math.min(1, glide.t));
      const s = lerp(glide.s0, glide.s1, e);
      go.speed = (s - go.s) / Math.max(dt, 0.001);
      go.s = s;
      go.side = glide.path ? glide.path(e) : lerp(glide.side0, glide.side1, e);
      if (glide.t >= 1) {
        const { done } = glide;
        glide = null;
        go.speed = 0;
        done?.();
      }
      return;
    }
    if (mode !== 'drive') {
      go.speed = lerp(go.speed, 0, Math.min(1, dt * 6));
      go.lean = lerp(go.lean, 0, Math.min(1, dt * 6));
      return;
    }
    const left = go.to - go.s,
      held = go.held || now < go.until,
      want = held ? Math.min(17, 1.4 + left * 1.3) : 0;
    go.speed = lerp(go.speed, want, Math.min(1, dt * (held ? 2 : 2.6)));
    go.s = Math.min(go.to, go.s + go.speed * dt);
    const aim = left < 10 ? 0 : friend ? Math.max(0, go.want) : go.want,
      dx = aim - go.side,
      step = Math.sign(dx) * Math.min(Math.abs(dx), 4 * dt * Math.min(1, go.speed / 5));
    go.side += step;
    go.lean = lerp(go.lean, clamp(step / Math.max(dt, 0.001) / 4, -1, 1), Math.min(1, dt * 8));
    if (go.speed > 5 && !reduced && go.y === 0 && Math.random() < dt * 22) dust(1);
    stars.forEach((one) => {
      if (one.gone) return;
      one.g.rotation.y = stage.clock() * 3;
      if (Math.abs(one.s - go.s) < 1.9 && Math.abs(one.side - go.side) < 1.8) {
        one.gone = true;
        one.g.visible = false;
        burst(one.g.position, 9, { colours: ['#ffd21f', '#fff3b0'], speed: 4 });
        on('star');
      }
    });
    puddles.forEach((one) => {
      const over = Math.abs(one.s - go.s) < 1.7 && Math.abs(one.side - go.side) < 2;
      if (over && !one.wet && go.speed > 3) {
        const p = track.spot(go.s, go.side);
        burst(new Vector3(p.x, 0.3, p.z), 30, { colours: ['#ffffff', '#8fe0ff', '#4fc3ee'], speed: 6, up: 1.5 });
        on('splash');
      }
      one.wet = over;
    });
    bumps.forEach((one) => {
      const over = Math.abs(one.s - go.s) < 1;
      if (over && !one.over && go.speed > 6 && go.y === 0) {
        go.v = reduced ? 2 : 6.4;
        on('jump');
      }
      one.over = over;
    });
    if (left < 0.25) {
      mode = 'stop';
      go.speed = 0;
      stars.forEach(({ g }) => g.removeFromParent());
      stars = [];
      on('arrive', here);
    }
  }
  function placeJeep(dt) {
    if (go.v || go.y) {
      go.v -= dt * 20;
      go.y = Math.max(0, go.y + go.v * dt);
      if (!go.y) {
        go.v = 0;
        dust(9);
      }
    }
    const p = track.spot(go.s, go.side),
      up = track.spot(go.s + 1).y - track.spot(go.s - 1).y,
      shake = reduced ? 0 : Math.sin(stage.clock() * 23) * 0.012 * Math.min(1, Math.abs(go.speed) / 8);
    jeep.position.set(p.x, p.y + 0.05 + shake + go.y, p.z);
    const heading = along(p) - (glide?.lean?.(smooth(Math.min(1, glide.t))) ?? go.lean * 0.25);
    jeep.rotation.set(0, heading, Math.atan2(up, 2) + clamp(go.v * 0.035, -0.2, 0.2), 'YXZ');
    body.rotation.x = go.lean * -0.05;
    under.visible = go.y < 0.5;
    body.userData.wheels.forEach((part) => {
      if (part.userData.roll) part.rotation.z -= (go.speed * dt) / part.userData.roll;
    });
    if (carried) {
      egg.position.copy(p).setY(p.y + 1.35 + go.y);
      const back = track.spot(go.s - 1.5, go.side);
      egg.position.x = back.x;
      egg.position.z = back.z;
      egg.rotation.z = reduced ? 0 : Math.sin(stage.clock() * 3) * 0.08;
    }
  }
  function animals(dt, clock) {
    if (captive) {
      captive.tick(dt, clock);
      if (mode === 'stop' && here === 3 && !happy && !reduced) captive.body.position.x += Math.sin(clock * 1.4) * 0.05;
    }
    if (friend) {
      beside = lerp(beside, 1, Math.min(1, dt * 0.8));
      const q = track.spot(go.s + 3.2, -4.3),
        dx = q.x - friend.x,
        dz = q.z - friend.z;
      friend.fast = 0;
      if (Math.hypot(dx, dz) > 0.25) {
        friend.to = [q.x, q.z];
        friend.speed = Math.max(2.2, go.speed * 1.15, Math.hypot(dx, dz) * 1.6);
      }
      friend.tick(dt, clock);
      if (go.speed > 6 && !reduced && Math.random() < dt * 9)
        burst(new Vector3(friend.x, 0.2, friend.z), 1, { colours: ['#e8cd9b'], speed: 1, fall: -0.4, size: 2 });
    }
    const a = clock * 0.12;
    sky.x = Math.cos(a) * 46;
    sky.z = Math.sin(a) * 34;
    sky.y = 21 + Math.sin(clock * 0.4) * 2;
    sky.turn = -a - Math.PI / 2;
    sky.tick(dt, clock);
  }

  // ---- looking ------------------------------------------------------------------------------------------
  const wantP = new Vector3(),
    wantL = new Vector3(),
    fits = new Map();
  let free = { bottom: 0.25, top: 0.12, left: 0.015 };
  function fitted(key, make) {
    const aspect = stage.size.width / stage.size.height,
      id = `${key}|${aspect.toFixed(3)}|${free.bottom.toFixed(3)}|${free.top.toFixed(3)}|${free.left.toFixed(3)}`;
    if (!fits.has(key) || fits.get(key).id !== id) fits.set(key, { id, view: fitView({ aspect, free, ...make(aspect) }) });
    return fits.get(key).view;
  }
  const low = () => stage.size.height < 470;
  function aim() {
    const aspect = stage.size.width / stage.size.height;
    if (mode === 'camp') {
      const view = fitted('camp', () => ({
        points: [camp.wide(-WIDE, 0, 5), camp.wide(WIDE, 0, 5), track.spot(1, 1.6), camp.wide(-9, 6, -6), camp.wide(9, 5.4, -6)],
        mid: camp.wide(0, 1.5, 0),
        way: camp.group.rotation.y,
        lean: aspect < 0.9 ? 0.5 : 0.36,
      }));
      wantP.copy(view.p);
      wantL.copy(view.l);
      if (!reduced) wantP.addScaledVector(camp.wide(1, 0, 0).sub(camp.wide(0, 0, 0)), Math.sin(stage.clock() * 0.22) * 1.1);
      return 'camp';
    }
    if (mode === 'drive') {
      const back = aspect < 0.8 ? 13.5 : 11,
        p = track.spot(go.s - back, go.side * 0.5),
        q = track.spot(go.s + 9, go.side * 0.4);
      wantP.set(p.x, (aspect < 0.8 ? 7.4 : 5.7) + jeep.position.y * 0.6, p.z);
      wantL.set(q.x, 0.9 + jeep.position.y * 0.6, q.z);
      return 'drive';
    }
    if (here === 0 || here === 2) {
      const p = track.spot(stops[here]),
        q = track.spot(stopFor(here), 0),
        view = fitted(`fork${here}`, () => ({
          points: [
            ...forks[here].corners(),
            // On a short screen the signs matter more than the whole jeep.
            ...(low()
              ? [track.spot(stops[here] - 9)]
              : [...[-2.4, 2.4].map((side) => track.spot(stopFor(here) - 2.6, side)), new Vector3(q.x, 2.6, q.z)]),
          ],
          mid: new Vector3((p.x + q.x) / 2, 2.6, (p.z + q.z) / 2),
          way: Math.atan2(-p.dx, -p.dz),
          lean: aspect < 0.9 ? 0.42 : 0.27,
        }));
      wantP.copy(view.p);
      wantL.copy(view.l);
      return `fork${here}`;
    }
    if (here === 1) {
      const view = fitted('bridge', () => ({
        points: bridge.corners(aspect < 0.9),
        mid: bridge.mid(),
        way: Math.atan2(-mid.dz, mid.dx),
        lean: aspect < 0.9 ? 0.95 : 0.8,
        from: 11,
      }));
      wantP.copy(view.p);
      wantL.copy(view.l);
      return 'bridge';
    }
    const tall = captive ? 3.2 * (DINO_SIZE[captive.id] ?? 1) * 0.92 : 3,
      view = fitted(`cage${tall.toFixed(1)}`, () => ({
        points: [...cage.corners(), cage.wide(0, tall, 0), cage.wide(-3, 0, CAGE / 2 + 2)],
        mid: cage.wide(0, 1.6, 0),
        way: cage.turn - 0.32,
        lean: 0.24,
      }));
    wantP.copy(view.p);
    wantL.copy(view.l);
    return 'cage';
  }
  function tick(dt, clock) {
    drive(dt, performance.now());
    placeJeep(dt);
    animals(dt, clock);
    foam.forEach((m) => {
      m.position.z = ((m.userData.z + clock * 3.4) % 60) - 36;
    });
    // The arches behind him are not drawn while the camera goes through them.
    Object.entries(forks).forEach(([i, one]) => {
      const eye = go.s - 11 - stops[i];
      one.show(!(mode === 'drive' && eye > -13 && eye < 6 && here !== Number(i)));
      one.tick(dt);
    });
    bridge.tick(dt, clock, happy);
    cage.tick(dt, clock);
    const nearCamp = mode === 'camp' || go.s < 34 || go.s > L - 60;
    camp.tick(dt, clock, nearCamp);
    if (!reduced && Math.random() < dt * 3)
      burst(smoke, 1, { colours: ['#d9d3d0', '#b9b3b3'], speed: 2, fall: -3.2, life: 4, size: 26 });
    const key = aim();
    stage.look(key, wantP, wantL, dt, { seconds: 1.5 });
    stage.shine(mode === 'camp' ? camp.wide(0, 0, 0) : here === 3 && mode !== 'drive' ? cage.wide(0, 0, 0) : jeep.position);
  }
  // Somebody is waiting in the cage from the moment he sets off.
  let locked = null;
  function lockUp(id, isEgg) {
    if (locked === `${id}${isEgg}` && !friend && !carried) return;
    locked = `${id}${isEgg}`;
    captive?.leave();
    captive = null;
    egg.removeFromParent();
    carried = false;
    cage.shut();
    if (isEgg) {
      cage.group.add(egg);
      egg.position.set(0, 0.1, 0);
      egg.rotation.set(0, 0, 0);
      egg.scale.setScalar(1.7);
      return;
    }
    captive = createDino(stage, id, { size: 0.92, seed: 2 });
    captive.x = -0.4;
    captive.z = -0.3;
    captive.turn = captive.face = -0.75;
    cage.group.add(captive.body);
  }
  const glideTo = (s1, time, more) =>
    new Promise((done) => {
      glide = { t: 0, time: reduced ? time * 0.6 : time, s0: go.s, s1, side0: go.side, side1: go.side, done, ...more };
    });
  // Out to one of the ways through, and back to the middle of the road after it.
  const swerve = (side, a, b) => ({
    path: (e) => side * smooth(clamp(e / a, 0, 1)) * (b ? 1 - smooth(clamp((e - b) / (1 - b), 0, 1)) : 1),
    lean: (e) => side * 0.09 * (e < a ? Math.sin((e / a) * Math.PI) : b && e > b ? -Math.sin(((e - b) / (1 - b)) * Math.PI) : 0),
  });

  return {
    // Home, with everybody he has rescued.
    camp(saved, eggs, look = 0) {
      stage.sky(SKY[look % SKY.length]);
      camp.fill(saved, eggs);
      Object.values(forks).forEach((one) => one.clear());
      mode = 'camp';
      here = -1;
      glide = null;
      go.s = 1;
      go.side = go.y = go.v = go.speed = 0;
      friend?.leave();
      friend = null;
      egg.removeFromParent();
      carried = false;
      happy = false;
      locked = null;
    },
    welcome: (key) => camp.welcome(key),
    cheer: (t) => camp.cheer(t),
    // Sets off for the next stop. `from` is the stop he has just finished, or -1.
    drive(i, { dino, egg: isEgg, from = i - 1 }) {
      if (i < 4) lockUp(dino, isEgg);
      glide = null;
      happy = false;
      go.s = from < 0 ? 1 : from === 1 ? bridgeAt + GAP / 2 + 2 : from === 3 ? stopFor(3) : stops[from] + 9;
      here = i;
      go.to = stopFor(i);
      go.want = go.side = 0;
      go.speed = 0;
      go.held = false;
      go.until = 0;
      stars.forEach(({ g }) => g.removeFromParent());
      stars = Array.from({ length: Math.min(7, Math.floor((go.to - go.s - 18) / 6)) }, (_, n) => {
        const s = go.s + 11 + n * 6,
          side = Math.sin(n * 1.15 + i * 2) * 1.6,
          p = track.spot(s, side, 1.05),
          g = new Mesh(starShape, gold);
        g.position.copy(p);
        scene.add(g);
        return { s, side, g, gone: false };
      });
      if (i === 4 && friend) {
        // He is already beside the jeep when they set off.
        const p = track.spot(go.s - 1, -4.6);
        [friend.x, friend.z, friend.turn, friend.face] = [p.x, p.z, along(p), null];
      }
      mode = 'drive';
    },
    hold(down, x = null) {
      go.held = down;
      if (down) go.until = performance.now() + 700;
      if (x !== null) go.want = clamp((x / stage.size.width - 0.5) * 5.6, -1.9, 1.9);
    },
    // How much of the screen the buttons take: bottom and top, 0 to 1.
    under(bottom, top, left = 0.015) {
      free = { bottom: clamp(bottom, 0.03, 0.56), top: clamp(top, 0.02, 0.3), left: clamp(left, 0.015, 0.4) };
    },
    signs(i, cards) {
      forks[i].set(cards);
      fits.delete(`fork${i}`);
    },
    async wrongWay(i, id) {
      const side = forks[i].side(id);
      forks[i].block(id);
      await glideTo(stops[i] - 5.4, 1.2, swerve(side, 0.85));
      go.v = 2.4;
      on('bump');
      const back = go.side;
      await glideTo(stopFor(i), 1.1, { path: (e) => back * (1 - e) });
    },
    async rightWay(i, id) {
      const side = forks[i].side(id);
      burst(track.spot(stops[i], side, 5), 26, { speed: 6 });
      await glideTo(stops[i] + 9, 2.3, swerve(side, 0.45, 0.72));
    },
    word(word, sounds, more) {
      bridge.set(word, sounds, more);
      fits.delete('bridge');
    },
    next: (i) => bridge.next(i),
    lay: (i, text) => bridge.lay(i, text),
    drop: (i, text) => bridge.drop(i, text),
    async cross() {
      happy = true;
      const p = bridge.friendAt();
      if (p) burst(p, 14, { colours: ['#ff5d8f', '#ff9fc0'], speed: 3, fall: -1.4, life: 1.3, size: 1.6 });
      await glideTo(bridgeAt + GAP / 2 + 2, 2);
    },
    rattle: () => cage.rattle(),
    async free() {
      cage.unlock();
      happy = true;
      await new Promise((done) => setTimeout(done, reduced ? 500 : 1300));
      if (captive) {
        captive.joy = 2.6;
        captive.roar = 1.6;
        captive.to = [0, CAGE / 2 + 1.6];
        captive.speed = 3;
        captive.face = null;
        burst(cage.wide(0, 3, 3), 20, { colours: ['#ff5d8f', '#ff9fc0', '#ffd23c'], speed: 4, fall: -1, life: 1.4, size: 1.6 });
      } else burst(egg.getWorldPosition(new Vector3()).setY(2), 24, { speed: 4 });
    },
    // Out of the cage and on to the road, to run beside the jeep.
    follow() {
      if (captive) {
        const p = captive.body.getWorldPosition(new Vector3());
        friend = captive;
        captive = null;
        scene.add(friend.body);
        friend.x = p.x;
        friend.z = p.z;
        friend.turn += cage.turn;
        friend.to = null;
      } else {
        scene.add(egg);
        egg.scale.setScalar(0.8);
        carried = true;
      }
    },
    // The boxes round the ways through, for his finger.
    boxes() {
      if (mode !== 'stop' || !forks[here]) return [];
      return forks[here].boxes().map(({ id, points }) => {
        const at = points.map(stage.project),
          x = Math.min(...at.map((p) => p.x)),
          y = Math.min(...at.map((p) => p.y));
        return { id, x, y, w: Math.max(...at.map((p) => p.x)) - x, h: Math.max(...at.map((p) => p.y)) - y };
      });
    },
    // Which dinosaur at home was touched.
    touch(x, y) {
      const near = camp
        .herd()
        .map((one) => {
          const p = stage.project(one.body.getWorldPosition(new Vector3()).add(new Vector3(0, one.big * 1.2, 0)));
          return { one, far: Math.hypot(p.x - x, p.y - y) };
        })
        .sort((a, b) => a.far - b.far)[0];
      if (!near || near.far > Math.max(64, stage.size.width / 13)) return null;
      near.one.joy = 1.6;
      near.one.roar = 1.3;
      burst(near.one.body.getWorldPosition(new Vector3()).add(new Vector3(0, near.one.big * 2.4, 0)), 9, {
        colours: ['#ff5d8f', '#ff9fc0'],
        speed: 2,
        fall: -1.4,
        life: 1.3,
        size: 1.5,
      });
      return near.one.id;
    },
    jeepAt: () => stage.project(jeep.position.clone().setY(jeep.position.y + 1.4)),
    settled: stage.settled,
    party() {
      for (let i = 0; i < 6; i += 1)
        burst(camp.wide((Math.random() - 0.5) * 20, 9, 2), 22, { speed: 9, life: 2.2, size: 2.4, fall: 6 });
    },
    snap: (id) => snapPicture(stage, id),
    state: () => ({
      mode,
      here,
      s: go.s,
      to: go.to,
      speed: go.speed,
      gliding: Boolean(glide),
      long: L,
      ratio: stage.ratio(),
      herd: camp.herd().map(({ key, x, z }) => [key, x, z]),
      info: { ...stage.renderer.info.render },
    }),
    dispose() {
      captive?.leave();
      friend?.leave();
      stage.dispose();
    },
  };
}
