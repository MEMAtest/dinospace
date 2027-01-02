import {
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { bake, unbake } from '../train/trainModels.js';
import { isLightDevice, sharpness } from '../../../shared/graphics.js';
import { questKit } from '../../../games/worldquest/questKit.js';
import { buildCritter } from '../../../games/critters/critters.js';
import { HOMES, rollOn } from '../rescueStreetPlan.js';
import { JOBS } from './jobs/index.js';
import { jobTools } from './jobs/jobTools.js';
import { createBits } from './streetBits.js';
import { LOOK, paintSky, setDusk } from './streetLook.js';
import {
  FLOOR,
  FRONT,
  GLASS_COLOUR,
  LADDER,
  NOZZLE,
  PIVOT,
  SEATS,
  SIDE,
  buildCannon,
  buildEngine,
  buildHouse,
  buildLadder,
  buildLamp,
  buildPaneIn,
  buildShutter,
  buildStation,
  buildTower,
  floorAt,
  numberPlate,
  slotAt,
} from './streetModels.js';
import { glossy, brightRoom } from '../../../shared/polish.js';
import { ground } from '../../../shared/texture.js';

const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, low, high) => Math.min(high, Math.max(low, v)),
  smooth = (t) => t * t * (3 - 2 * t);
const odd = (n) => {
  const x = Math.sin(n * 91.7 + 4.3) * 43758.5453;
  return x - Math.floor(x);
};
const GAP = 36,
  HOUSE_Z = -5.2,
  LANE_Z = 1.5,
  KIND = { kitten: 'cat', puppy: 'dog', bunny: 'bunny', chick: 'chick', panda: 'panda' };
