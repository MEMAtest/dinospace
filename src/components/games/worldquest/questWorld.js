import {
  Box3,
  CircleGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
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
  PointLight,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { shadowSize, sharpness, isLightDevice } from '../../shared/graphics.js';
import { questKit } from './questKit.js';
import { buildThing } from './questModels.js';
import { snapThing } from '../../shared/snap.js';
import { FAR_DUST, FAR_PARTY, FAR_PRINT, FAR_SIZE, FAR_STAGE } from './farLooks.js';
import { buildKid, buildPip } from './crewModels.js';
import { printMap } from './oldModels.js';
import { PLACES, seaFloor } from './questPlan.js';
import { makeScenery } from './questScenery.js';
import { RADIUS, dirOf, makeGlobe } from './globeMode.js';
import { glossy, brightRoom } from '../../shared/polish.js';

const V = (x, y, z) => new Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const smooth = (t) => t * t * (3 - 2 * t);
// How big everybody is when the crew meets them.
const SIZE = {
  turtle: 1.15,
  whale: 1.15,
  crab: 1.35,
  hermit: 1.35,
  angler: 1.1,
  squid: 1.25,
  jelly: 1.25,
  clownfish: 1.1,
  bluefish: 0.85,
  sealamp: 1.25,
  anemone: 1.7,
  shellS: 0.8,
  shellM: 0.8,
  shellL: 0.8,
  bottle: 0.95,
  can: 0.95,
  bag: 0.95,
  calf: 0.85,
  cub: 0.95,
  giraffe: 1.05,
  zebra: 0.95,
  fennec: 1.15,
  leaves: 1.2,
  egg: 1.05,
  nest: 1.5,
  oillamp: 1.7,
  brokenpot: 1.8,
  pot: 1.8,
  scroll: 1.8,
  toyhorse: 1.8,
  pip: 1.3,
  emperor: 1.15,
  chick: 1.15,
  seal: 1.15,
  petrel: 1.2,
  iceship: 1.75,
  icehole: 1,
  turbine: 1.25,
  icedark: 1.35,
  icebase: 1.35,
  cryo: 1.35,
  sloth: 1.2,
  slothtree: 1.2,
  slothhome: 1.2,
  macaw: 1.25,
  treefrog: 1.3,
  bromeliad: 1.6,
  jagcub: 1,
  jaguar: 1.25,
  tapir: 1.1,
  seed: 1.2,
  sprout: 1.3,
  bigtree: 0.82,
  raincloud: 1,
  hedgehog: 1.5,
  redfox: 1.45,
  sheep: 1.25,
  lamb: 0.9,
  puffin: 1.2,
  squirrel: 1.35,
  clocktower: 0.95,
  clockgoing: 0.95,
  castle: 1.2,
  brokencastle: 1.2,
  lighthouse: 1.2,
  lighthouseon: 1.2,
  castlestone: 1.1,
  shorn: 1.25,
  monkey: 1.3,
  crane: 1.15,
  deer: 1.15,
  shiba: 1.45,
  bullettrain: 1.35,
  kitepole: 1.05,
  kiteslow: 1.05,
  kitesup: 1.05,
  koiL: 1.1,
  koiM: 1.1,
  koiS: 1.1,
  ...FAR_SIZE,
  ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`bones${i}`, 1.6])),
};
const BIT = {
  net: '#d9e2ee',
  mud: '#7a5230',
  thorn: '#5f7a35',
  sand: '#e9c27e',
  dig: '#a87a48',
  snow: '#ffffff',
  ice: '#a9e4ff',
  lid: '#c4ecff',
  vine: '#3c9337',
  leaf: '#6cb84a',
  wool: '#fffaf0',
  petal: '#ffb7d3',
  weed: '#5f7a35',
  dust: '#d0643a',
  soil: '#8d6a4c',
};
const FLAT = new Set(['dig', 'lid']),
  HEAP = new Set(['sand', 'snow', 'wool', 'dust', 'soil']);
// What flies up behind the wheels, the footprints, and the colours of the party.
const DUST = {
    savanna: '#efdcae',
    egypt: '#efdcae',
    antarctica: '#ffffff',
    rainforest: '#c4e88f',
    uk: '#cdeaa4',
    japan: '#ffc4dc',
    ...FAR_DUST,
  },
  PRINT = {
    savanna: '#7d5a22',
    egypt: '#96683a',
    antarctica: '#6f9cc4',
    rainforest: '#4c3a1c',
    uk: '#46391d',
    japan: '#5a4424',
    ...FAR_PRINT,
  };
const PARTY = {
  ocean: ['#1f86d6', '#8fe3ff', '#ffe9b0'],
  savanna: ['#ff9e5a', '#ffe08a', '#7cc04a'],
  egypt: ['#e58a3c', '#ffe0a0', '#f0cd8d'],
  antarctica: ['#4aa8e8', '#c4ecff', '#eaf6ff'],
  rainforest: ['#2f9e6b', '#a6e89a', '#8fce5a'],
  uk: ['#5a8fe0', '#cfe6ff', '#8ad468'],
  japan: ['#f08fb8', '#ffe0ec', '#b6dd8e'],
  ...FAR_PARTY,
};

