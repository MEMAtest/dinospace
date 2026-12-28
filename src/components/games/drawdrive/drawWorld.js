import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Plane,
  Raycaster,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { bake, starShape } from '../../little/games/train/trainModels.js';
import { clamp, createStage, fitView, lerp } from '../dinos/stage.js';
import { TAU } from '../worldquest/questKit.js';
import { snapThing } from '../worldquest/questModels.js';
import { buildKart } from '../racer/raceModels.js';
import { buildEnd } from './drawEnds.js';
import { lookOf, makeLand } from './drawLand.js';
import { advance, boxOf, clearOf, isDot, layOut, lengthOf, makeTrip, reached, smoothLine } from './drawPath.js';
import { LIMIT } from './drawPlan.js';
import { STEP, makeRoads, samples } from './drawRoad.js';

const CAR = 1.35;
const turnTo = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
// How long the longest side of each kind of drawing is on the ground.
const SPAN = { road: 78, shape: 46, letter: 44, number: 44, word: 44, own: 70 };

// The land he draws on and drives over. `on` tells the game what has happened; nothing here
// ever moves by itself: the road grows only under a finger, and the car goes only while held.
export function createDrawWorld(canvas, { reduced = false, who = 'amari', on = () => {}, onLost } = {}) {
  let tick = () => {};
  const stage = createStage(canvas, { reduced, onLost, reach: 34, tick: (dt, clock) => tick(dt, clock) }),
    { scene, camera, k, own, solid, glow, burst, size, project } = stage,
    land = makeLand(stage),
    ray = new Raycaster(),
    floor = new Plane(new Vector3(0, 1, 0), 0),
    v2 = new Vector2(),
    v3 = new Vector3(),
    wantP = new Vector3(),
    wantL = new Vector3();
  // A whole name on a narrow screen is seen from very far away.
  camera.near = 1;
  camera.far = 1000;
  camera.updateProjectionMatrix();

  // ---- the car, the road roller and the light that shows the way ----------------------------------
  const cars = new Map(),
    car = new Group(),
    lamp = new Mesh(own(starShape()), own(new MeshBasicMaterial({ color: '#ff7a1a' }))),
    here = new Group(),
    ring = new Mesh(own(new TorusGeometry(1, 0.18, 8, 30)), own(new MeshBasicMaterial({ color: '#22c55e' }))),
    roller = new Group();
  k.drum(roller, 0.62, 0.62, 1.7, '#7c879c', 0.9, 0.62, 0).rotation.x = Math.PI / 2;
  k.box(roller, 1.7, 0.7, 1.3, '#ffc52e', -0.5, 0.95, 0, 0.12);
  k.box(roller, 0.9, 0.12, 1.4, '#ff8a2e', -0.65, 2.1, 0, 0.05);
  for (const z of [-0.58, 0.58]) for (const x of [-1, -0.3]) k.drum(roller, 0.05, 0.05, 0.8, '#ffffff', x, 1.7, z);
  for (const z of [-0.6, 0.6]) k.drum(roller, 0.5, 0.5, 0.36, '#2c3148', -0.95, 0.5, z).rotation.x = Math.PI / 2;
  bake(roller, solid, glow);
  roller.scale.setScalar(1.7);
  ring.rotation.x = -Math.PI / 2;
  here.add(ring);
  lamp.scale.setScalar(2.6);
  scene.add(car, roller, here, lamp);
  car.visible = roller.visible = here.visible = lamp.visible = false;
  function wear(id) {
    if (!cars.has(id)) {
      const built = buildKart(k, id, who),
        one = bake(built, solid, glow);
      cars.set(id, one);
      one.scale.setScalar(CAR);
    }
    car.clear();
    car.add(cars.get(id));
  }

  // ---- what is on the ground just now --------------------------------------------------------------
  const starGeo = own(starShape()),
    gold = own(new MeshStandardMaterial({ color: '#ffd21f', emissive: '#c98a00', roughness: 0.35 })),
    pad = own(new BoxGeometry(1.9, 0.06, 0.62)),
    pads = own(new MeshBasicMaterial({ color: '#35e0ff' }));
  let mode = 'rest', // rest, draw, free, drive, end
    kind = 'letter',
    roads = null,
    lines = [], // every line, as points on the ground
    starts = [0],
    box = { left: -20, right: 20, top: -20, bottom: 20 },
    now = 0, // the line he is drawing
    cursor = 0,
    held = false,
    grab = 'none',
    raw = [], // a line of his own, as it comes from the finger
    trip = null,
    stars = [],
    boosts = [],
    end = null,
    shown = 0,
    where = ['meadow', 1],
    was = null, // where his finger was last seen
    free = { bottom: 0.04, top: 0.14, left: 0.02, right: 0.02 },
    quiet = 0; // how long nothing has been touched
  const go = { s: 0, v: 0, held: false, yaw: 0, cam: 0, turbo: 0, drop: 0, got: 0, spin: 0, air: false };

  const groundAt = (x, y) => {
    v2.set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2);
    ray.setFromCamera(v2, camera);
    return ray.ray.intersectPlane(floor, v3) ? [v3.x, v3.z] : null;
  };
  // How many steps of ground one finger is wide, so that a small screen is not harder.
  const reachNow = () => {
    const a = groundAt(size.width / 2 - 28, size.height / 2),
      b = groundAt(size.width / 2 + 28, size.height / 2);
    return a && b ? clamp(Math.hypot(a[0] - b[0], a[1] - b[1]), 4, 9) : 5;
  };

  function wipe() {
    roads?.remove();
    roads = null;
    lines = [];
    stars.forEach(({ m }) => m.removeFromParent());
    boosts.forEach(({ g }) => g.removeFromParent());
    stars = [];
    boosts = [];
    end?.g.removeFromParent();
    end = null;
    trip = null;
    held = false;
    go.held = false;
    grab = 'none';
    raw = [];
    now = cursor = 0;
    car.visible = roller.visible = here.visible = lamp.visible = false;
  }
  const partOf = (n) => {
    let i = 0;
    while (i + 1 < starts.length && starts[i + 1] <= n) i += 1;
    return [starts[i], starts[i + 1] ?? lines.length];
  };
  function stand(thing, points, i, lift = 0) {
    const a = points[Math.max(0, i - 2)],
      b = points[Math.min(points.length - 1, i + 2)];
    thing.position.set(points[i][0], 0.2 + lift, points[i][1]);
    if (a[0] !== b[0] || a[1] !== b[1]) thing.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  }
  function ready() {
    const points = lines[now];
    cursor = 0;
    roller.visible = here.visible = true;
    stand(roller, points, 0);
    here.position.set(points[0][0], 0.35, points[0][1]);
    const [from, to] = partOf(now);
    roads.only(from, to);
    quiet = 0;
  }

  // ---- the end of the road, stars and boosts ----------------------------------------------------------
  function endSpot(last) {
    // Under a word on a tall screen there is much room, and beside it there is none.
    if (kind === 'word' && size.width < size.height)
      return { x: clamp(last[0], box.left + 16, box.right - 16), z: box.bottom + 48, big: 36 };
    const wide = kind === 'road' || kind === 'own' ? 7 : kind === 'word' ? 13 : 8;
    let best = null;
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * TAU,
        x = last[0] + Math.cos(a) * wide,
        z = last[1] + Math.sin(a) * wide,
        room =
          Math.min(kind === 'word' ? 14 : 9, clearOf(lines, x, z)) -
          Math.max(0, x - box.right - 6) * 0.2 -
          Math.max(0, box.left - 6 - x) * 0.2;
      if (!best || room > best.room) best = { x, z, room };
    }
    return best;
  }
  function furnish(item) {
    trip = makeTrip(lines);
    const last = lines.at(-1).at(-1),
      at = endSpot(last);
    const built = buildEnd(stage, item, at.big ?? (kind === 'word' ? 20 : 8.5));
    end = { ...built, at, t: -1 };
    end.g.position.set(at.x, 0.1, at.z);
    end.g.visible = false;
    scene.add(end.g);
    const every = trip.long > 220 ? 11 : 7.5;
    for (let s = every; s < trip.long - 4; s += every) {
      const p = trip.spot(s),
        m = new Mesh(starGeo, gold);
      m.scale.setScalar(1.25);
      m.position.set(p.x, p.y + 1.7, p.z);
      m.castShadow = true;
      scene.add(m);
      stars.push({ s, m, y: p.y + 1.7, gone: false });
    }
    // Blue arrows on the straight parts make him fast.
    let next = 26;
    for (let s = next; s < trip.long - 22; s += 2) {
      if (s < next) continue;
      const p = trip.spot(s),
        q = trip.spot(s + 9);
      const turn = Math.abs(Math.atan2(p.dx * q.dz - p.dz * q.dx, p.dx * q.dx + p.dz * q.dz));
      if (p.air || q.air || turn > 0.5) continue;
      const g = new Group();
      for (const x of [-0.9, 0.5])
        for (const z of [-1, 1]) {
          const b = new Mesh(pad, pads);
          b.position.set(x, 0, z * 0.62);
          b.rotation.y = z * 0.72;
          g.add(b);
        }
      g.position.set(p.x, 0.27, p.z);
      g.rotation.y = Math.atan2(-p.dz, p.dx);
      scene.add(g);
      boosts.push({ s, g, used: false });
      next = s + 46;
    }
  }

  // Nothing stands where the camera will be when he sets off.
  function behind() {
    const a = lines[0][0],
      b = lines[0][Math.min(8, lines[0].length - 1)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [a[0] - ((b[0] - a[0]) / d) * 8, a[1] - ((b[1] - a[1]) / d) * 8, 15];
  }

  // ---- driving -------------------------------------------------------------------------------------------
  function drive(dt) {
    const top = trip.long > 480 ? 34 : trip.long > 220 ? 23 : 17,
      left = trip.long - go.s,
      was = trip.spot(go.s);
    go.turbo = Math.max(0, go.turbo - dt);
    // In the air there is nothing to stop on: a jump always lands.
    const want = go.drop > 0 ? 0 : go.held || was.air ? Math.min(top + (go.turbo > 0 ? 10 : 0), 3 + left * 2.2) : 0;
    go.v = lerp(go.v, was.air ? Math.max(go.v, 12) : want, Math.min(1, dt * (go.held ? 2.4 : 4)));
    go.s = Math.min(trip.long, go.s + go.v * dt);
    const p = trip.spot(go.s);
    if (p.air && !go.air) on('jump');
    if (!p.air && go.air) {
      burst(v3.set(p.x, 0.4, p.z), 14, { colours: ['#ffffff', '#ffe9b0'], speed: 4, fall: 3, size: 1.6 });
      on('land');
    }
    go.air = p.air;
    const aim = p.dx || p.dz ? Math.atan2(-p.dz, p.dx) : go.yaw,
      sharp = Math.abs(Math.atan2(Math.sin(aim - go.yaw), Math.cos(aim - go.yaw)));
    go.yaw = turnTo(go.yaw, aim, Math.min(1, dt * (sharp > 2 ? 9 : 12)));
    go.cam = turnTo(go.cam, aim, Math.min(1, dt * 1.7));
    if (go.drop > 0) {
      go.drop = Math.max(0, go.drop - dt * 1.7);
      if (!go.drop) {
        burst(v3.set(p.x, 0.5, p.z), 18, { speed: 5 });
        on('landed');
      }
    }
    car.position.set(p.x, 0.2 + p.y + go.drop * go.drop * 16, p.z);
    car.rotation.set(0, go.yaw, p.air ? p.up * 0.4 : 0, 'YXZ');
    car.children[0]?.userData.wheels?.forEach((part) => {
      if (part.userData.roll) part.rotation.z -= (go.v * dt) / part.userData.roll / CAR;
    });
    if (go.v > 8 && !p.air && !reduced && Math.random() < dt * 26)
      burst(v3.set(p.x - Math.cos(go.yaw) * 1.9, 0.5, p.z + Math.sin(go.yaw) * 1.9), 1, {
        colours: go.turbo > 0 ? ['#35e0ff', '#ffffff'] : ['#ffffff', '#f1e2c0'],
        speed: 1.4,
        fall: -0.6,
        life: 0.7,
        size: 1.8,
      });
    for (const one of stars) {
      if (one.gone || Math.abs(one.s - go.s) > 1.7) continue;
      one.gone = true;
      one.m.visible = false;
      go.got += 1;
      burst(one.m.position, 9, { colours: ['#ffd21f', '#fff3b0'], speed: 4 });
      on('star', go.got);
    }
    for (const one of boosts) {
      if (one.used || Math.abs(one.s - go.s) > 1.4) continue;
      one.used = true;
      go.turbo = 1.1;
      on('boost');
    }
    if (left < 0.3 && !go.drop) {
      mode = 'end';
      go.held = false;
      go.v = 0;
      end.t = 0;
      end.g.visible = true;
      go.spin = 1;
      on('arrive', go.got);
    }
  }

  // ---- looking --------------------------------------------------------------------------------------------
  const fits = new Map(),
    fitted = (key, make) => {
      const aspect = size.width / size.height,
        id = [key, shown, aspect.toFixed(3), ...Object.values(free).map((v) => v.toFixed(3))].join('|');
      if (fits.get(key)?.id !== id)
        fits.set(key, { id, view: fitView({ aspect, free, fov: 42, from: 16, to: 700, ...make(aspect) }) });
      return fits.get(key).view;
    };
  const flat = (b, out = 0, y = 0) => [
    new Vector3(b.left - out, y, b.top - out),
    new Vector3(b.right + out, y, b.top - out),
    new Vector3(b.left - out, y, b.bottom + out),
    new Vector3(b.right + out, y, b.bottom + out),
  ];
  function aim(dt) {
    const tall = size.width / size.height < 0.85;
    if (mode === 'draw' || mode === 'free') {
      const [from, to] = mode === 'draw' ? partOf(now) : [0, 0],
        part = mode === 'draw' ? boxOf(lines.slice(from, to)) : box;
      const view = fitted(`draw${from}`, () => ({
        points: flat(part, mode === 'draw' ? 4.2 : 1),
        mid: new Vector3((part.left + part.right) / 2, 0, (part.top + part.bottom) / 2),
        way: 0,
        lean: Math.PI / 2 - 0.3,
      }));
      wantP.copy(view.p);
      wantL.copy(view.l);
      stage.look(`draw${from}`, wantP, wantL, dt, { seconds: 1, lift: 0 });
      return;
    }
    if (mode === 'end') {
      const big = end.at.big ?? 8.5,
        all = {
          left: Math.min(box.left, end.at.x - big / 2),
          right: Math.max(box.right, end.at.x + big / 2),
          top: Math.min(box.top, end.at.z - 3),
          bottom: Math.max(box.bottom, end.at.z + 2),
        };
      const view = fitted('end', () => ({
        points: [...flat(all, 2.6), new Vector3(end.at.x, big + 0.5, end.at.z)],
        mid: new Vector3((all.left + all.right) / 2, 0, (all.top + all.bottom) / 2),
        way: 0,
        lean: 0.8,
      }));
      wantP.copy(view.p);
      wantL.copy(view.l);
      stage.look('end', wantP, wantL, dt, { seconds: 1.5, lift: 3 });
      return;
    }
    if (mode !== 'drive') return;
    const p = car.position,
      y = Math.min(p.y, 6);
    if (kind === 'road' || kind === 'shape' || kind === 'own') {
      const back = tall ? 19 : 15;
      wantP.set(p.x - Math.cos(go.cam) * back, (tall ? 11 : 8.4) + y * 0.5, p.z + Math.sin(go.cam) * back);
      wantL.set(p.x + Math.cos(go.cam) * 6, 1 + y * 0.5, p.z - Math.sin(go.cam) * 6);
    } else {
      // A letter is always seen the way it is read, even when he drives back down it.
      wantP.set(p.x, (tall ? 25 : 18) + y * 0.3, p.z + (tall ? 22 : 18));
      wantL.set(p.x, y * 0.3, p.z - 1);
    }
    stage.look('drive', wantP, wantL, dt, { seconds: 1.3, lift: 3 });
  }

  tick = (dt, clock) => {
    quiet += dt;
    if (mode === 'drive') drive(dt);
    if (mode === 'draw') {
      const points = lines[now];
      ring.scale.setScalar(2.3 + (reduced ? 0 : Math.sin(clock * 5) * 0.35));
      here.visible = !held;
      if (!held) here.position.set(points[cursor][0], 0.35, points[cursor][1]);
      // After a little while a star runs along the line to show the way.
      const idle = quiet - 2.2;
      lamp.visible = !held && idle > 0 && !isDot(points);
      if (lamp.visible) {
        const rest = points.length - 1 - cursor,
          time = Math.max(1, (rest * STEP) / 26),
          f = reduced ? 0.5 : Math.min(1, (idle % (time + 0.5)) / time),
          p = points[cursor + Math.round(rest * f)];
        lamp.position.set(p[0], 1.2, p[1]);
        lamp.rotation.set(-Math.PI / 2 + 0.3, 0, clock * 2);
      }
    }
    stars.forEach((one, i) => {
      if (!one.gone) {
        one.m.rotation.y = clock * 2.4 + i * 0.4;
        one.m.visible = mode === 'drive' || mode === 'end';
      }
    });
    boosts.forEach(({ g }) => (g.visible = mode === 'drive'));
    if (end && end.t >= 0) {
      end.t += dt;
      end.parts.forEach((part, i) => {
        const t = clamp((end.t - 0.25 - i * 0.18) * 2.2, 0, 1),
          e = 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
        part.userData.big ??= part.scale.x;
        part.scale.setScalar(Math.max(0.001, part.userData.big * (reduced ? Math.min(1, t * 2) : e)));
        part.rotation.y = reduced ? 0 : Math.sin(clock * 1.6 + i) * 0.28;
      });
    }
    if (mode === 'end' && go.spin > 0) {
      go.spin = Math.max(0, go.spin - dt * 0.9);
      if (!reduced) {
        car.position.y = 0.2 + Math.abs(Math.sin(go.spin * TAU)) * 1.6;
        car.rotation.set(0, go.yaw + (1 - go.spin) * TAU, 0);
      }
    }
    // From high up there is no mist.
    scene.fog.near = mode === 'drive' ? 110 : 600;
    scene.fog.far = mode === 'drive' ? 330 : 900;
    land.tick(dt, clock, mode === 'drive' ? car.position : null, reduced);
    aim(dt);
    stage.shine(mode === 'drive' ? car.position : wantL);
  };

  // ---- lines under a finger -----------------------------------------------------------------------------------
  function draw(x, y) {
    const finger = groundAt(x, y),
      points = lines[now],
      reach = reachNow();
    if (!finger) return;
    if (isDot(points)) return;
    // A quick finger is only seen here and there, so everything between two places counts as well.
    const from = was ?? finger,
      many = clamp(Math.ceil(Math.hypot(finger[0] - from[0], finger[1] - from[1]) / 1.2), 1, 60);
    let next = cursor;
    for (let i = 1; i <= many; i += 1)
      next = advance(
        points,
        next,
        [from[0] + ((finger[0] - from[0]) * i) / many, from[1] + ((finger[1] - from[1]) * i) / many],
        reach,
        STEP,
      );
    was = finger;
    if (next === cursor) return;
    if (!reduced && Math.random() < 0.5)
      burst(v3.set(points[next][0], 0.5, points[next][1]), 2, {
        colours: ['#fff3c9', '#e9cf96'],
        speed: 2.4,
        fall: 2,
        life: 0.5,
        size: 1.5,
      });
    cursor = next;
    roads.show(now, cursor);
    stand(roller, points, cursor);
    if (reached(points, cursor, reach, STEP)) finishLine();
  }
  function finishLine() {
    roads.full(now);
    const p = lines[now].at(-1);
    burst(v3.set(p[0], 1, p[1]), 16, { speed: 5 });
    held = false;
    grab = 'spent'; // the finger must lift before the next line
    now += 1;
    if (now < lines.length) ready();
    else {
      mode = 'rest';
      roller.visible = here.visible = lamp.visible = false;
      roads.bare();
    }
    on('line', { left: lines.length - now });
  }
  // A road of his own is made again as it grows.
  let own1 = -1;
  function ownLine(done) {
    const line = smoothLine(raw);
    if (lengthOf(line) < 4) return false;
    if (own1 >= 0) roads.pop();
    own1 = roads.add(samples(line), { guide: false });
    roads.full(own1);
    if (done) {
      lines.push(samples(line));
      own1 = -1;
    }
    return true;
  }

  wear('racer');
  return {
    // A picture to draw. `lay` is the land it is on.
    // `done` of its lines are there already.
    show(item, { place = 'meadow', seed = 1, done = 0 } = {}) {
      wipe();
      shown += 1;
      kind = item.kind;
      const span = kind === 'word' ? SPAN.word * Math.max(1, (item.word.length - 0.4) * 0.72) : SPAN[kind];
      // On a tall screen a long road goes down the page.
      const upright = kind === 'road' && size.height > size.width,
        strokes = upright ? item.strokes.map((line) => line.map(([x, y]) => [-y, x])) : item.strokes;
      lines = layOut(strokes, span).map(samples);
      starts = item.starts;
      box = boxOf(lines);
      const last = lines.at(-1).at(-1),
        spot = endSpot(last);
      land.lay(kind === 'shape' ? 'sky' : place, lines, box, [[spot.x, spot.z, spot.big ? 15 : 6], behind()], seed);
      roads = makeRoads(stage, { rainbow: kind === 'shape', look: lookOf(place) });
      lines.forEach((line) => roads.add(line));
      for (let i = 0; i < done; i += 1) roads.full(i);
      now = done;
      if (now < lines.length) {
        mode = 'draw';
        ready();
      } else {
        now = 0;
        mode = 'rest';
        roads.bare();
      }
    },
    // An empty land for a road of his own; `old` are the lines he left there.
    blank({ place = 'meadow', seed = 1, old = [] } = {}) {
      wipe();
      shown += 1;
      kind = 'own';
      const wide = size.width >= size.height;
      where = [place, seed];
      box = wide ? { left: -44, right: 44, top: -24, bottom: 24 } : { left: -24, right: 24, top: -36, bottom: 36 };
      land.lay(
        place,
        [],
        { left: box.left - 14, right: box.right + 14, top: box.top - 14, bottom: box.bottom + 14 },
        [[0, 0, 200]],
        seed,
      );
      roads = makeRoads(stage, { look: lookOf(place) });
      own1 = -1;
      old.map(samples).forEach((line) => {
        lines.push(line);
        roads.full(roads.add(line, { guide: false }));
      });
      starts = [0];
      mode = 'free';
    },
    press(x, y) {
      quiet = 0;
      if (mode === 'free') {
        const at = groundAt(x, y);
        if (!at) return;
        if (lines.length >= LIMIT) {
          on('full');
          return;
        }
        held = true;
        raw = [at];
        return;
      }
      if (mode !== 'draw') return;
      const at = groundAt(x, y),
        p = lines[now][cursor];
      if (!at) return;
      if (Math.hypot(at[0] - p[0], at[1] - p[1]) > reachNow() * 1.6) {
        grab = 'none';
        return;
      }
      if (isDot(lines[now])) {
        finishLine();
        return;
      }
      held = true;
      grab = 'line';
      was = null;
      on('grab');
      draw(x, y);
    },
    slide(x, y) {
      quiet = 0;
      if (mode === 'free' && held) {
        const at = groundAt(x, y);
        if (!at || lengthOf(raw) > 420) return;
        const p = [clamp(at[0], box.left, box.right), clamp(at[1], box.top, box.bottom)],
          q = raw.at(-1);
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1) return;
        raw.push(p);
        ownLine(false);
        return;
      }
      if (mode !== 'draw' || grab === 'spent') return;
      if (held) draw(x, y);
      // A small finger that slides onto the start has taken hold of it too.
      else this.press(x, y);
    },
    release() {
      quiet = 0;
      grab = 'none';
      if (mode === 'free' && held) {
        held = false;
        if (ownLine(true)) on('own', lines.length);
        else if (own1 >= 0) {
          roads.pop();
          own1 = -1;
        }
        raw = [];
      }
      held = false;
    },
    // The car drops onto the start of the road.
    start(item) {
      if (!lines.length) return;
      if (!end) {
        // Trees and friends come once he has drawn his own road, so that they are never under it.
        if (kind === 'own') box = boxOf(lines);
        furnish(item);
        if (kind === 'own') land.lay(where[0], lines, box, [[end.at.x, end.at.z, 6], behind()], where[1]);
      }
      stars.forEach((one) => {
        one.gone = false;
        one.m.visible = true;
      });
      boosts.forEach((one) => (one.used = false));
      end.t = -1;
      end.g.visible = false;
      end.parts.forEach((part) => part.scale.setScalar(part.userData.big ?? part.scale.x));
      const p = trip.spot(0);
      Object.assign(go, {
        s: 0,
        v: 0,
        held: false,
        yaw: Math.atan2(-p.dz, p.dx),
        cam: Math.atan2(-p.dz, p.dx),
        turbo: 0,
        drop: 1,
        got: 0,
        spin: 0,
        air: false,
      });
      car.visible = true;
      mode = 'drive';
    },
    hold(down) {
      go.held = down && mode === 'drive';
    },
    party() {
      for (let i = 0; i < 3; i += 1)
        burst(v3.set(end.at.x + (i - 1) * 4, 6 + i, end.at.z), 24, { speed: 8, life: 1.7, size: 2, fall: 6 });
    },
    under(next) {
      free = next;
    },
    wear,
    lines: () => lines,
    // His own lines as they are kept: fewer points, and they are filled in again later.
    kept: () =>
      lines.map((line) =>
        line.filter((_, i) => i % 3 === 0 || i === line.length - 1).map(([x, z]) => [+x.toFixed(1), +z.toFixed(1)]),
      ),
    // Is a finger really drawing? A resting hand is not.
    busy: () => held && (mode !== 'free' || lengthOf(raw) >= 4),
    settled: stage.settled,
    // Where the hand should point: the start of the line, or the car.
    mark() {
      if (mode === 'free') return project(new Vector3(box.left * 0.45, 0, 0));
      const p = mode === 'draw' ? [lines[now][cursor][0], 0.3, lines[now][cursor][1]] : [car.position.x, 1.4, car.position.z];
      return project(new Vector3(...p));
    },
    // Where the hand slides to: a little further along the line, or across the empty land.
    ahead() {
      if (mode === 'free') return project(new Vector3(box.right * 0.45, 0, 0));
      const line = lines[now] ?? [[0, 0]],
        p = line[Math.min(line.length - 1, cursor + Math.round(15 / STEP))];
      return project(new Vector3(p[0], 0.3, p[1]));
    },
    dot: () => mode === 'draw' && isDot(lines[now]),
    picture(id, px = 220) {
      const url = snapThing(stage.renderer, k, `kart-${id}`, { ratio: stage.ratio(), px, build: () => buildKart(k, id, who) });
      stage.renderer.setClearColor('#000000', 1);
      return url;
    },
    state: () => ({
      mode,
      now,
      cursor,
      of: lines[now]?.length ?? 0,
      lines: lines.length,
      s: go.s,
      long: trip?.long ?? 0,
      v: go.v,
      got: go.got,
      drop: go.drop,
      air: go.air,
      held,
      info: stage.renderer.info.render,
    }),
    // For tests: where the rest of this line is on the screen.
    route: () => (lines[now] ?? []).slice(cursor).map(([x, z]) => project(new Vector3(x, 0.1, z))),
    dispose() {
      wipe();
      land.dispose();
      cars.forEach((one) => one.traverse((node) => node.geometry?.dispose()));
      stage.dispose();
    },
  };
}