// One long street. Nothing is swapped when the engine stops: the camera only
// moves closer, so the same engine sprays, lifts and drives on.
export function createStreetWorld(canvas, { reduced = false, on = () => {}, onLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false }),
    light = isLightDevice();
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    alive = true,
    raf = 0,
    before = performance.now(),
    frames = 0,
    slow = 0,
    clock = 0,
    mode = 'idle',
    gentle = false;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = PCFShadowMap;
  const k = questKit(),
    low = questKit({ low: true }),
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    };
  const solid = own(glossy()),
    glow = own(new MeshBasicMaterial({ vertexColors: true })),
    flat = own(new MeshStandardMaterial({ roughness: 0.95 }));
  const scene = new Scene(),
    camera = new PerspectiveCamera(38, 1, 0.1, 300),
    air = new HemisphereLight('#ffffff', '#c9d8a8', 1.8),
    sun = new DirectionalLight('#fff4d8', 2.4);
  sun.castShadow = !light;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 70 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(air, sun, sun.target);
  own(brightRoom(renderer, scene, air));
  const skies = new Map(),
    sky = (id) => {
      if (!skies.has(id)) skies.set(id, own(paintSky(id, odd)));
      return skies.get(id);
    };

  const { burst, sparks, ...bits } = createBits(scene, reduced),
    m4 = new Matrix4(),
    still = new Quaternion(),
    v3 = new Vector3();
  const JET = 34,
    jet = new InstancedMesh(own(new SphereGeometry(0.17, 8, 6)), own(new MeshBasicMaterial({ color: '#8fe0ff' })), JET);
  jet.frustumCulled = false;
  jet.visible = false;
  scene.add(jet);

  // ---- the engine ------------------------------------------------------------------------
  const engine = new Group();
  scene.add(engine);
  let body = null,
    cannon = null,
    ladder = null,
    slides = [],
    lamps = [],
    riders = [];
  const blob = own(new CircleGeometry(1, 30)),
    under = new Mesh(blob, own(new MeshBasicMaterial({ color: '#101a3a', transparent: true, opacity: 0.24, depthWrite: false })));
  under.rotation.x = -Math.PI / 2;
  under.scale.set(3.7, 1.5, 1);
  under.position.y = 0.05;
  engine.add(under);
  function dress(driver) {
    if (body) return;
    body = bake(buildEngine(k, driver), solid, glow);
    engine.add(body);
    cannon = bake(buildCannon(k), solid, glow);
    cannon.position.set(...NOZZLE);
    engine.add(cannon);
    ladder = bake(buildLadder(k, '#dfe6f5'), solid, glow);
    // Three more lengths, each a little narrower, slide out of one another as far as they are needed.
    slides = [
      ['#ffcf2e', 0.5],
      ['#dfe6f5', 0.39],
      ['#ffcf2e', 0.28],
    ].map(([colour, wide], i) => {
      const one = bake(buildLadder(k, colour, LADDER, wide), solid, glow);
      one.position.y = 0.07 * (i + 1);
      ladder.add(one);
      return one;
    });
    ladder.position.set(...PIVOT);
    ladder.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
    engine.add(ladder);
    lamps = [
      ['#5cc8ff', -0.6],
      ['#ff5d5d', 0.6],
    ].map(([c, z]) => {
      const one = bake(buildLamp(k, c), solid, glow);
      one.position.set(1.3, 3.6, z);
      engine.add(one);
      return one;
    });
  }
  const pet = (id) => {
    const g = bake(buildCritter(k, KIND[id] ?? 'cat'), solid, glow);
    g.rotation.y = -Math.PI / 2;
    return g;
  };
  const swing = (g, speed, joy = false) =>
    g.userData.wheels?.forEach((part) => {
      const { swing: s, arm } = part.userData;
      if (!s || reduced) return;
      if (joy && arm) part.rotation.x = -arm * (2.2 + Math.sin(clock * 8 + arm) * 0.35);
      else part.rotation[s[0]] = Math.sin(clock * s[2] * speed + s[3]) * s[1];
    });
  function seat(g, i) {
    const [x, y, z] = SEATS[i % SEATS.length];
    g.removeFromParent();
    g.scale.setScalar(0.72);
    g.position.set(x, y, z);
    g.rotation.set(0, -Math.PI / 5, 0);
    engine.add(g);
    riders.push(g);
  }

  // ---- the street ---------------------------------------------------------------------------
  let street = null,
    look = LOOK.day;
  const homeX = (i) => i * GAP,
    stopX = (i) => (i === HOMES ? homeX(i) - 1 : homeX(i) - 6);
  function clear() {
    riders.forEach((g) => {
      unbake(g);
      g.removeFromParent();
    });
    riders = [];
    if (street) {
      street.group.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
      });
      street.kept.forEach((one) => one.dispose());
      street.group.removeFromParent();
      street = null;
    }
    bits.still();
    jet.visible = false;
  }
  const stand = (group, g, x, y, z, turn = 0, size = 1) => {
    g.position.set(x, y, z);
    g.rotation.y = turn;
    g.scale.setScalar(size);
    group.add(g);
    return g;
  };
  function build({ n, name, homes, stop, out }) {
    clear();
    look = LOOK[name];
    const group = new Group(),
      snow = name === 'snow',
      from = -70,
      to = homeX(HOMES) + 70,
      long = to - from,
      mid = (from + to) / 2;
    street = { group, kept: [], homes: [], stop, n };
    scene.add(group);
    scene.background = sky(name);
    scene.fog = new Fog(look.fog, 46, 120);
    air.color.set(look.air[0]);
    air.groundColor.set(look.air[1]);
    air.intensity = look.air[2];
    sun.color.set(look.sun[0]);
    sun.intensity = look.sun[1];
    dusk = 0;
    scene.backgroundIntensity = 1;
    const slab = (colour, z, deep, y) => {
      const paint = flat.clone();
      ground(own, paint, paint.color.set(colour));
      street.kept.push(paint);
      const m = new Mesh(
        k.shape(`slab${long},${deep}`, () => new PlaneGeometry(long, deep)),
        paint,
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(mid, y, z);
      m.receiveShadow = true;
      group.add(m);
    };
    slab(look.land, 0, 130, -0.02);
    slab(look.path, -2.1, 1.8, 0.03);
    slab(look.path, 5.4, 1.4, 0.03);
    slab(look.road, 1.75, 5.9, 0.02);
    const model = (id, i) => {
      const g = new Group();
      SIDE[id](low, g, snow, i);
      return g;
    };
    for (let x = from, c = 0; x < to; x += GAP, c += 1) {
      const all = new Group();
      for (let i = 0; i < GAP / 3; i += 1) k.pane(all, 1.5, 0.03, 0.16, '#ffffff', x + i * 3, 0.04, 1.75);
      for (let i = 0; i < 4; i += 1) {
        const s = c * 20 + i;
        stand(
          all,
          model(i % 2 ? 'cottage' : 'tree', s),
          x + i * 9 + odd(s) * 3,
          0,
          -17 - odd(s + 3) * 9,
          0,
          1 + odd(s + 1) * 0.35,
        );
        stand(all, model('tree', s), x + i * 9 + 5, 0, -11.5 - odd(s + 6) * 3, 0, 0.85 + odd(s + 5) * 0.4);
      }
      // Between two homes, never in front of one.
      const gap = x + 70 - GAP * 2 + GAP / 2 + homeX(0) + 2;
      for (const [id, dx, z, size] of [
        ['fence', -4.2, -3.6, 1],
        ['tree', -1.8, -5.4, 1],
        ['bush', 0.6, -3.8, 1.1],
        ['lamp', 2.4, -3.2, 1],
        ['hydrant', 4.2, -2.1, 1],
        ['bush', 5.6, -4.4, 1],
        ['bush', -7, 7.4, 1],
        ['bush', 8, 7.6, 0.9],
        ['tree', 3, -8.5, 1.2],
      ])
        stand(all, model(id, c), gap + dx, 0, z, 0, size);
      bake(all, solid, glow);
      group.add(all);
    }
    for (let i = 0; i < 12; i += 1) {
      const hill = k.put(
        group,
        k.shape('hill', () => new SphereGeometry(0.5, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2)),
        snow ? '#dfeaf8' : new Color(look.land).multiplyScalar(0.86).getStyle(),
        from + i * 24,
        -3,
        -52 - (i % 3) * 8,
      );
      hill.scale.set(44, 22 + (i % 4) * 5, 24);
      hill.castShadow = false;
    }
    for (let i = 0; i < 9 && name !== 'night'; i += 1) {
      const cloud = new Group();
      for (let j = 0; j < 4; j += 1)
        low.ball(cloud, 2, low.paint('#ffffff', true), j * 2.3 - 3.4, Math.sin(j * 2) * 0.7, 0).scale.y = 0.62;
      bake(cloud, solid, glow);
      stand(group, cloud, from + 20 + i * 30, 17 + odd(i) * 6, -40);
    }
    homes.forEach((home, i) => street.homes.push(makeHome(group, home, i, i < stop, i === stop ? out : [])));
    const base = bake(buildStation(k), solid, glow);
    stand(group, base, homeX(HOMES), 0, HOUSE_Z - 0.6);
    street.doors = [-3.4, 3.4].map((x) =>
      stand(group, bake(buildShutter(k), solid, glow), homeX(HOMES) + x, 3.8, HOUSE_Z + 1.78),
    );
    homes.slice(0, stop).forEach((home, i) => seat(pet(home.pet.id), i));
  }
  function makeHome(group, home, i, safe, out) {
    const x = homeX(i),
      one = { x, home, fires: [], pets: [], safe, job: null };
    if (JOBS[home.kind]) {
      one.job = JOBS[home.kind](
        tools.forHome(group, x, () => here() === one && mode === 'job', street),
        home,
        safe,
      );
      stand(group, bake(buildHouse(k, home.colour, one.job.busyWindows ?? []), solid, glow), x, 0, HOUSE_Z);
      return one;
    }
    if (home.kind === 'fire') {
      const slots = home.fires.map(({ slot }) => slot);
      stand(group, bake(buildHouse(k, home.colour, slots), solid, glow), x, 0, HOUSE_Z);
      for (const slot of slots) {
        const [fx, fy] = slotAt(slot),
          at = new Vector3(x + fx, fy, HOUSE_Z + FRONT),
          gone = safe || out.includes(slot),
          dark = bake(buildPaneIn(k, '#3a2b52'), solid, glow),
          bright = bake(buildPaneIn(k, GLASS_COLOUR), solid, glow);
        stand(group, dark, at.x, at.y, at.z);
        stand(group, bright, at.x, at.y, at.z);
        dark.visible = !gone;
        bright.visible = gone;
        const flame = new Group(),
          tongues = [
            // Three layers, each with a big tongue and two small ones beside it
            ['#ff5a1f', 0.46, 1.7, -0.05, 0],
            ['#ff5a1f', 0.3, 1.1, -0.08, -0.36],
            ['#ff5a1f', 0.28, 0.9, -0.08, 0.38],
            ['#ff9d2a', 0.34, 1.25, 0.14, 0],
            ['#ff9d2a', 0.2, 0.74, 0.12, -0.3],
            ['#ff9d2a', 0.18, 0.6, 0.12, 0.31],
            ['#ffe25a', 0.21, 0.78, 0.3, 0],
            ['#fff6c0', 0.11, 0.36, 0.42, 0],
          ].map(([c, w, h, z, x]) => {
            const t = k.turned(
              flame,
              `flame${c}${w}`,
              k.paint(c, true),
              [
                [0, -0.52],
                [w * 0.72, -0.46],
                [w * 1.05, -0.18],
                [w * 0.82, h * 0.2 - 0.12],
                [w * 0.3, h * 0.45 - 0.1],
                [0, h * 0.68 - 0.1],
              ],
              18,
            );
            t.position.set(x, 0, z);
            t.castShadow = false;
            return t;
          });
        stand(group, flame, at.x, at.y - 0.1, at.z + 0.32);
        flame.visible = !gone;
        one.fires.push({ slot, at, dark, bright, flame, tongues, heat: gone ? 0 : 1, seed: slot * 1.7 });
      }
      return one;
    }
    const floors = home.animals.length;
    stand(group, bake(buildTower(k, home.colour, floors), solid, glow), x, 0, HOUSE_Z);
    home.animals.forEach((animal, floor) => {
      const y = floorAt(floor),
        at = new Vector3(x + 0.55, y, HOUSE_Z + FRONT + 0.2),
        map = numberPlate(floor + 1);
      street.kept.push(map);
      const paint = new MeshBasicMaterial({ map, transparent: true });
      street.kept.push(paint);
      const plate = new Mesh(
        k.shape('plate', () => new CircleGeometry(0.62, 30)),
        paint,
      );
      plate.position.set(x - 1.55, y, HOUSE_Z + 1.96);
      group.add(plate);
      const g = pet(animal.id);
      stand(group, g, at.x, y - 0.88, at.z - 0.05, -Math.PI / 2, 0.98);
      if (safe && floor === home.targetFloor - 1) g.visible = false;
      one.pets.push({ g, floor, at, joy: 0, no: 0, glow: 0 });
    });
    return one;
  }

  // ---- one thing at a time ------------------------------------------------------------------
  const trip = { p: 0, speed: 0, held: false, until: 0, from: 0, to: 1, stop: 0, rolling: 0 };
  let aim = null,
    spraying = false,
    climb = null,
    dusk = 0,
    hop = null,
    party = 0,
    wet = 0;
  function setTrip(stop, arrived) {
    trip.stop = stop;
    trip.from = stop === 0 ? stopX(0) - GAP * 0.72 : stopX(stop - 1);
    trip.to = stopX(stop);
    trip.p = arrived ? 1 : 0;
    trip.speed = 0;
    trip.held = false;
    trip.until = 0;
    engine.position.set(lerp(trip.from, trip.to, trip.p), 0, LANE_Z);
  }
  const here = () => street?.homes[trip.stop],
    nozzle = (out = new Vector3()) => out.set(...NOZZLE).add(engine.position);
  function drive(dt, now) {
    if (mode !== 'drive') {
      trip.rolling = lerp(trip.rolling, 0, Math.min(1, dt * 8));
      return;
    }
    const held = trip.held || now < trip.until;
    trip.speed = rollOn(trip.speed, trip.p, held, dt, reduced);
    const was = engine.position.x;
    trip.p = Math.min(1, trip.p + trip.speed * 0.62 * dt);
    engine.position.x = lerp(trip.from, trip.to, trip.p);
    trip.rolling = (engine.position.x - was) / Math.max(dt, 0.001);
    if (trip.rolling > 4 && Math.random() < dt * 9)
      burst(v3.set(engine.position.x - 3, 0.3, LANE_Z).clone(), 2, {
        colours: look === LOOK.snow ? ['#ffffff'] : ['#e6e2da', '#ffffff'],
        speed: 1.4,
        fall: 0.5,
        life: 0.7,
        size: 1.5,
      });
    if (trip.p >= 1) {
      mode = 'wait';
      on('arrive');
    }
  }
  function hose(dt) {
    const one = here(),
      list = one?.fires ?? [];
    if (mode !== 'fire') {
      jet.visible = false;
      cannon.rotation.set(
        0,
        lerp(cannon.rotation.y, 0, Math.min(1, dt * 4)),
        lerp(cannon.rotation.z, 0, Math.min(1, dt * 4)),
        'YXZ',
      );
      return;
    }
    list.forEach((f) => {
      if (f.heat <= 0) return;
      const near = spraying && aim ? Math.hypot(aim.x - f.at.x, aim.y - f.at.y) : 9;
      if (near < 1.7) f.heat -= dt / (gentle ? 0.8 : 1);
      else if (f.heat < 1) f.heat = Math.min(1, f.heat + dt * 0.02);
      if (f.heat <= 0) {
        f.heat = 0;
        f.flame.visible = false;
        f.dark.visible = false;
        f.bright.visible = true;
        burst(f.at.clone().add(new Vector3(0, 0, 0.6)), 20, {
          colours: ['#ffffff', '#dfe8f2'],
          speed: 2,
          fall: -1.2,
          life: 1.5,
          size: 2.2,
          up: 0.8,
        });
        const left = list.filter(({ heat }) => heat > 0).length;
        on('out', { slot: f.slot, left, n: list.length - left });
        if (!left) {
          spraying = false;
          mode = 'wait';
        }
      }
    });
    jet.visible = spraying && Boolean(aim);
    if (!jet.visible) return;
    const from = nozzle(),
      to = aim,
      way = to.clone().sub(from),
      flatLong = Math.hypot(way.x, way.z);
    cannon.rotation.set(0, -Math.atan2(way.z, way.x), Math.atan2(way.y + 2.4, flatLong), 'YXZ');
    const tip = new Vector3(0.95, 0.06, 0).applyEuler(cannon.rotation).add(from);
    for (let i = 0; i < JET; i += 1) {
      const t = (i / JET + clock * 1.7) % 1,
        p = v3.lerpVectors(tip, to, t);
      p.y += Math.sin(t * Math.PI) * 1.1;
      m4.compose(p, still, new Vector3().setScalar(0.55 + t * 0.95));
      jet.setMatrixAt(i, m4);
    }
    jet.instanceMatrix.needsUpdate = true;
    wet += dt;
    if (wet > 0.05) {
      wet = 0;
      burst(to.clone().add(new Vector3(0, 0, 0.25)), 3, {
        colours: ['#8fe0ff', '#ffffff', '#5cc8ff'],
        speed: 2.6,
        life: 0.5,
        size: 0.9,
      });
    }
  }
  const UP = new Vector3(0, 1, 0),
    REST = new Quaternion().setFromAxisAngle(UP, Math.PI),
    tilt = new Quaternion(),
    ACROSS = new Vector3(0, 0, 1);
  function lift(dt) {
    if (!climb) return;
    climb.t += dt;
    const { at, ok, floor } = climb,
      foot = new Vector3(...PIVOT).add(engine.position),
      way = at
        .clone()
        .add(new Vector3(0, -0.72, 0.62))
        .sub(foot),
      far = way.length(),
      round = Math.atan2(-way.z, way.x),
      steep = Math.asin(clamp(way.y / far, -1, 1)),
      one = here().pets[floor],
      t = climb.t;
    const up = smooth(clamp(t / 0.9, 0, 1)),
      out = smooth(clamp((t - 0.7) / 0.7, 0, 1)),
      back = smooth(clamp((t - climb.back) / 0.9, 0, 1)),
      open = up * (1 - back);
    // It lifts and swings round like a real one, so its rungs stay level.
    const lifted = steep * open + Math.sin(open * Math.PI) * 0.35;
    ladder.quaternion.setFromAxisAngle(UP, lerp(Math.PI, round, open)).multiply(tilt.setFromAxisAngle(ACROSS, lifted));
    const longer = (Math.max(0, far - LADDER) / slides.length) * out * (1 - back);
    slides.forEach((one, i) => {
      one.position.x = longer * (i + 1);
    });
    if (t > 1.45 && !climb.there) {
      climb.there = true;
      if (ok) {
        one.joy = 1.2;
        on('there');
      } else {
        one.no = 1;
        on('no', floor);
      }
    }
    if (ok && t > 1.9) {
      const s = smooth(clamp((t - 1.9) / 1.25, 0, 1)),
        g = one.g;
      if (!climb.slid) {
        climb.slid = true;
        scene.attach(g);
      }
      g.position
        .copy(at)
        .add(new Vector3(0, -0.62, 0.7))
        .lerp(foot.clone().add(new Vector3(-0.3, -0.5, 0)), s);
      g.position.y += 0.18;
      g.scale.setScalar(lerp(0.98, 0.72, s));
      g.rotation.y = -Math.PI / 2 - s * 0.6;
      if (s >= 1 && !climb.sat) {
        climb.sat = true;
        burst(g.position.clone().setY(g.position.y + 1), 26, { speed: 6 });
        seat(g, trip.stop);
        on('aboard');
      }
    }
    if (t > climb.back + 0.95) {
      ladder.quaternion.copy(REST);
      slides.forEach((one) => {
        one.position.x = 0;
      });
      climb = null;
      if (!ok) mode = 'ladder';
    }
  }
  // After a fire, whoever lives there runs out of the door and hops on.
  function run(dt) {
    if (!hop) return;
    hop.t += dt;
    const a = hop.from,
      b = [engine.position.x - 2.2, 0, -0.6],
      c = [engine.position.x - 2.2, 1.45, LANE_Z],
      t = hop.t,
      g = hop.g;
    if (t < 1.5) {
      const s = t / 1.5;
      g.position.set(
        lerp(a[0], b[0], s),
        lerp(a[1], 0, Math.min(1, s * 3)) + Math.abs(Math.sin(s * 15)) * 0.34,
        lerp(a[2], b[2], s),
      );
      g.rotation.y = Math.PI * 1.06;
      g.scale.setScalar(lerp(g.scale.x, 0.85, Math.min(1, dt * 5)));
    } else {
      const s = clamp((t - 1.5) / 0.5, 0, 1);
      g.position.set(lerp(b[0], c[0], s), lerp(b[1], c[1], s) + Math.sin(s * Math.PI) * 1.4, lerp(b[2], c[2], s));
      if (s >= 1) {
        burst(g.position.clone().setY(3), 26, { speed: 6 });
        seat(g, trip.stop);
        hop = null;
        on('aboard');
      }
    }
  }

  // ---- looking ------------------------------------------------------------------------------------
  const cam = { x: 3, y: 5, z: 17, lx: 3, ly: 2.4, lz: -1.5, fresh: true };
  function watch(dt) {
    const aspect = width / height,
      half = Math.tan((camera.fov * Math.PI) / 360),
      x = engine.position.x;
    let mid,
      wide,
      high,
      up,
      over = 0.16;
    const job = here()?.job;
    if (mode === 'home') {
      mid = homeX(HOMES) - x;
      wide = aspect < 1 ? 15 : 16;
      high = 11.5;
      up = 2.6;
    } else if (job && mode !== 'drive') {
      const tall = aspect < 0.8,
        { look: eye } = job;
      mid = trip.to - x + eye.mid + (tall ? 0.7 : 0);
      wide = tall ? eye.tall : eye.wide;
      high = eye.high;
      up = eye.up;
      over = eye.over ?? over;
    } else if (mode === 'fire' || (mode === 'wait' && here()?.home.kind === 'fire') || hop) {
      mid = trip.to - x + (aspect < 0.8 ? 4.6 : 3.8);
      wide = aspect < 0.8 ? 12.6 : 17;
      high = 9.8;
      up = 3.3;
    } else if (mode === 'ladder' || climb || (mode === 'wait' && here())) {
      const floors = here().home.animals.length;
      mid = trip.to - x + (aspect < 0.8 ? 4.2 : 3);
      wide = 11.5;
      high = floors * FLOOR + 4.6;
      up = high / 2 - 0.9;
    } else {
      mid = aspect < 0.8 ? 1.7 : 2.6;
      wide = aspect < 0.8 ? 13 : 17;
      high = 9.4;
      up = 2.7;
    }
    // On a tall screen the street stands lower, where his fingers are. On a flat one the wheels stay in the picture.
    if (aspect < 0.8 && mode !== 'home') up = Math.max(up + 1.9, (wide / aspect) * 0.25);
    else if (aspect > 1.9 && !job) {
      high += 1.8;
      up -= 0.7;
    }
    const far = Math.max(wide / 2 / half / aspect, high / 2 / half),
      want = { x: mid - 1.2, y: up + far * over, z: far - 1.6, lx: mid, ly: up, lz: -2.4 },
      e = cam.fresh ? 1 : 1 - Math.exp(-dt * 2.6);
    for (const key of Object.keys(want)) cam[key] = lerp(cam[key], want[key], e);
    cam.fresh = false;
    camera.position.set(x + cam.x, cam.y, cam.z);
    camera.lookAt(x + cam.lx, cam.ly, cam.lz);
    sun.position.set(x + cam.lx - 9, 20, 15);
    sun.target.position.set(x + cam.lx, 1, -2.5);
    sun.target.updateMatrixWorld();
    camera.updateMatrixWorld();
  }
  function live(dt) {
    body.userData.wheels.forEach((part) => {
      if (part.userData.roll) part.rotation.z -= (trip.rolling * dt) / part.userData.roll;
    });
    body.position.y = reduced ? 0 : Math.sin(clock * 21) * 0.012 * clamp(trip.rolling / 8, 0, 1);
    const on2 = mode === 'drive' && trip.rolling > 0.4;
    lamps.forEach((lamp, i) => {
      lamp.scale.setScalar(on2 && !reduced ? 1 + Math.max(0, Math.sin(clock * 9 + i * Math.PI)) * 0.55 : 1);
    });
    riders.forEach((g, i) => {
      swing(g, trip.rolling > 1 ? 1.4 : 0.7, mode === 'home');
      if (mode !== 'home')
        g.position.y = SEATS[i % SEATS.length][1] + (trip.rolling > 1 && !reduced ? Math.abs(Math.sin(clock * 7 + i)) * 0.07 : 0);
    });
    let gloom = 0;
    street.homes.forEach((one, i) => {
      if (Math.abs(i - trip.stop) > 1) return;
      one.job?.tick(dt, clock);
      if (one === here() && mode !== 'drive') gloom = one.job?.dark?.() ?? 0;
      one.fires.forEach((f) => {
        if (f.heat <= 0) return;
        const big = 0.45 + f.heat * 0.6;
        f.flame.scale.set(big, big * (reduced ? 1 : 1 + Math.sin(clock * 11 + f.seed) * 0.12), big);
        if (!reduced)
          f.tongues.forEach((t, j) => {
            t.rotation.z = Math.sin(clock * (7 + j * 2) + f.seed + j) * 0.12;
          });
        if (!reduced && Math.random() < dt * 1.6)
          burst(f.at.clone().add(new Vector3(0, 1, 0.5)), 1, {
            colours: ['#a9a4b8', '#c3bfce'],
            speed: 0.6,
            fall: -1.6,
            life: 1.5,
            size: 2.4,
          });
      });
      one.pets.forEach((p) => {
        if (p.g.parent !== street.group) return;
        p.joy = Math.max(0, p.joy - dt);
        p.no = Math.max(0, p.no - dt);
        swing(p.g, 1, i === trip.stop && (p.joy > 0 || p.glow));
        p.g.position.y = p.at.y - 0.88 + (p.joy > 0 || p.glow ? Math.abs(Math.sin(clock * 7)) * 0.16 : 0);
        p.g.rotation.y = -Math.PI / 2 + (p.no > 0 ? Math.sin(clock * 20) * 0.35 : Math.sin(clock * 1.4 + p.floor) * 0.16);
      });
    });
    if (Math.abs(gloom - dusk) > 0.002) {
      dusk = lerp(dusk, gloom, Math.min(1, dt * 3.4));
      setDusk({ scene, air, sun }, look, dusk);
    }
    if (mode === 'home') {
      party += dt;
      street.doors.forEach((d) => {
        d.scale.y = Math.max(0.12, d.scale.y - dt * 0.6);
      });
      riders.forEach((g, i) => {
        const s = smooth(clamp((party - 0.5 - i * 0.3) / 0.7, 0, 1)),
          x = homeX(HOMES) + (i - (riders.length - 1) / 2) * 1.9;
        if (s > 0 && g.parent === engine) {
          scene.attach(g);
          g.userData.was = g.position.clone();
        }
        if (g.parent === scene) {
          g.position.lerpVectors(g.userData.was, v3.set(x, 0, 4.1), s);
          g.position.y += Math.sin(s * Math.PI) * 1.8 + (s >= 1 && !reduced ? Math.abs(Math.sin(clock * 5 + i)) * 0.4 : 0);
          g.scale.setScalar(lerp(0.72, 1.05, s));
          g.rotation.y = -Math.PI / 2 + (s >= 1 ? Math.sin(clock * 3 + i) * 0.4 : 0);
        }
      });
      if (!reduced && Math.random() < dt * 4)
        burst(new Vector3(homeX(HOMES) + (Math.random() - 0.5) * 12, 7, 2.5), 8, {
          speed: 2.4,
          life: 2,
          size: 1.2,
          fall: 3,
          up: 0.6,
        });
    }
  }
  const tick = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gone = (now - before) / 1000,
      dt = Math.min(0.05, gone);
    before = now;
    clock += dt;
    if (!street) return;
    if (gone > 0.0001 && gone < 0.4) {
      frames += 1;
      slow += gone;
      if (frames === 60) {
        if (slow / 60 > 1 / 36 && ratio > 0.6) {
          ratio = Math.max(0.6, ratio * 0.82);
          if (ratio < 0.8) renderer.shadowMap.enabled = sun.castShadow = false;
          renderer.setPixelRatio(ratio);
          resize();
        }
        frames = 0;
        slow = 0;
      }
    }
    drive(dt, now);
    hose(dt);
    lift(dt);
    run(dt);
    live(dt);
    watch(dt);
    sparks(dt);
    renderer.render(scene, camera);
  };
  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(1, Math.round(box?.width ?? 1));
    height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  raf = requestAnimationFrame(tick);

  const ray = new Raycaster(),
    wall = new Plane(new Vector3(0, 0, 1), -(HOUSE_Z + FRONT + 0.4)),
    project = (p) => {
      const q = p.clone().project(camera);
      return { x: ((q.x + 1) / 2) * width, y: ((1 - q.y) / 2) * height };
    };
  const tools = jobTools({
    k,
    solid,
    glow,
    scene,
    pet,
    swing,
    burst,
    project,
    reduced,
    engine,
    size: () => ({ width, height }),
    ray: (x, y) => {
      ray.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      return ray.ray;
    },
    gentle: () => gentle,
    tell: (text, sfx) => on('tell', { text, sfx }),
    missed: () => on('missed'),
    finish(text, sfx = 'success') {
      mode = 'wait';
      on('done', { text, sfx });
    },
  });
  const nearest = (list, x, y) =>
    list
      .map((one) => {
        const p = project(one.at);
        return { one, far: Math.hypot(p.x - x, p.y - y) };
      })
      .sort((a, b) => a.far - b.far)[0];
  // What there is to touch now, for the pointing hand and for tests.
  const targets = () =>
    mode === 'fire'
      ? here()
          .fires.filter(({ heat }) => heat > 0)
          .map((f) => ({ id: f.slot, ...project(f.at) }))
      : mode === 'ladder'
        ? here().pets.map((p) => ({ id: p.floor, ...project(p.at) }))
        : mode === 'job'
          ? here().job.targets()
          : mode === 'drive'
            ? [{ id: 'engine', ...project(engine.position.clone().setY(1.7)) }]
            : [];
  return {
    begin({ street: n, name, homes, stop, arrived, out, driver, little }) {
      gentle = little;
      dress(driver);
      build({ n, name, homes, stop, out });
      ladder.quaternion.copy(REST);
      slides.forEach((one) => {
        one.position.x = 0;
      });
      climb = hop = null;
      party = 0;
      spraying = false;
      aim = null;
      setTrip(stop, arrived);
      cam.fresh = true;
      mode = arrived ? 'wait' : 'drive';
    },
    next(stop) {
      setTrip(stop, false);
      mode = 'drive';
    },
    // The engine has stopped: what happens at this home?
    act() {
      const one = here();
      if (!one) {
        mode = 'home';
        party = 0;
        return;
      }
      mode = one.job ? 'job' : one.home.kind;
      if (one.job && one.safe) {
        mode = 'wait';
        on('clear');
      }
      if (mode === 'fire' && one.fires.every(({ heat }) => heat <= 0)) {
        mode = 'wait';
        on('clear');
      }
    },
    hold(down) {
      trip.held = down;
      if (down) trip.until = performance.now() + 900;
    },
    point(x, y, down = true) {
      if (!down) {
        spraying = false;
        return;
      }
      if (mode !== 'fire') return;
      const near = nearest(
        here().fires.filter(({ heat }) => heat > 0),
        x,
        y,
      );
      if (near && near.far < (gentle ? 170 : 110)) aim = near.one.at.clone();
      else {
        ray.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
        aim = ray.ray.intersectPlane(wall, new Vector3()) ?? aim;
      }
      spraying = true;
    },
    // A finger on one of the newer rescues.
    touch(what, x, y) {
      if (mode === 'job') here().job[what](...(what === 'up' ? [performance.now()] : [x, y, performance.now()]));
    },
    ask: () => here()?.job?.ask() ?? [],
    floorAt(x, y) {
      if (mode !== 'ladder') return null;
      const near = nearest(here().pets, x, y);
      return near && near.far < Math.max(70, height / 7) ? near.one.floor : null;
    },
    climb(floor, ok) {
      mode = 'wait';
      climb = { t: 0, floor, ok, at: here().pets[floor].at, back: ok ? 3.3 : 2.5 };
    },
    welcome() {
      // Whoever was being rescued comes from where they are; after a fire somebody runs out of the door.
      const g = here().job?.guest ?? pet(here().home.pet.id);
      if (g.parent) {
        g.visible = true;
        scene.attach(g);
      } else {
        scene.add(g);
        g.scale.setScalar(0.85);
        g.position.set(here().x + 4.55, 0, HOUSE_Z + 2.2);
      }
      hop = { t: 0, g, from: g.position.toArray() };
    },
    shine(floor) {
      here()?.pets.forEach((p) => {
        p.glow = p.floor === floor ? 1 : 0;
      });
    },
    // Pip does the next small thing for a child who has stopped.
    help() {
      if (mode === 'fire') {
        const f = here().fires.find(({ heat }) => heat > 0);
        if (f) {
          aim = f.at.clone();
          spraying = true;
        }
      } else if (mode === 'job') here().job.step();
      else if (mode === 'drive') trip.until = performance.now() + 6000;
    },
    targets,
    state: () => ({
      mode,
      p: trip.p,
      stop: trip.stop,
      x: engine.position.x,
      rolling: trip.rolling,
      job: here()?.job?.state(),
      cam: [camera.position.x, camera.position.y, camera.position.z],
      riders: riders.length,
      ratio,
      info: { ...renderer.info.render },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      clear();
      for (const g of [body, cannon, ladder, ...lamps]) if (g) unbake(g);
      owned.forEach((one) => one.dispose());
      bits.dispose();
      tools.dispose();
      jet.dispose();
      sun.shadow.map?.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
    },
  };
}