export function createQuestWorld(canvas, { reduced = false, onFrame, onLost, onPoke } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false }),
    light = isLightDevice();
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    inset = 0,
    side = 0,
    alive = true,
    raf = 0,
    before = performance.now(),
    slow = 0,
    frames = 0;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = PCFShadowMap;
  const k = questKit(),
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    };
  const solid = own(glossy()),
    glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scene = new Scene(),
    camera = new PerspectiveCamera(36, 1, 0.1, 240);
  const air = new HemisphereLight('#ffffff', '#d9b98a', 1.8),
    sun = new DirectionalLight('#fff4d8', 2.2),
    beam = new PointLight('#fff3c4', 0, 17, 1.1),
    lamp = new PointLight('#fff3b8', 0, 16, 1.2);
  sun.shadow.mapSize.setScalar(shadowSize(1536));
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 60 });
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0006;
  sun.castShadow = !light;
  scene.add(air, sun, sun.target, beam, lamp);
  own(brightRoom(renderer, scene, air));
  const make = (id) => bake(buildThing(k, id), solid, glow);
  const drop = (group) => {
    unbake(group);
    group.removeFromParent();
  };

  let mode = null,
    globe = null,
    place = null,
    scenery = null,
    ride = null,
    steer = false,
    goal = null,
    guide = true,
    close = null,
    rub = null,
    stage = null,
    darkness = 0,
    gentle = 0;
  const actors = new Map(),
    watched = new Map(),
    flights = new Set(),
    trails = [],
    at3 = V(0, 0, 0),
    cam = { at: V(0, 0, 0), look: V(0, 0, 0), fresh: true };
  const sea = () => place === 'ocean',
    world = ([u, v], out = V(0, 0, 0)) => (sea() ? out.set(u, v, 0) : out.set(u, 0, v));
  const jobs = new Set(),
    after = (seconds, run) => {
      jobs.add({ left: reduced ? Math.min(0.1, seconds) : seconds, run });
    };

  // ---- sparkles, bubbles and dust ------------------------------------------
  const N = 150,
    bits = new InstancedMesh(own(new SphereGeometry(0.11, 7, 5)), own(new MeshBasicMaterial()), N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: V(0, 0, 0), v: V(0, 0, 0), s: 1, fall: 0 })),
    m4 = new Matrix4(),
    q4 = new Quaternion(),
    s4 = V(1, 1, 1),
    tint = new Color();
  bits.frustumCulled = false;
  scene.add(bits);
  let nextSpark = 0;
  function burst(
    p,
    n,
    { speed = 2.5, colours = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e'], life = 1, size = 1, fall = 4, up = 1.4 } = {},
  ) {
    if (reduced) return;
    for (let i = 0; i < n; i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * 6.28;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.copy(p);
      b.v.set(Math.cos(a) * speed * Math.random(), up * speed * (0.3 + Math.random() * 0.7), Math.sin(a) * speed * Math.random());
      b.s = size * (0.6 + Math.random() * 0.7);
      b.fall = fall;
      bits.setColorAt(nextSpark, tint.set(colours[i % colours.length]));
      nextSpark = (nextSpark + 1) % N;
    }
    bits.instanceColor.needsUpdate = true;
  }
  // ---- arrows that point the way, and a ring where he is going -------------------
  const arrowPaint = own(new MeshBasicMaterial({ color: '#ff5a2e', transparent: true, opacity: 0.95, depthTest: false })),
    arrowShape = own(new ConeGeometry(0.34, 0.62, 3)),
    arrows = [0, 1, 2].map(() => {
      const m = new Mesh(arrowShape, arrowPaint);
      m.scale.z = 0.35;
      m.renderOrder = 9;
      m.visible = false;
      scene.add(m);
      return m;
    });
  const ringPaint = own(new MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.8 })),
    ring = new Mesh(own(new TorusGeometry(1.7, 0.09, 8, 44)), ringPaint);
  ring.visible = false;
  scene.add(ring);
  const spotPaint = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })),
    touchRing = new Mesh(own(new TorusGeometry(0.42, 0.06, 6, 26)), spotPaint);
  touchRing.visible = false;
  scene.add(touchRing);

  // ---- who is here --------------------------------------------------------------
  function put(name, id, at, { face = 0, size = SIZE[id] ?? 1, wait = false } = {}) {
    take(name);
    // Nothing he needs may stand inside a tree or a tent.
    if (!sea())
      for (const [x, y, r] of scenery.blocks) {
        const dx = at[0] - x,
          dy = at[1] - y,
          far = Math.hypot(dx, dy) || 1,
          min = r + 1.5;
        if (far < min) at = [x + (dx / far) * min, y + (dy / far) * min];
      }
    const body = make(id),
      group = new Group();
    group.add(body);
    body.scale.setScalar(size);
    group.position.copy(world(at));
    scene.add(group);
    group.updateMatrixWorld(true);
    const box = new Box3().setFromObject(group),
      span = box.getSize(V(0, 0, 0)),
      mid = box.getCenter(V(0, 0, 0)).sub(group.position);
    const one = {
      name,
      id,
      group,
      body,
      at: [...at],
      face,
      turn: face,
      size,
      span,
      mid,
      joy: 0,
      no: 0,
      speed: 0,
      born: performance.now(),
      way: null,
      wait,
      seed: Math.random() * 6,
    };
    actors.set(name, one);
    return one;
  }
  function take(name) {
    const one = actors.get(name);
    if (!one) return;
    drop(one.body);
    one.group.removeFromParent();
    actors.delete(name);
    watched.delete(name);
  }
  const swap = (name, id) => {
    const one = actors.get(name);
    if (!one) return;
    const { at, face } = one;
    put(name, id, at, { face });
    burst(actors.get(name).group.position.clone().add(actors.get(name).mid), 26);
  };
  const middle = (one) => at3.copy(one.group.position).add(one.mid).clone();
  // Whoever walks behind the ride goes round a tree or a rock too, on the side that is nearer to where he wants to be.
  function around(one, wx, wy, step) {
    for (const [x, y, r] of scenery.blocks) {
      const dx = one.at[0] - x,
        dy = one.at[1] - y,
        far = Math.hypot(dx, dy) || 1,
        min = r + 0.75;
      if (far >= min) continue;
      const nx = dx / far,
        ny = dy / far,
        side = wx * -ny + wy * nx < 0 ? -1 : 1;
      one.at[0] = x + nx * min - ny * side * step;
      one.at[1] = y + ny * min + nx * side * step;
    }
  }
  function animate(one, now, dt) {
    const { group, body } = one,
      was = one.speed;
    let moving = 0;
    if (one.way) {
      const [tx, ty] = one.way.follow ? behind(one.way.gap) : one.way.to,
        dx = tx - one.at[0],
        dy = ty - one.at[1],
        far = Math.hypot(dx, dy),
        step = Math.min(far, (one.way.speed ?? 6.4) * Math.min(1, far / 1.2 + 0.15) * dt);
      if (far > 0.06) {
        one.at[0] += (dx / far) * step;
        one.at[1] += (dy / far) * step;
        if (one.way.follow && !sea()) around(one, dx / far, dy / far, step);
        moving = step / Math.max(dt, 0.001);
        if (far > 0.4) one.turn = sea() ? (Math.abs(dx) > 0.25 ? (dx < 0 ? Math.PI : 0) : one.turn) : Math.atan2(-dy, dx);
      } else if (!one.way.follow) {
        const { done } = one.way;
        one.way = null;
        done?.();
      }
      if (sea()) one.at[1] = Math.max(one.at[1], seaFloor(one.at[0]) + (one.id === 'crab' ? 0 : 0.7));
    } else one.turn = one.face;
    one.speed = lerp(was, moving, Math.min(1, dt * 8));
    world(one.at, group.position);
    const spin = ((one.turn - body.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    body.rotation.y += spin * Math.min(1, dt * 6);
    const floats = sea() && !['crab', 'hermit', 'sealamp', 'anemone', 'shellS', 'shellM', 'shellL'].includes(one.id),
      grow = clamp((now - one.born) / 380, 0.01, 1);
    body.position.y =
      (floats && !reduced ? Math.sin(now / 900 + one.seed) * 0.14 : 0) +
      (one.joy > 0 ? Math.abs(Math.sin(one.joy * 9)) * 0.55 : 0) +
      (one.speed > 0.5 && !sea() ? Math.abs(Math.sin(now / 90)) * 0.05 : 0);
    body.scale.setScalar(one.size * (reduced ? 1 : smooth(grow)));
    body.rotation.z = one.no > 0 ? 0 : body.rotation.z * 0.8;
    if (one.no > 0) body.rotation.y += Math.sin(one.no * 22) * 0.14;
    one.joy = Math.max(0, one.joy - dt);
    one.no = Math.max(0, one.no - dt * 1.4);
    body.userData.wheels?.forEach((part) => swing(part, now, one.speed, dt));
    if (one.sunk) body.position.y -= one.sunk;
  }
  function swing(part, now, speed, dt, joy = false) {
    const { swing: s, leg, roll, spin, arm, knee } = part.userData;
    if (part.userData.blades) {
      part.rotation.x += dt * power * 9;
      return;
    }
    if (roll) {
      part.rotation.z -= (speed * dt) / roll;
      return;
    }
    if (spin) {
      part.rotation.x += dt * (spin * (0.3 + Math.min(1, speed / 5)));
      return;
    }
    if (joy && arm) {
      part.rotation.x = -arm * (2.35 + Math.sin(now / 130 + arm) * 0.35);
      return;
    }
    if (!s || reduced) return;
    const [axis, by, fast, when] = s;
    if (knee) {
      part.rotation.z = -Math.max(0, Math.cos((now / 1000) * fast * 1.5 + when)) * by * Math.min(1, speed / 3);
      return;
    }
    part.rotation[axis] = Math.sin((now / 1000) * fast * (leg ? 1.5 : 1) + when) * by * (leg ? Math.min(1, speed / 3) : 1);
  }

  // ---- the crew's ride --------------------------------------------------------
  function newRide() {
    if (ride) drop(ride.body);
    const { ride: id, start } = PLACES[place],
      body = make(id),
      group = new Group();
    group.add(body);
    scene.add(group);
    ride = {
      id,
      group,
      body,
      at: [...start],
      v: [0, 0],
      to: null,
      held: null,
      dir: [1, 0],
      turn: 0,
      speed: 0,
      drop: 1,
      park: null,
    };
  }
  const behind = (gap) => [ride.at[0] - ride.dir[0] * gap, ride.at[1] - ride.dir[1] * gap - (sea() ? 0.2 : 0)];
  // For small hands: a finger that is roughly right goes to the right place.
  // At 2 he has been trying for a while, and any touch at all will do.
  function bend(to) {
    const spot = gentle && !ride.park && to ? goal?.() : null;
    if (!spot) return to;
    const ax = to[0] - ride.at[0],
      ay = to[1] - ride.at[1],
      gx = spot[0] - ride.at[0],
      gy = spot[1] - ride.at[1],
      a = Math.hypot(ax, ay),
      g = Math.hypot(gx, gy);
    if (gentle > 1) return spot;
    if (a < 0.6 || g < 0.6 || (ax * gx + ay * gy) / a / g < 0.3) return to;
    const x = (ax / a) * 0.35 + (gx / g) * 0.65,
      y = (ay / a) * 0.35 + (gy / g) * 0.65,
      far = Math.hypot(x, y);
    return [ride.at[0] + (x / far) * a, ride.at[1] + (y / far) * a];
  }
  function drive(now, dt) {
    const {
      half: [w, h],
    } = PLACES[place];
    if (ride.held && steer) ride.to = under(ride.held.x, ride.held.y);
    const own = steer ? ride.to : null,
      to = ride.park ?? bend(own),
      top = own || ride.park ? 8.4 : 5;
    let wx = 0,
      wy = 0;
    if (to) {
      const dx = to[0] - ride.at[0],
        dy = to[1] - ride.at[1],
        far = Math.hypot(dx, dy);
      if (far > 0.35) {
        const go = top * Math.min(1, far / 2.2);
        wx = (dx / far) * go;
        wy = (dy / far) * go;
      } else if (!ride.held) ride.to = null;
    }
    const ease = Math.min(1, dt * 5.5);
    ride.v[0] = lerp(ride.v[0], wx, ease);
    ride.v[1] = lerp(ride.v[1], wy, ease);
    ride.at[0] += ride.v[0] * dt;
    ride.at[1] += ride.v[1] * dt;
    ride.speed = Math.hypot(...ride.v);
    ride.at[0] = clamp(ride.at[0], 1.5 - w, w - 1.5);
    if (sea()) ride.at[1] = clamp(ride.at[1], seaFloor(ride.at[0]) + 1.15, -0.55);
    else {
      ride.at[1] = clamp(ride.at[1], 1.5 - h, h - 1.5);
      for (const [x, y, r] of scenery.blocks) {
        const dx = ride.at[0] - x,
          dy = ride.at[1] - y,
          far = Math.hypot(dx, dy) || 1,
          min = r + 1;
        if (far < min) {
          // Slides round a tree, on whichever side is nearer to where he is going.
          const side = to && (to[0] - x) * -dy + (to[1] - y) * dx < 0 ? -1 : 1,
            slip = to ? 5 * dt * side : 0;
          ride.at[0] = x + (dx / far) * min - (dy / far) * slip;
          ride.at[1] = y + (dy / far) * min + (dx / far) * slip;
        }
      }
    }
    if (ride.speed > 0.6) ride.dir = [ride.v[0] / ride.speed, ride.v[1] / ride.speed];
    world(ride.at, ride.group.position);
    const { body } = ride;
    if (sea()) {
      if (Math.abs(ride.v[0]) > 0.5) ride.turn = ride.v[0] < 0 ? Math.PI : 0;
      body.rotation.y += (ride.turn - body.rotation.y) * Math.min(1, dt * 5);
      body.rotation.z = lerp(
        body.rotation.z,
        clamp(ride.v[1] * 0.045, -0.35, 0.35) * (Math.cos(body.rotation.y) > 0 ? 1 : 1),
        Math.min(1, dt * 4),
      );
      body.position.y = reduced ? 0 : Math.sin(now / 800) * 0.1;
    } else {
      if (ride.speed > 0.6) ride.turn = Math.atan2(-ride.v[1], ride.v[0]);
      const spin = ((ride.turn - body.rotation.y + Math.PI * 5) % (Math.PI * 2)) - Math.PI;
      body.rotation.y += spin * Math.min(1, dt * 7);
      body.position.y = Math.abs(Math.sin(now / 70)) * Math.min(1, ride.speed / 8) * 0.06;
    }
    if (ride.drop > 0) {
      ride.drop = Math.max(0, ride.drop - dt / (reduced ? 0.05 : 0.95));
      const e = ride.drop,
        lift = e > 0.35 ? ((e - 0.35) / 0.65) ** 2 * 11 : Math.sin((e / 0.35) * Math.PI) * 0.7;
      body.position.y += lift;
      if (e <= 0.35 && !ride.landed) {
        ride.landed = true;
        const p = ride.group.position.clone();
        if (sea()) p.y = 0;
        burst(
          p,
          34,
          sea()
            ? { colours: ['#ffffff', '#c8f4ff'], speed: 4, size: 1.5 }
            : { colours: [DUST[place], '#ffffff'], speed: 3, size: 1.6, fall: 1.5 },
        );
        ride.arrive?.();
      }
    }
    body.userData.wheels?.forEach((part) => swing(part, now, ride.speed, dt));
    if (!reduced && ride.speed > 3 && Math.random() < dt * 14) {
      const p = ride.group.position
        .clone()
        .add(sea() ? V(-Math.cos(body.rotation.y) * 1.8, 0, 0) : V(-ride.dir[0] * 1.3, 0.2, -ride.dir[1] * 1.3));
      burst(
        p,
        1,
        sea()
          ? { colours: ['#dff8ff'], speed: 0.7, fall: -1.6, life: 1.6, size: 1.1 }
          : { colours: [DUST[place]], speed: 0.8, fall: -0.4, life: 0.7, size: 1.7 },
      );
    }
    for (const [name, spot] of watched) {
      const [x, y] = spot.at ?? actors.get(name)?.at ?? [99, 99];
      if (ride.drop === 0 && Math.hypot(ride.at[0] - x, ride.at[1] - y) < spot.r) {
        watched.delete(name);
        spot.run(name);
      }
    }
  }
  // ---- finger to ground -----------------------------------------------------------
  const ray = new Raycaster(),
    finger = new Vector2(),
    flat = new Plane(V(0, 1, 0), 0),
    wall = new Plane(V(0, 0, 1), 0);
  const aim = (x, y) => {
    const r = canvas.getBoundingClientRect();
    finger.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    ray.setFromCamera(finger, camera);
  };
  function under(x, y) {
    aim(x, y);
    const hit = ray.ray.intersectPlane(sea() ? wall : flat, V(0, 0, 0)),
      {
        half: [w, h],
      } = PLACES[place];
    if (!hit) return [ride.at[0], sea() ? ride.at[1] : ride.at[1] - 6];
    return [clamp(hit.x, -w, w), sea() ? clamp(hit.y, -30, 0) : clamp(hit.z, -h, h)];
  }
  const project = (p) => {
    at3.copy(p).project(camera);
    return { x: ((at3.x + 1) / 2) * width, y: ((1 - at3.y) / 2) * height, front: at3.z < 1 };
  };

  // ---- rubbing things off --------------------------------------------------------
  function cover(name, kind, n, onBit) {
    const one = actors.get(name);
    if (!one) return;
    one.face = one.turn = FLAT.has(kind) ? 0 : -0.55;
    one.body.rotation.y = one.turn;
    one.group.updateMatrixWorld(true);
    const box = new Box3().setFromObject(one.group),
      half = box.getSize(V(0, 0, 0)).multiplyScalar(0.5),
      mid = box.getCenter(V(0, 0, 0)),
      list = [],
      out = sea() ? V(0, 0.25, 1) : V(0, 0.62, 0.8),
      tilt = new Quaternion().setFromUnitVectors(V(0, 0, 1), out.normalize()),
      big = FLAT.has(kind) ? 1 : Math.max(0.6, Math.min(half.y, Math.hypot(half.x, half.z)));
    for (let i = 0; i < n; i += 1) {
      const z = 1 - ((i + 0.5) / n) * (HEAP.has(kind) ? 0.95 : 0.8),
        a = i * 2.4,
        r = Math.sqrt(1 - z * z),
        dir = V(Math.cos(a) * r, Math.sin(a) * r, z).applyQuaternion(tilt),
        group = new Group(),
        colour = BIT[kind];
      if (FLAT.has(kind)) {
        const e = (i / n) * 6.28 * 1.6,
          s = Math.sqrt((i + 0.6) / n);
        group.position.set(mid.x + Math.cos(e) * s * 2.1, 0.3, mid.z + Math.sin(e) * s * 1.35);
        if (kind === 'dig') k.rock(group, 0.62, i % 2 ? colour : '#946a3c', 0, 0, 0).scale.y = 0.7;
        else {
          const m = k.box(group, 1.25, 0.34, 1.05, i % 2 ? colour : '#e6f8ff', 0, 0.05, 0, 0.08);
          m.rotation.y = i * 1.3;
        }
      } else {
        group.position.set(
          mid.x + dir.x * half.x * 0.86,
          Math.max(mid.y + dir.y * half.y * 0.9, sea() ? -99 : 0.15),
          mid.z + dir.z * half.z * (HEAP.has(kind) ? 0.95 : 1),
        );
        group.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
        if (kind === 'net') {
          for (let j = -1; j <= 1; j += 1) {
            k.limb(group, colour, [-0.42, j * 0.27, 0.05], [0.42, j * 0.27, 0.05], 0.035);
            k.limb(group, colour, [j * 0.27, -0.42, 0.05], [j * 0.27, 0.42, 0.05], 0.035);
          }
          k.ball(group, 0.1, '#ff7a2e', 0.4, 0.4, 0.08);
          group.scale.setScalar(big * 1.3);
        } else if (kind === 'thorn') {
          const t = k.cone(group, 0.075, 0.5, colour, 0, 0, 0.2, 8);
          t.rotation.x = Math.PI / 2;
          k.ball(group, 0.1, '#8fae52', 0, 0, 0.02);
          group.scale.setScalar(1.25);
        } else if (kind === 'vine' || kind === 'weed') {
          for (const s of [-1, 1])
            k.hose(
              group,
              i % 2 ? colour : kind === 'weed' ? '#7c8f3a' : '#58a83f',
              [
                [-0.5, 0.16 * s, 0],
                [0, -0.12 * s, 0.09],
                [0.5, 0.2 * s, 0],
              ],
              [0.06, 0.07, 0.06],
              7,
              10,
            );
          for (const [x, y] of [
            [-0.3, 0.12],
            [0.1, -0.14],
            [0.36, 0.16],
          ])
            k.egg(group, kind === 'weed' ? '#93a648' : '#7ccf54', [x, y, 0.1], [0.3, 0.16, 0.06], x * 3);
          group.scale.setScalar(big * 1.25);
        } else if (kind === 'ice') {
          const m = k.box(group, 0.86, 0.74, 0.5, i % 3 ? colour : '#e6f8ff', 0, 0, 0, 0.1);
          m.rotation.z = i;
          m.scale.setScalar(big * (n > 12 ? 0.62 : 0.72));
        } else if (kind === 'leaf' || kind === 'petal') {
          const [c2, c3] =
            kind === 'leaf' ? (place === 'uk' ? ['#e2a03a', '#c9622b'] : ['#8fd05c', '#4c9c3c']) : ['#ffd9e8', '#fb9cc2'];
          for (const [x, y, t, c] of [
            [-0.12, 0.05, 0.6, colour],
            [0.14, -0.04, -0.5, c2],
            [0, 0.1, 1.6, c3],
          ])
            k.egg(group, c, [x, y, 0.03], [0.56, 0.26, 0.09], t);
          group.scale.setScalar(big * 1.15);
        } else if (kind === 'dust' || kind === 'soil') {
          // Small clods, so that he can see who is under them.
          const c = [colour, kind === 'dust' ? '#f0b184' : '#8a5f3c', kind === 'dust' ? '#c9764a' : '#5f3f26'];
          [
            [0, 0, 0.42],
            [0.34, 0.12, 0.3],
            [-0.3, 0.2, 0.28],
            [0.06, -0.33, 0.3],
            [-0.32, -0.22, 0.22],
          ].forEach(([x, y, r], j) => {
            k.rock(group, r, c[(i + j) % 3], x, y, 0.02);
          });
          group.scale.setScalar(big * 0.95);
        } else {
          const m = k.egg(
            group,
            i % 3 ? colour : ({ mud: '#8f6238', snow: '#e3f1fb', wool: '#f0e6d2' }[kind] ?? '#f3d596'),
            [0, 0, 0],
            kind === 'mud' ? [0.62, 0.55, 0.22] : [1, 0.92, 0.6],
          );
          m.scale.multiplyScalar(kind === 'mud' ? big * 0.95 : big * (n > 14 ? 1 : 1.12));
        }
      }
      scene.add(group);
      list.push({ group, off: 0, r: FLAT.has(kind) ? 0.7 : kind === 'thorn' ? 0.42 : big * 0.52, v: null });
    }
    rub = { list, total: n, onBit, on: false, kind };
  }
  function rubAt(x, y) {
    if (!rub) return;
    const box = canvas.getBoundingClientRect(),
      px = x - box.left,
      py = y - box.top;
    // Only the nearest few under the finger, so it takes a real rub.
    const hit = rub.list
      .filter((bit) => !bit.v)
      .map((bit) => {
        const p = project(bit.group.position),
          edge = project(
            at3
              .copy(bit.group.position)
              .add(V(bit.r, 0, 0))
              .clone(),
          );
        return {
          bit,
          far: Math.hypot(p.x - px, p.y - py),
          size: Math.max(gentle ? 52 : 30, Math.abs(edge.x - p.x) * (gentle ? 1.25 : 0.95)),
        };
      })
      .filter(({ far, size }) => far < size)
      .sort((a, b) => a.far - b.far)
      .slice(0, 1);
    for (const { bit } of hit) off(bit);
  }
  function off(bit) {
    bit.v = V((Math.random() - 0.5) * 5, 3 + Math.random() * 2.5, 2 + Math.random() * 2);
    burst(bit.group.position, 5, { colours: [BIT[rub.kind], '#ffffff'], speed: 2, life: 0.6 });
    const left = rub.list.filter((one) => !one.v).length;
    rub.onBit?.(left, rub.total);
  }
  const uncover = () => {
    rub?.list.forEach(({ group }) => group.removeFromParent());
    rub = null;
  };

  // ---- footprints -------------------------------------------------------------------
  const printShape = own(new PlaneGeometry(1, 1));
  printShape.rotateX(-Math.PI / 2);
  const printPaint = new Map();
  function trail(kind, from, to, bend = 0) {
    if (!printPaint.has(`${kind}${place}`))
      printPaint.set(
        `${kind}${place}`,
        own(
          new MeshBasicMaterial({
            map: own(printMap(kind, PRINT[place])),
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          }),
        ),
      );
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]),
      n = Math.max(4, Math.floor(far / 1.15)),
      size = {
        elephant: 1.15,
        giraffe: 0.95,
        lion: 0.85,
        zebra: 0.8,
        ostrich: 0.95,
        camel: 1,
        fennec: 0.62,
        penguin: 0.8,
        seal: 1.2,
        jaguar: 0.85,
        tapir: 0.95,
        hedgehog: 0.62,
        redfox: 0.66,
        sheep: 0.66,
        dog: 0.75,
        deer: 0.7,
        crane: 0.8,
      }[kind],
      mesh = new InstancedMesh(printShape, printPaint.get(`${kind}${place}`), n),
      nx = -(to[1] - from[1]) / far,
      ny = (to[0] - from[0]) / far,
      up = V(0, 1, 0);
    const spot = (t) => [
      lerp(from[0], to[0], t) + nx * Math.sin(t * Math.PI) * bend,
      lerp(from[1], to[1], t) + ny * Math.sin(t * Math.PI) * bend,
    ];
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.6) / (n + 0.8),
        [x, y] = spot(t),
        [x2, y2] = spot(t + 0.02),
        a = Math.atan2(y2 - y, x2 - x),
        side = i % 2 ? 0.34 : -0.34;
      m4.compose(
        V(x - Math.sin(a) * side, 0.05, y + Math.cos(a) * side),
        q4.setFromAxisAngle(up, -a - Math.PI / 2),
        s4.set(size, 1, size),
      );
      mesh.setMatrixAt(i, m4);
    }
    mesh.renderOrder = 1;
    scene.add(mesh);
    trails.push(mesh);
  }
  const clearTrails = () => {
    trails.splice(0).forEach((mesh) => {
      mesh.removeFromParent();
      mesh.dispose();
    });
  };

  // ---- water, lamps and things that fly -----------------------------------------------
  const pondShape = own(new CircleGeometry(1, 40)),
    pondPaint = own(new MeshStandardMaterial({ color: '#3fb7f2', roughness: 0.1, metalness: 0.1, side: DoubleSide })),
    pond = new Mesh(pondShape, pondPaint);
  pond.rotation.x = -Math.PI / 2;
  pond.visible = false;
  pond.receiveShadow = true;
  scene.add(pond);
  let water = 0,
    wet = 0,
    lampOn = 0,
    power = 0;
  function fly(thing, to, { seconds = 0.6, arc = 1.2, size = null, done } = {}) {
    flights.add({
      thing,
      from: thing.position.clone(),
      to,
      was: thing.scale.x,
      size: size ?? thing.scale.x,
      arc,
      seconds: reduced ? 0.03 : seconds,
      t: 0,
      done,
    });
  }

  // ---- who is on screen, frame by frame ---------------------------------------------------
  const tall = () => clamp(1.25 / (width / Math.max(1, height - inset * 0.7)), 1, 1.75);
  function look(dt) {
    const want = V(0, 0, 0),
      see = V(0, 0, 0);
    let ease = 4.2;
    if (mode === 'globe') {
      const w = (width - side) / height,
        fit = Math.max(1, 1.12 / w);
      want.set(0, 0.6, 18.6 * fit * (1 + (inset / height) * 0.55));
      see.set(0, 0, 0);
    } else if (mode === 'party') {
      want.set(0, 302.1, 10.6 * Math.max(1, 1.5 / (width / height)));
      see.set(0, 301.35, 0);
    } else if (close) {
      const one = close.name === 'ride' ? null : actors.get(close.name),
        mid = close.at ? world(close.at).add(V(0, 0.7, 0)) : one ? middle(one) : ride.group.position.clone(),
        big = close.big ?? Math.max(1.25, one ? Math.max(one.span.x, one.span.y * 1.15, one.span.z) * 0.62 : 1.6),
        s = big * tall() * 1.02;
      if (sea()) want.set(mid.x - 0.2 * s, mid.y + 0.7 * s, 4.7 * s);
      else want.set(mid.x, mid.y + 2.5 * s, mid.z + 4.4 * s);
      see.copy(mid);
      ease = 3.4;
    } else if (sea()) {
      const [x, y] = ride.at,
        s = tall();
      want.set(clamp(x, -19, 19), Math.min(y + 1.4, 1.2), 17.5 * s);
      see.set(clamp(x, -19, 19), Math.min(y - 0.3, -2.4), 0);
    } else {
      const [x, y] = ride.at,
        s = tall();
      want.set(clamp(x, -19, 19), 6.9 * s, clamp(y, -7, 9.6) + 13.2 * s);
      see.set(clamp(x, -19, 19), 1.4, clamp(y, -7, 9.6) - 3.4);
    }
    if (cam.fresh) {
      cam.at.copy(want);
      cam.look.copy(see);
      cam.fresh = false;
    } else {
      const e = 1 - Math.exp(-ease * dt);
      cam.at.lerp(want, e);
      cam.look.lerp(see, e);
    }
    camera.position.copy(cam.at);
    camera.lookAt(cam.look);
  }
  function update(now, dt) {
    for (const job of [...jobs]) {
      job.left -= dt;
      if (job.left <= 0) {
        jobs.delete(job);
        job.run();
      }
    }
    if (mode === 'globe') globe.tick(now, dt);
    if (mode === 'place') {
      scenery.move(now);
      drive(now, dt);
      actors.forEach((one) => animate(one, now, dt));
      darkness = sea()
        ? lerp(
            darkness,
            clamp((-(close ? (actors.get(close.name)?.at[1] ?? ride.at[1]) : ride.at[1]) - 9.5) / 9, 0, 1),
            Math.min(1, dt * 3),
          )
        : 0;
      const {
        look: { air: a, sun: s },
      } = scenery;
      air.intensity = lerp(a[2], 0.55, darkness);
      sun.intensity = lerp(s[1], 0.12, darkness);
      const nose = Math.cos(ride.body.rotation.y);
      beam.position.copy(ride.group.position).add(V(nose * 3.2, 0.4, 3.4));
      beam.intensity = darkness * 60;
      const lit = actors.get('sealamp');
      if (lit) lamp.position.copy(lit.group.position).add(V(0, 2, 2.4));
      lamp.intensity = lerp(lamp.intensity, lit ? lampOn * 80 : 0, Math.min(1, dt * 3));
      sun.position.copy(ride.group.position).add(sea() ? V(-4, 20, 12) : V(-9, 19, 10));
      sun.target.position.copy(ride.group.position);
      const spot = goal?.(),
        here = ride.group.position;
      ring.visible = Boolean(spot) && !close;
      touchRing.visible = Boolean(steer && ride.to && !close);
      if (touchRing.visible) {
        touchRing.position.copy(world(ride.to));
        if (!sea()) {
          touchRing.rotation.x = Math.PI / 2;
          touchRing.position.y = 0.12;
        } else touchRing.rotation.x = 0;
        touchRing.scale.setScalar(1 + Math.sin(now / 120) * 0.12);
      }
      const show = Boolean(spot) && guide && !close && steer;
      if (spot) {
        const to = world(spot);
        ring.position.copy(to);
        if (sea()) ring.rotation.x = 0;
        else {
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.12;
        }
        ring.scale.setScalar(1 + (reduced ? 0 : Math.sin(now / 260) * 0.1));
        const way = to.clone().sub(here),
          far = way.length();
        way.normalize();
        // The arrows begin behind whoever walks along, so that they never lie on top of somebody.
        let from = 2.15;
        actors.forEach((one) => {
          if (!one.way?.follow) return;
          const side = one.group.position.clone().sub(here),
            along = side.dot(way);
          if (along > 0 && side.length() < 5 && Math.sqrt(Math.max(0, side.lengthSq() - along * along)) < 1.5)
            from = Math.max(from, along + 1.5);
        });
        arrows.forEach((m, i) => {
          m.visible = show && far > from + 1.25;
          const run = reduced ? 0 : (now / 700 + i / 3) % 1;
          m.position.copy(here).addScaledVector(way, from + (i + run) * 0.62);
          if (!sea()) m.position.y = 1.2;
          m.quaternion.setFromUnitVectors(V(0, 1, 0), way);
          m.scale.set(1, 1, 0.35).multiplyScalar(0.75 + Math.sin(((i + run) / 3) * Math.PI) * 0.4);
        });
      } else
        arrows.forEach((m) => {
          m.visible = false;
        });
      wet = lerp(wet, water, Math.min(1, dt * 2.4));
      if (pond.visible) pond.scale.set(2.55 * Math.max(0.01, wet), 1.72 * Math.max(0.01, wet), 1);
      const pump = actors.get('pump');
      if (pump)
        pump.body.userData.wheels?.forEach((part) => {
          if (part.userData.arm)
            part.rotation.z = lerp(part.rotation.z, now - (pump.pumped ?? -999) < 170 ? 0.62 : 0, Math.min(1, dt * 16));
        });
    }
    if (mode === 'party')
      stage.list.forEach((one, i) => {
        const beat = now / 260 + i * 0.8;
        if (!reduced) {
          one.group.position.y = 300 + one.high + Math.abs(Math.sin(beat)) * 0.32;
          one.group.rotation.y = one.turn + Math.sin(beat / 2) * 0.3;
        }
        one.body.userData.wheels?.forEach((part) => swing(part, now, 3, dt, true));
      });
    if (rub)
      for (const bit of rub.list)
        if (bit.v && bit.off < 1) {
          bit.off += dt * 1.8;
          bit.v.y -= 9 * dt;
          bit.group.position.addScaledVector(bit.v, dt);
          bit.group.scale.multiplyScalar(1 - dt * 2.4);
          if (bit.off >= 1) bit.group.visible = false;
        }
    for (const f of [...flights]) {
      f.t = Math.min(1, f.t + dt / f.seconds);
      const to = f.to(),
        e = smooth(f.t);
      f.thing.position.lerpVectors(f.from, to, e);
      f.thing.position.y += Math.sin(e * Math.PI) * f.arc;
      f.thing.scale.setScalar(lerp(f.was, f.size, e));
      f.thing.rotation.y += dt * 3;
      if (f.t === 1) {
        flights.delete(f);
        f.done?.();
      }
    }
    let live = false;
    spark.forEach((b, i) => {
      if (b.t < 9) {
        b.t += dt;
        const on = b.t < b.life;
        if (!on) b.t = 9;
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
        m4.compose(b.p, q4.identity(), s4.setScalar(on ? b.s * Math.min(1, (b.life - b.t) * 3) : 0));
        bits.setMatrixAt(i, m4);
        live = true;
      }
    });
    if (live) bits.instanceMatrix.needsUpdate = true;
    bits.visible = live || nextSpark > 0;
    look(dt);
  }
  let frozen = false;
  function tick(now) {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gap = now - before,
      dt = Math.min(0.05, gap / 1000);
    before = now;
    if (!mode || frozen) return;
    update(now, dt);
    renderer.render(scene, camera);
    onFrame?.(now);
    if (gap < 500) {
      frames += 1;
      slow += gap;
    }
    if (frames >= 60) {
      if (slow / frames > 34 && (ratio > 1 || renderer.shadowMap.enabled)) {
        if (ratio > 1) ratio = Math.max(1, ratio - 0.4);
        else {
          renderer.shadowMap.enabled = false;
          sun.castShadow = false;
        }
        resize();
      }
      canvas.dataset.draws = `${renderer.info.render.calls} ${renderer.info.render.triangles} ${Math.round(slow / frames)}ms`;
      frames = 0;
      slow = 0;
    }
  }
  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.setViewOffset(width, height, side / 2, inset / 2, width, height);
    camera.updateProjectionMatrix();
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);

  // ---- fingers ------------------------------------------------------------------------------
  let hand = null,
    listener = null;
  const poke = (kind, ...rest) => {
    if (kind === 'pin') onPoke?.(kind, ...rest);
    else listener?.(kind, ...rest);
  };
  const down = (event) => {
    if (event.button || hand) return;
    hand = { id: event.pointerId, x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, far: 0 };
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* the finger already left */
    }
    poke('touch', event.clientX, event.clientY);
    if (mode === 'globe') globe.grab(true);
    else if (mode === 'place') {
      if (rub) rubAt(event.clientX, event.clientY);
      else if (steer) {
        ride.held = { x: event.clientX, y: event.clientY };
        ride.park = null;
      }
    }
  };
  const move = (event) => {
    if (!hand || hand.id !== event.pointerId) return;
    const dx = event.clientX - hand.x,
      dy = event.clientY - hand.y;
    hand.far += Math.hypot(dx, dy);
    if (mode === 'globe') globe.drag(dx * 0.0062, dy * 0.0062);
    else if (rub) {
      const n = Math.min(12, Math.ceil(Math.hypot(dx, dy) / 14));
      for (let i = 1; i <= n; i += 1) rubAt(hand.x + (dx * i) / n, hand.y + (dy * i) / n);
    } else if (ride?.held) ride.held = { x: event.clientX, y: event.clientY };
    hand.x = event.clientX;
    hand.y = event.clientY;
  };
  const up = (event) => {
    if (!hand || hand.id !== event.pointerId) return;
    const tap = hand.far < 12,
      { sx, sy } = hand;
    hand = null;
    if (ride) ride.held = null;
    if (mode === 'globe') {
      globe.grab(false);
      if (tap) {
        const box = canvas.getBoundingClientRect();
        const near = Object.entries(globe.pins)
          .map(([id, pin]) => {
            const p = pin.group.getWorldPosition(V(0, 0, 0)),
              facing = p.clone().normalize().dot(camera.position.clone().normalize()),
              s = project(p);
            return { id, facing, far: Math.hypot(s.x - sx + box.left, s.y - sy + box.top) };
          })
          .filter(({ facing, far }) => facing > 0.1 && far < 62)
          .sort((a, b) => a.far - b.far)[0];
        if (near) poke('pin', near.id);
      }
      return;
    }
    if (mode === 'place' && tap && !rub) {
      aim(sx, sy);
      const hit = [...actors.values()]
        .map((one) => {
          const p = project(middle(one)),
            box = canvas.getBoundingClientRect();
          return { one, far: Math.hypot(p.x - sx + box.left, p.y - sy + box.top) };
        })
        .filter(({ far }) => far < 60)
        .sort((a, b) => a.far - b.far)[0];
      if (hit) {
        hit.one.joy = Math.max(hit.one.joy, 0.7);
        poke('actor', hit.one.name, hit.one.id);
      }
    }
  };
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('webglcontextlost', lost);

  // ---- changing scenes ----------------------------------------------------------------------
  function clear() {
    [...actors.keys()].forEach(take);
    watched.clear();
    clearTrails();
    uncover();
    flights.forEach(({ thing }) => thing.removeFromParent());
    flights.clear();
    jobs.clear();
    if (ride) {
      drop(ride.body);
      ride.group.removeFromParent();
      ride = null;
    }
    scenery?.drop();
    scenery = null;
    if (stage) {
      stage.list.forEach(({ body, group }) => {
        drop(body);
        group.removeFromParent();
      });
      stage.set.removeFromParent();
      stage = null;
    }
    goal = null;
    close = null;
    steer = pond.visible = false;
    water = wet = lampOn = darkness = power = 0;
    lamp.intensity = beam.intensity = 0;
    ring.visible = touchRing.visible = false;
    arrows.forEach((m) => {
      m.visible = false;
    });
    if (globe) globe.group.visible = false;
    cam.fresh = true;
    scene.fog = null;
  }
  const sunny = (skyLight = 1.9, sunLight = 2.1) => {
    air.color.set('#ffffff');
    air.groundColor.set('#b9b4e6');
    air.intensity = skyLight;
    sun.color.set('#fff4d8');
    sun.intensity = sunLight;
  };
  resize();
  raf = requestAnimationFrame(tick);
  return {
    // The globe, with a pin for each place.
    globe({ pins, from, alarm }) {
      clear();
      mode = 'globe';
      globe ??= makeGlobe(scene, k, { solid, glow, reduced });
      globe.group.visible = true;
      scene.background = globe.sky;
      sunny(1.75, 2.3);
      sun.position.set(-9, 9, 16);
      sun.target.position.set(0, 0, 0);
      globe.setPins(pins, from);
      globe.setAlarm(alarm);
      globe.look(dirOf(from ?? pins.find(({ place: id }) => id === alarm).pin), true);
      if (from) globe.look(dirOf(pins.find(({ place: id }) => id === alarm).pin));
    },
    showPin: (pin) => globe?.look(dirOf(pin)),
    flyTo: (id, done) => globe.fly(id, done),
    // One place, ready to drive in.
    visit({ to, time = 'day' }) {
      clear();
      mode = 'place';
      place = to;
      scenery = makeScenery(scene, place, time, { solid, glow, low: light });
      const { fog, air: a, sun: s } = scenery.look;
      scene.fog = new Fog(...fog);
      if (sea()) scene.background = tint.set('#8fe3ff').clone();
      air.color.set(a[0]);
      air.groundColor.set(a[1]);
      sun.color.set(s[0]);
      newRide();
    },
    arrive: (done) => {
      ride.drop = 1;
      ride.landed = false;
      ride.arrive = done;
    },
    put: (name, id, at, more) => {
      put(name, id, at, more);
    },
    take,
    swap,
    cheer: (name, big = false) => {
      const one = actors.get(name);
      if (!one) return;
      one.joy = big ? 1.6 : 0.8;
      burst(middle(one), big ? 40 : 18, { fall: sea() ? 0.6 : 4 });
    },
    shake: (name) => {
      const one = actors.get(name);
      if (one) one.no = 1;
    },
    face: (name, turn) => {
      const one = actors.get(name);
      if (one) one.face = turn;
    },
    sink: (name, by) => {
      const one = actors.get(name);
      if (one) one.sunk = by;
    },
    // Driving
    steer: (on) => {
      steer = on;
      if (!on && ride) {
        ride.to = ride.held = null;
      }
      if (on && ride) ride.park = null;
    },
    goal: (at) => {
      goal = at ? () => (typeof at === 'string' ? actors.get(at)?.at : at) : null;
    },
    guide: (on) => {
      guide = on;
    },
    gentle: (on) => {
      gentle = on;
    },
    push: (dx, dy) => {
      if (steer && ride) ride.to = [ride.at[0] + dx * 3, ride.at[1] + dy * 3];
    },
    watch: (name, run, { r = 2.6, at = null } = {}) => {
      watched.set(name, { run, r, at });
    },
    unwatch: () => watched.clear(),
    park: (name) => {
      const one = actors.get(name);
      if (one && ride)
        ride.park = [
          clamp(one.at[0] - Math.max(2.4, one.span.x * 0.5 + 2.3), -25, 25),
          sea() ? one.at[1] + 0.5 : one.at[1] - 0.5,
        ];
    },
    follow: (name, gap = 3.6) => {
      const one = actors.get(name);
      if (one) one.way = { follow: true, gap };
    },
    walk: (name, to, done, speed) => {
      const one = actors.get(name);
      if (one) one.way = { to, done, speed };
    },
    distance: (name, to) => {
      const one = name === 'ride' ? ride : actors.get(name);
      return one ? Math.hypot(one.at[0] - to[0], one.at[1] - to[1]) : 99;
    },
    where: (name) => {
      const one = name === 'ride' ? ride : actors.get(name);
      return one ? [...one.at] : null;
    },
    trail,
    clearTrails,
    closeUp: (name, big, at) => {
      close = name ? { name, big, at } : null;
    },
    cover,
    uncover,
    // Something from the tray flies to whoever wanted it.
    give(id, name, from, done) {
      const one = actors.get(name);
      if (!one) {
        done?.();
        return;
      }
      const thing = make(id),
        box = canvas.getBoundingClientRect();
      aim(from.x || box.left + width / 2, from.y || box.bottom);
      thing.position.copy(ray.ray.at(4, V(0, 0, 0)));
      thing.scale.setScalar(0.5);
      scene.add(thing);
      const face = V(Math.cos(one.body.rotation.y), 0, -Math.sin(one.body.rotation.y));
      fly(
        thing,
        () =>
          middle(one)
            .add(face.clone().multiplyScalar(one.span.x * 0.42))
            .add(V(0, one.span.y * 0.22, 0.5)),
        {
          seconds: 0.7,
          size: 0.7,
          done: () => {
            drop(thing);
            one.joy = 1;
            burst(middle(one), 16);
            done?.();
          },
        },
      );
    },
    // Something on the ground hops into the ride.
    collect(name, done) {
      const one = actors.get(name);
      if (!one) return;
      actors.delete(name);
      watched.delete(name);
      one.group.position.add(one.body.position);
      fly(one.group, () => ride.group.position.clone().add(V(0, sea() ? 0.4 : 1.6, 0)), {
        seconds: 0.45,
        size: 0.25,
        done: () => {
          drop(one.body);
          one.group.removeFromParent();
          burst(ride.group.position.clone().add(V(0, 1, 0)), 10);
          done?.();
        },
      });
    },
    dry: (at) => {
      pond.position.copy(world(at));
      pond.position.y = 0.2;
      pond.visible = true;
      water = wet = 0;
    },
    pumped(name, part) {
      const one = actors.get(name);
      if (!one) return;
      one.pumped = performance.now();
      if (name === 'turbine') {
        power = part;
        const p = middle(one).add(V(-2.4, 1, 0.6));
        for (let i = 0; i < 3; i += 1)
          burst(p.clone().add(V(0, i * 0.5, 0)), 5, { colours: ['#ffffff', '#c4ecff'], speed: 1.6, fall: 0, up: 0.2 });
        return;
      }
      if (name === 'raincloud') {
        one.joy = 0.2;
        const p = one.group.position.clone();
        for (let i = 0; i < 9; i += 1)
          burst(p.clone().add(V((i - 4) * 0.3, 2.4, 0.2 + (i % 3) * 0.3)), 3, {
            colours: ['#3fb4ff', '#9adcff'],
            speed: 0.5,
            fall: 11,
            up: -1.5,
            size: 1.2,
          });
        return;
      }
      if (name === 'kitepole') {
        const p = middle(one).add(V(-2.6, 0.8, 0.6));
        for (let i = 0; i < 3; i += 1)
          burst(p.clone().add(V(0, i * 0.6, 0)), 5, { colours: ['#ffffff', '#ffd9e8'], speed: 1.6, fall: 0, up: 0.2 });
        return;
      }
      one.joy = name === 'pump' ? 0 : 0.25;
      if (name === 'pump') {
        water = 0.25 + part * 0.75;
        burst(middle(one).add(V(0.7, 0.1, 0.2)), 12, { colours: ['#6fd0ff', '#d9f5ff'], speed: 2 });
      } else {
        lampOn = part;
        if (part >= 1) {
          one.body.traverse((node) => {
            if (node.userData.lamp)
              node.children.forEach((mesh) => {
                mesh.material = k.paint('#fff7b0', true);
              });
          });
          burst(middle(one), 40, { fall: 0 });
        }
      }
    },
    sparkle: (name, n = 24) => {
      const one = actors.get(name);
      burst(one ? middle(one) : ride.group.position.clone(), n, { fall: sea() ? 0.4 : 4 });
    },
    after,
    listen: (fn) => {
      listener = fn;
    },
    // The whole crew dances with whoever they helped.
    party(who) {
      const keepPlace = place;
      clear();
      mode = 'party';
      place = keepPlace;
      const set = new Group(),
        c = PARTY[place];
      set.position.y = 300;
      scene.add(set);
      scene.background = tint.set(c[0]).clone();
      sunny(2, 2.2);
      sun.position.set(-5, 312, 10);
      sun.target.position.set(0, 301, 0);
      for (let i = 0; i < 14; i += 1) {
        const m = k.pane(set, 1.5, 26, 0.05, k.paint(i % 2 ? c[1] : c[0], true), 0, 1.4, -5.2);
        m.geometry = k.shape('ray', () => {
          const g = new PlaneGeometry(6.4, 26);
          const at = g.attributes.position;
          for (let j = 0; j < at.count; j += 1) if (at.getY(j) < 0) at.setX(j, 0);
          g.translate(0, 13, 0);
          return g;
        });
        m.rotation.z = (i / 14) * Math.PI * 2;
        m.castShadow = false;
      }
      k.drum(set, 5.2, 5.6, 0.5, c[2], 0, -0.26, 0, 48);
      k.drum(set, 5.22, 5.22, 0.12, '#ffffff', 0, -0.06, 0, 48).scale.y = 0.4;
      const add = (body, x, z, size, turn) => {
        const group = new Group();
        bake(body, solid, glow);
        body.scale.setScalar(size);
        group.add(body);
        group.position.set(x, 300, z);
        group.rotation.y = turn;
        scene.add(group);
        group.updateMatrixWorld(true);
        const box = new Box3().setFromObject(body),
          high = 300 - box.min.y;
        stage.list.push({ group, body, high, turn });
      };
      stage = { set, list: [] };
      const hero = buildThing(k, who),
        box = new Box3().setFromObject(hero),
        span = box.getSize(V(0, 0, 0)),
        size = Math.min((FAR_STAGE[who] ?? 2.5) / span.x, 2.6 / span.y, 2.2);
      add(hero, 0, FAR_STAGE[who] ? -1.1 : -0.4, size, FAR_STAGE[who] ? -0.4 : -0.75);
      add(buildKid(k, 'amari'), -2.45, 0.5, 1.12, -0.95);
      add(buildKid(k, 'askia'), 2.45, 0.6, 0.94, -2.1);
      add(buildPip(k), 1.35, 1.7, 0.9, -1.75);
      for (const x of [-2.5, 0, 2.5])
        after(0.1 + Math.abs(x) * 0.1, () => burst(V(x, 303.4, 0.4), 30, { speed: 3.4, life: 1.7 }));
    },
    confetti: () => {
      for (const x of [-2.5, 0, 2.5]) burst(V(x, 303, 0.6), 26, { speed: 3.2, life: 1.6 });
    },
    snap: (id) => {
      frozen = true;
      const url = snapThing(renderer, k, id, { ratio, build: buildThing });
      frozen = false;
      resize();
      return url;
    },
    // What is covered: `n` from the bottom, `right` from the right.
    setInset: (n, right = 0) => {
      if (n !== inset || right !== side) {
        inset = n;
        side = right;
        resize();
      }
    },
    spot(name) {
      if (mode !== 'place') return null;
      const one = name === 'ride' ? { group: ride.group, mid: V(0, 0.6, 0) } : actors.get(name);
      return one ? project(at3.copy(one.group.position).add(one.mid).clone()) : null;
    },
    box: () => canvas.getBoundingClientRect(),
    spotAt: (at) => (mode === 'place' ? project(world(at)) : null),
    rubOne: () => {
      const bit = rub?.list.find((one) => !one.v);
      if (bit) off(bit);
    },
    nextBit: () => {
      const bit = rub?.list.find((one) => !one.v);
      return bit ? project(bit.group.position) : null;
    },
    bits: () => (rub?.list ?? []).filter((one) => !one.v).map((one) => project(one.group.position)),
    pin: (id) => {
      if (mode !== 'globe') return null;
      const p = globe.pins[id].group.getWorldPosition(V(0, 0, 0));
      return { ...project(p), facing: p.normalize().dot(camera.position.clone().normalize()) };
    },
    state: () => ({
      mode,
      place,
      ride: ride && { at: [...ride.at], speed: ride.speed, drop: ride.drop },
      actors: [...actors.values()].map(({ name, id, at }) => ({ name, id, at: [...at] })),
      steer,
      goal: goal?.() ?? null,
      watched: [...watched.keys()],
      rub: rub ? rub.list.filter((one) => !one.v).length : null,
      close: close?.name ?? null,
      water,
      power,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      ratio,
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      clear();
      globe?.drop();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('webglcontextlost', lost);
      owned.forEach((thing) => thing.dispose());
      bits.dispose();
      k.dispose();
      renderer.dispose();
    },
  };
}
export { RADIUS };
