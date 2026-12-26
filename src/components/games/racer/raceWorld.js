import {
  BufferAttribute,
  BufferGeometry,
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
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { isLightDevice, sharpness } from '../../shared/graphics.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { snapThing } from '../worldquest/questModels.js';
import { GATES, LANE, LENGTH, gateAt, trackOf } from './racePlan.js';
import { LOOKS, RIDERS, buildKart, buildSide, roadStar, signMap } from './raceModels.js';

const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, low, high) => Math.min(high, Math.max(low, v)),
  smooth = (t) => t * t * (3 - 2 * t);
const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const FROM = -70,
  TO = LENGTH + 170,
  CHUNK = 48,
  EDGE = LANE * 1.5 + 0.5;
export const FINISH = gateAt(GATES - 1) + 66;
export const ASK = 66; // how far before a gate its question is asked
const RAINBOW = ['#ff5d6c', '#ff9f3d', '#ffe04a', '#5fe07a', '#4fc3ff', '#a77bff'];

export function createRaceWorld(canvas, { reduced = false, on = () => {}, onLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false }),
    light = isLightDevice();
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    alive = true,
    raf = 0,
    before = performance.now(),
    slow = 0,
    frames = 0,
    mode = null,
    clock = 0;
  renderer.setPixelRatio(ratio);
  const k = questKit(),
    low = questKit({ low: true }),
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    };
  const solid = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.04 })),
    glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scene = new Scene(),
    camera = new PerspectiveCamera(58, 1, 0.1, 420),
    air = new HemisphereLight('#ffffff', '#c9d8a8', 1.9),
    sun = new DirectionalLight('#fff4d8', 2.2);
  scene.add(air, sun, sun.target);
  const skies = new Map(),
    sky = (id) => {
      if (skies.has(id)) return skies.get(id);
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 512;
      const g = c.getContext('2d'),
        paint = g.createLinearGradient(0, 0, 0, 512),
        [top, bottom] = LOOKS[id].sky;
      paint.addColorStop(0, top);
      paint.addColorStop(0.62, bottom);
      paint.addColorStop(1, bottom);
      g.fillStyle = paint;
      g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 90 && id === 'space'; i += 1) {
        g.fillStyle = ['#ffffff', '#ffe9a8', '#a8e4ff'][i % 3];
        g.globalAlpha = 0.4 + odd(i) * 0.6;
        g.fillRect(odd(i + 7) * 256, odd(i + 31) * 330, 1.6, 1.6);
      }
      const map = own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      skies.set(id, map);
      return map;
    };

  // ---- sparks, dust and confetti -------------------------------------------
  const N = 170,
    bits = new InstancedMesh(own(new SphereGeometry(0.13, 6, 5)), own(new MeshBasicMaterial()), N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 }));
  bits.frustumCulled = false;
  scene.add(bits);
  let nextSpark = 0;
  const tint = new Color(),
    m4 = new Matrix4(),
    still = new Quaternion(),
    big3 = new Vector3();
  function burst(
    p,
    n,
    {
      speed = 5,
      colours = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e'],
      life = 0.9,
      size = 1,
      fall = 9,
      up = 1.3,
      carry = null,
    } = {},
  ) {
    if (reduced) return;
    for (let i = 0; i < n; i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.copy(p);
      b.fall = fall;
      b.size = size * (0.6 + Math.random() * 0.8);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * up * (0.4 + Math.random() * 0.6), Math.sin(a) * speed * Math.random());
      if (carry) b.v.addScaledVector(carry.way, carry.speed);
      bits.setColorAt(nextSpark, tint.set(colours[i % colours.length]));
      nextSpark = (nextSpark + 1) % N;
    }
    bits.instanceColor.needsUpdate = true;
  }
  function sparks(dt) {
    spark.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
      }
      m4.compose(b.p, still, big3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  // ---- the road -----------------------------------------------------------------
  let road = null;
  const at = (s) => {
    const i = clamp(s - FROM, 0, road.frames.length - 1.001),
      a = Math.floor(i),
      f = i - a,
      p = road.frames[a],
      q = road.frames[a + 1];
    return {
      x: lerp(p.x, q.x, f),
      y: lerp(p.y, q.y, f),
      z: lerp(p.z, q.z, f),
      turn: lerp(p.turn, q.turn, f),
      tilt: lerp(p.tilt, q.tilt, f),
    };
  };
  const spot = (s, side = 0, up = 0, out = new Vector3()) => {
    const f = at(s);
    return out.set(f.x + Math.cos(f.turn) * side, f.y + up, f.z + Math.sin(f.turn) * side);
  };
  function layRoad(id) {
    const {
        bend: [turn, long, phase],
        hill: [high, wide],
      } = trackOf(id),
      list = [];
    let x = 0,
      z = 0;
    for (let s = FROM; s <= TO; s += 1) {
      const start = smooth(clamp(s / 60, 0, 1)),
        angle = turn * (Math.sin(s / long + phase) * 0.75 + Math.sin((s / long) * 2.3 + phase * 2) * 0.25) * start,
        y = high * Math.sin(s / wide + phase) * start;
      list.push({ x, y, z, turn: angle, tilt: 0 });
      x += Math.sin(angle);
      z -= Math.cos(angle);
    }
    list.forEach((f, i) => {
      f.tilt = Math.atan2((list[i + 1] ?? f).y - (list[i - 1] ?? f).y, 2);
    });
    return list;
  }
  // A long strip along the road. `sides` are distances from the middle.
  function strip(group, sides, step, up, colour, material) {
    const place = [],
      shade = [],
      index = [],
      rows = Math.floor((TO - FROM) / step),
      wide = sides.length,
      c = new Color(),
      p = new Vector3();
    for (let i = 0; i <= rows; i += 1)
      for (let j = 0; j < wide; j += 1) {
        const s = FROM + i * step;
        spot(s, sides[j], up(s, sides[j]), p);
        place.push(p.x, p.y, p.z);
        c.set(colour(i, j, s));
        shade.push(c.r, c.g, c.b);
      }
    for (let i = 0; i < rows; i += 1)
      for (let j = 0; j < wide - 1; j += 1) {
        const a = i * wide + j,
          b = a + 1,
          d = a + wide,
          e = d + 1;
        index.push(a, b, d, b, e, d);
      }
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
    shape.setAttribute('color', new BufferAttribute(new Float32Array(shade), 3));
    shape.setIndex(index);
    // Kerbs and dashes change colour sharply, so each piece keeps its own corners.
    const sharp = shape.toNonIndexed();
    shape.dispose();
    sharp.computeVertexNormals();
    const mesh = new Mesh(road.hold(sharp), material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  function build(id) {
    drop();
    const look = LOOKS[id],
      group = new Group(),
      kept = [];
    road = {
      id,
      look,
      group,
      kept,
      hold: (thing) => {
        kept.push(thing);
        return thing;
      },
      frames: layRoad(id),
      chunks: [],
      gates: [],
      things: [],
      movers: [],
    };
    scene.add(group);
    scene.background = sky(id);
    scene.fog = new Fog(look.fog, light ? 70 : 95, light ? 165 : 215);
    const [a, b, c] = look.air;
    air.color.set(a);
    air.groundColor.set(b);
    air.intensity = c;
    sun.color.set(look.sun[0]);
    sun.intensity = look.sun[1];
    const flat = road.hold(new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })),
      plain = road.hold(new MeshBasicMaterial({ vertexColors: true }));
    const lump = (s, side) =>
      -0.12 - Math.max(0, Math.abs(side) - 8) * 0.05 + (Math.abs(side) > 9 ? Math.sin(s * 0.11 + side) * 0.5 : 0);
    strip(group, [-70, -40, -24, -14, -EDGE - 0.4], 4, lump, (i, j) => look.land[(i + j) % 2], flat);
    strip(group, [EDGE + 0.4, 14, 24, 40, 70], 4, lump, (i, j) => look.land[(i + j) % 2], flat);
    if (look.road === 'rainbow')
      strip(
        group,
        [-EDGE, -EDGE * 0.667, -EDGE * 0.333, 0, EDGE * 0.333, EDGE * 0.667, EDGE],
        2,
        () => 0,
        (i, j) => RAINBOW[Math.min(5, j)],
        flat,
      );
    else
      strip(
        group,
        [-EDGE, EDGE],
        2,
        () => 0,
        () => look.road,
        flat,
      );
    // Two dashed lines, so he can see three lanes.
    const dash = strip(
        group,
        [-LANE / 2 - 0.09, -LANE / 2 + 0.09, LANE / 2 - 0.09, LANE / 2 + 0.09],
        2,
        () => 0.03,
        () => '#ffffff',
        plain,
      ),
      cut = dash.geometry.attributes.position,
      corners = 6 * 3;
    for (let q = 0; q < cut.count / 6; q += 1) {
      const row = Math.floor(q / 3),
        col = q % 3;
      if (col === 1 || row % 4 > 1) for (let i = 0; i < 6; i += 1) cut.array.set([0, -90, 0], q * corners + i * 3);
    }
    for (const side of [-1, 1])
      strip(
        group,
        side < 0 ? [-EDGE - 0.75, -EDGE - 0.6, -EDGE] : [EDGE, EDGE + 0.6, EDGE + 0.75],
        2,
        (s, d) => (Math.abs(d) > EDGE + 0.7 ? -0.2 : Math.abs(d) > EDGE + 0.1 ? 0.22 : 0.02),
        (i) => look.edge[Math.floor(i / 2) % 2],
        look.road === 'rainbow' ? plain : flat,
      );
    // Everything beside the road, melted into one piece for each stretch.
    const made = new Map(),
      model = (name) => {
        if (!made.has(name)) made.set(name, buildSide(low, name));
        return made.get(name).clone();
      };
    const stand = (all, name, s, side, size, n, faceRoad = false) => {
      const one = model(name),
        f = at(s);
      spot(s, side, lump(s, side) - 0.05, one.position);
      one.scale.setScalar(size);
      one.rotation.y = faceRoad ? (side < 0 ? 0 : Math.PI) - f.turn : odd(n) * TAU;
      all.add(one);
    };
    for (let from = FROM, n = 0; from < TO; from += CHUNK, n += 1) {
      const all = new Group();
      let i = 0;
      for (let s = from; s < from + CHUNK; s += light ? 9.6 : 6.9, i += 1)
        for (const side of [-1, 1]) {
          const seed = n * 40 + i * 2 + (side > 0 ? 1 : 0);
          stand(
            all,
            look.near[Math.floor(odd(seed) * look.near.length)],
            s + odd(seed + 5) * 4,
            side * (8.2 + odd(seed + 9) * 4.4),
            0.85 + odd(seed + 3) * 0.5,
            seed,
          );
        }
      for (let s = from, j = 0; s < from + CHUNK; s += light ? 24 : 16, j += 1)
        for (const side of [-1, 1]) {
          const seed = n * 50 + j * 2 + (side > 0 ? 701 : 700),
            name = look.far[(n + j + (side > 0 ? 2 : 0)) % look.far.length],
            huge = ['volcano', 'planet', 'planet2'].includes(name);
          stand(
            all,
            name,
            s + odd(seed) * 8,
            side * (huge ? 42 + odd(seed) * 14 : 17 + odd(seed + 2) * 15),
            1.15 + odd(seed + 4) * 0.5,
            seed,
            ['house', 'longneck', 'igloo'].includes(name),
          );
        }
      bake(all, solid, glow);
      group.add(all);
      road.chunks.push({ from, all });
    }
    made.clear();
    for (let i = 0; i < 9 && id !== 'space'; i += 1) {
      const cloud = new Group(),
        white = low.paint('#ffffff', true);
      for (let j = 0; j < 4; j += 1) low.ball(cloud, 2.4, white, j * 2.6 - 4, Math.sin(j * 2) * 0.8, 0).scale.y = 0.6;
      const s = i * 90,
        side = (i % 2 ? 1 : -1) * (32 + odd(i) * 24);
      bake(cloud, solid, glow);
      spot(s, side, 24 + odd(i + 4) * 9, cloud.position);
      group.add(cloud);
    }
    // Gates, and the start and finish.
    for (let i = 0; i < GATES; i += 1) road.gates.push(makeGate(gateAt(i)));
    banner(2, '#2fb457');
    banner(FINISH, '#24305c');
  }
  const archShape = own(new TorusGeometry(1.42, 0.2, 8, 24, Math.PI)),
    boardShape = own(new PlaneGeometry(2.7, 2.7)),
    postShape = own(new PlaneGeometry(0.01, 0.01));
  function makeGate(s) {
    const group = new Group(),
      f = at(s),
      lanes = [];
    spot(s, 0, 0, group.position);
    group.rotation.y = -f.turn;
    group.visible = false;
    for (let i = 0; i < 3; i += 1) {
      const lane = new Group();
      lane.position.x = (i - 1) * LANE;
      const paint = road.hold(new MeshStandardMaterial({ color: '#4fc3ff', roughness: 0.4, emissive: '#000000' })),
        arch = new Mesh(archShape, paint);
      arch.scale.y = 1.75;
      arch.position.y = 0.1;
      const board = new Mesh(boardShape, road.hold(new MeshBasicMaterial({ transparent: true, fog: false })));
      board.position.set(0, 4.1, 0.12);
      lane.add(arch, board);
      group.add(lane);
      lanes.push({ lane, paint, board, map: null });
    }
    road.group.add(group);
    return { s, group, lanes, q: null, done: false, glow: null, joy: 0 };
  }
  function banner(s, colour) {
    const g = new Group(),
      f = at(s);
    for (const x of [-EDGE - 0.9, EDGE + 0.9]) {
      k.drum(g, 0.22, 0.28, 6.4, '#ffffff', x, 3.2, 0, 14);
      k.ball(g, 0.36, '#ffcf2e', x, 6.5, 0);
    }
    for (let i = 0; i < 16; i += 1)
      for (let j = 0; j < 2; j += 1)
        k.box(g, 0.86, 0.72, 0.24, (i + j) % 2 ? '#ffffff' : colour, -6.45 + i * 0.86, 5.3 + j * 0.72, 0, 0.02);
    for (let i = 0; i < 12; i += 1)
      for (let j = 0; j < 2; j += 1)
        k.pane(g, 0.9, 0.02, 0.9, (i + j) % 2 ? '#ffffff' : '#24305c', -4.95 + i * 0.9, 0.05, -0.45 + j * 0.9);
    bake(g, solid, glow);
    spot(s, 0, 0, g.position);
    g.rotation.order = 'YXZ';
    g.rotation.set(f.tilt, -f.turn, 0);
    road.group.add(g);
  }
  // Stars, cones, puddles, boosts and ramps.
  const THING = {
    star: (g) => {
      const m = k.put(g, roadStar(k), '#ffd21f', 0, 1.05, 0);
      m.scale.setScalar(1.5);
    },
    cone: (g) => {
      k.cone(g, 0.42, 1.05, '#ff7a1f', 0, 0.6, 0, 16);
      k.drum(g, 0.27, 0.33, 0.2, '#ffffff', 0, 0.62, 0, 16);
      k.box(g, 1, 0.12, 1, '#ff7a1f', 0, 0.08, 0, 0.04);
    },
    puddle: (g) => {
      for (const [x, z, r] of [
        [0, 0, 1.1],
        [0.7, 0.4, 0.62],
        [-0.65, -0.35, 0.66],
      ]) {
        const m = k.drum(g, r, r, 0.03, k.paint(road.id === 'candy' ? '#7a4a2c' : '#58b9ff', true), x, 0.05, z, 26);
        m.scale.z = 1.3;
      }
    },
    boost: (g) => {
      k.box(g, 2.3, 0.06, 3, '#24305c', 0, 0.05, 0, 0.02);
      for (let i = 0; i < 3; i += 1)
        for (const s of [-1, 1]) {
          const m = k.box(g, 1.1, 0.05, 0.3, k.paint('#7dff8a', true), s * 0.4, 0.1, 0.95 - i * 0.85, 0.01);
          m.rotation.y = s * -0.6;
        }
    },
    ramp: (g) => {
      const r = new Group();
      r.rotation.x = 0.27;
      r.position.set(0, 0.72, 0);
      g.add(r);
      k.box(r, LANE * 3, 0.24, 5.6, '#ffb52e', 0, 0, 0, 0.05);
      for (let i = 0; i < 3; i += 1)
        for (const s of [-1, 1])
          for (const x of [-1, 0, 1]) {
            const m = k.box(r, 1, 0.06, 0.28, '#ffffff', x * LANE + s * 0.36, 0.14, 1.6 - i * 1.4, 0.01);
            m.rotation.y = s * -0.6;
          }
    },
  };
  function addThing({ kind, s, lane }, up = 0) {
    const g = new Group(),
      f = at(s),
      body = new Group();
    THING[kind](body);
    bake(body, solid, glow);
    g.add(body);
    spot(s, (lane - 1) * LANE, up, g.position);
    g.rotation.order = 'YXZ';
    g.rotation.set(f.tilt, -f.turn, 0);
    g.visible = false;
    road.group.add(g);
    road.things.push({ kind, s, lane, up, g, body, gone: false, v: null });
  }

  // ---- karts -------------------------------------------------------------------------
  const shade = own(new MeshBasicMaterial({ color: '#101a3a', transparent: true, opacity: 0.26, depthWrite: false })),
    blob = own(new CircleGeometry(1.5, 28));
  function newKart(id, driver, s, side) {
    const body = bake(buildKart(k, id, driver), solid, glow),
      group = new Group(),
      under = new Mesh(blob, shade);
    under.rotation.x = -Math.PI / 2;
    under.scale.set(0.62, 1, 1);
    under.position.y = 0.06;
    body.rotation.y = Math.PI / 2;
    const sway = new Group();
    sway.add(body);
    group.add(sway, under);
    group.rotation.order = 'YXZ';
    scene.add(group);
    return { id, group, sway, body, under, s, side, up: 0, vy: 0, speed: 0, spin: 0, hop: 0, lean: 0, flash: 0 };
  }
  const dropKart = (one) => {
    if (!one) return;
    unbake(one.body);
    one.group.removeFromParent();
  };
  function setKart(one, dt) {
    const f = at(one.s);
    spot(one.s, one.side, one.up, one.group.position);
    one.group.rotation.set(one.up > 0.3 ? f.tilt * 0.4 + clamp(one.vy * 0.03, -0.25, 0.3) : f.tilt, -f.turn, 0);
    one.under.position.y = 0.06 - one.up;
    one.under.scale.set(0.62 / (1 + one.up * 0.3), 1 / (1 + one.up * 0.3), 1);
    one.sway.rotation.set(0, -one.lean * 0.42 + (one.spin > 0 ? smooth(1 - one.spin) * TAU : 0), -one.lean * 0.13);
    one.sway.position.y =
      (one.hop > 0 ? Math.abs(Math.sin(one.hop * 7)) * 0.7 : 0) +
      (reduced ? 0 : Math.sin(clock * 26 + one.s) * 0.012 * Math.min(1, one.speed / 10));
    one.spin = Math.max(0, one.spin - dt / 0.85);
    one.hop = Math.max(0, one.hop - dt);
    one.body.userData.wheels.forEach((part) => {
      if (part.userData.roll) part.rotation.z -= (one.speed * dt) / part.userData.roll;
    });
  }

  let me = null,
    rivals = [],
    run = null,
    stage = null,
    view = 0;
  const camAt = new Vector3(),
    camLook = new Vector3(),
    wantAt = new Vector3(),
    wantLook = new Vector3();
  let fresh = true;

  function drive(dt) {
    const { cruise } = run,
      gate = road.gates.find((one) => !one.done),
      ahead = gate ? gate.s - me.s : 999;
    let want = run.stopping ? Math.max(0, (FINISH + 34 - me.s) * 0.75) : run.going ? cruise : 0;
    // A little slower while he is choosing, so there is always time.
    if (gate?.q && ahead < ASK && run.turbo <= 0 && !run.stopping) want *= run.calm;
    if (run.turbo > 0) {
      run.turbo -= dt;
      want += 11;
    }
    if (me.spin > 0) want *= 0.5;
    if (run.bump > 0) {
      run.bump -= dt;
      want *= 0.7;
    }
    me.speed = lerp(me.speed, want, Math.min(1, dt * (run.turbo > 0 ? 3.4 : 2.2)));
    const was = me.s;
    me.s += me.speed * dt;
    const to = (run.lane - 1) * LANE,
      dx = to - me.side,
      move = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(1.2, Math.abs(dx) * 5.2) * dt * (me.speed > 2 ? 1 : 0.4));
    me.side += move;
    me.lean = lerp(me.lean, clamp(move / Math.max(dt, 0.001) / 9, -1, 1), Math.min(1, dt * 9));
    // Up the ramp, and through the air.
    const ramp = road.things.find((one) => one.kind === 'ramp' && me.s > one.s - 2.8 && me.s < one.s + 2.8);
    if (ramp) {
      me.up = ((me.s - ramp.s + 2.8) / 5.6) * 1.45;
      me.vy = 0;
      run.onRamp = true;
    } else {
      if (run.onRamp) {
        run.onRamp = false;
        me.vy = 8.4;
        on('jump');
      }
      if (me.up > 0 || me.vy > 0) {
        me.vy -= 15 * dt;
        me.up += me.vy * dt;
        if (me.up <= 0) {
          me.up = 0;
          me.vy = 0;
          if (!reduced) burst(me.group.position, 12, { colours: ['#ffffff', '#e8e0d0'], size: 1.4, speed: 3, fall: 2 });
          on('land');
        }
      }
    }
    for (const one of road.things) {
      if (one.gone || one.kind === 'ramp' || one.s < was - 1.6 || one.s > me.s + 1.7) continue;
      const near = Math.abs((one.lane - 1) * LANE - me.side);
      if (one.kind === 'star') {
        if (near < 1.75 && (one.up > 0 ? me.up > 0.4 : me.up < 1.4)) {
          one.gone = true;
          one.g.visible = false;
          burst(one.g.position.clone().setY(one.g.position.y + 1.1), 9, {
            colours: ['#ffd21f', '#fff3b0'],
            speed: 4,
            carry: { way: way(me.s), speed: me.speed * 0.8 },
          });
          on('star');
        }
      } else if (near < 1.5 && me.up < 0.8) {
        one.gone = true;
        if (one.kind === 'boost') {
          run.turbo = Math.max(run.turbo, 0.9);
          on('boost');
        } else if (one.kind === 'puddle') {
          me.spin = 1;
          burst(me.group.position, 22, {
            colours: road.id === 'candy' ? ['#7a4a2c', '#a8703f'] : ['#58b9ff', '#d4f2ff'],
            speed: 6,
          });
          on('puddle');
        } else {
          one.v = new Vector3()
            .copy(way(me.s))
            .multiplyScalar(me.speed * 1.5)
            .setY(9);
          run.bump = 0.5;
          on('cone');
        }
      }
    }
    if (gate) {
      if (ahead < ASK && !gate.asked) {
        gate.asked = true;
        on('ask', road.gates.indexOf(gate));
      }
      if (me.s >= gate.s) {
        gate.done = true;
        const lane = clamp(Math.round(me.side / LANE) + 1, 0, 2);
        on('gate', { i: road.gates.indexOf(gate), lane });
      }
    }
    if (!run.stopping && me.s >= FINISH) {
      run.stopping = true;
      run.over = 1.7;
      for (const x of [-4, 0, 4]) burst(spot(FINISH, x, 5), 24, { speed: 7, life: 1.6, size: 1.4, fall: 5 });
      on('finish');
    }
    if (run.stopping && run.over > 0) {
      run.over -= dt;
      if (run.over <= 0) {
        mode = 'won';
        view = 0;
        me.hop = 2.4;
        on('won');
      }
    }
    if (!reduced && run.turbo > 0 && me.speed > 4)
      for (const x of [-0.42, 0.42])
        burst(spot(me.s - 1.6, me.side + x, 0.5 + me.up), 1, {
          colours: ['#ffb02e', '#ff5d2e', '#fff3b0'],
          size: 1.4,
          speed: 2.2,
          fall: -1,
          life: 0.26,
          carry: { way: way(me.s), speed: me.speed * 0.72 },
        });
  }
  const way = (s) => {
    const f = at(s);
    return new Vector3(Math.sin(f.turn), 0, -Math.cos(f.turn));
  };
  function others(dt) {
    rivals.forEach((one, i) => {
      if (mode === 'won') {
        one.gap = -2.6 - i * 0.9;
        one.lane = [0, 2, 1][i];
        if (i === 2) one.gap = -5.4;
      } else if (Math.abs(one.off) < 6.5 && Math.abs((one.lane - 1) * LANE - me.side) < 2)
        one.lane = one.lane === 1 ? (me.side > 0 ? 0 : 2) : 1;
      else if (Math.random() < dt * 0.16) one.lane = Math.floor(Math.random() * 3);
      // Never two of them in the same place.
      for (const two of rivals)
        if (two !== one && Math.abs(two.off - one.off) < 4 && two.lane === one.lane && i > rivals.indexOf(two))
          one.lane = (one.lane + 1) % 3;
      const want = one.gap + (reduced || mode === 'won' ? 0 : Math.sin(clock * 0.7 + i * 2) * 0.9),
        was = one.off;
      one.off = lerp(one.off, want, Math.min(1, dt * (one.passing > 0 ? 1.5 : 0.9)));
      one.passing = Math.max(0, (one.passing ?? 0) - dt);
      one.s = me.s + one.off;
      one.speed = me.speed + (one.off - was) / Math.max(dt, 0.001);
      const to = (one.lane - 1) * LANE,
        dx = to - one.side,
        move = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(0.8, Math.abs(dx) * 3) * dt);
      one.side += move;
      one.lean = lerp(one.lean, clamp(move / Math.max(dt, 0.001) / 9, -1, 1), dt * 6);
      const ramp = road.things.find((r) => r.kind === 'ramp' && one.s > r.s - 2.8 && one.s < r.s + 2.8);
      if (ramp) {
        one.up = ((one.s - ramp.s + 2.8) / 5.6) * 1.45;
        one.fly = true;
      } else {
        if (one.fly) {
          one.fly = false;
          one.vy = 8;
        }
        one.vy -= 15 * dt;
        one.up = Math.max(0, one.up + one.vy * dt);
        if (!one.up) one.vy = 0;
      }
      setKart(one, dt);
      one.group.visible = one.off > -14;
    });
  }
  function look(dt) {
    const aspect = width / height,
      wide = (Math.atan(Math.tan(0.56) / aspect) * 360) / Math.PI;
    let fov = clamp(Math.max(54, wide), 54, 86);
    if (mode === 'garage') {
      fov = aspect < 0.8 ? 58 : 42;
      wantAt.set(0, 502.6, 9.4);
      wantLook.set(0, stage.lift, 0);
    } else if (mode === 'won') {
      view += dt;
      const a = 0.55 + Math.sin(view * 0.35) * 0.35;
      spot(me.s + Math.cos(a) * (aspect < 0.8 ? 10.5 : 7.6), me.side + Math.sin(a) * 7, 3, wantAt);
      spot(me.s - 1.2, me.side * 0.6, aspect < 0.8 ? 0.4 : 1.5, wantLook);
    } else {
      if (run?.turbo > 0 && !reduced) fov += 7;
      spot(me.s - 8.6, me.side * 0.62, 4.7 + me.up * 0.35, wantAt);
      spot(me.s + 13, me.side * 0.36, 1.5 + me.up * 0.2, wantLook);
    }
    if (fresh) {
      camAt.copy(wantAt);
      camLook.copy(wantLook);
      camera.fov = fov;
      fresh = false;
    } else if (mode === 'race') {
      camAt.copy(wantAt);
      camLook.lerp(wantLook, Math.min(1, dt * 12));
      camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 4));
    } else {
      const e = Math.min(1, dt * 2.6);
      camAt.lerp(wantAt, e);
      camLook.lerp(wantLook, e);
      camera.fov = lerp(camera.fov, fov, e);
    }
    camera.position.copy(camAt);
    camera.lookAt(camLook);
    camera.updateProjectionMatrix();
    if (road && me) {
      sun.position.copy(camAt).add(big3.set(-14, 30, 16));
      sun.target.position.copy(camLook);
      sun.target.updateMatrixWorld();
    }
  }
  function show(dt) {
    road.chunks.forEach(({ from, all }) => {
      all.visible = from + CHUNK > me.s - 34 && from < me.s + (light ? 165 : 215);
    });
    road.gates.forEach((gate) => {
      gate.group.visible = Boolean(gate.q) && gate.s > me.s - 14;
      if (!gate.group.visible) return;
      gate.joy = Math.max(0, gate.joy - dt);
      gate.lanes.forEach(({ lane, paint, board }, i) => {
        const win = gate.glow === i;
        if (win) {
          const p = 0.5 + Math.sin(clock * 9) * 0.5;
          paint.color.set('#2fe06a');
          paint.emissive.set('#19a34a').multiplyScalar(0.4 + p * 0.6);
          board.scale.setScalar(1.08 + p * 0.14);
        }
        if (gate.joy > 0 && gate.won === i) board.rotation.y = gate.joy * 9;
        if (gate.lost !== undefined && gate.lost === i) lane.rotation.z = Math.sin(clock * 26) * 0.06;
      });
    });
    for (const one of road.things) {
      const near = one.s > me.s - 12 && one.s < me.s + (light ? 100 : 135);
      if (one.v) {
        one.v.y -= 20 * dt;
        one.g.position.addScaledVector(one.v, dt);
        one.g.rotation.x += dt * 9;
        one.g.visible = near && one.g.position.y > at(one.s).y - 3;
        continue;
      }
      if (one.gone && one.kind === 'star') continue;
      one.g.visible = near;
      if (near && one.kind === 'star' && !reduced) one.body.rotation.y = Math.sin(clock * 3 + one.s) * 0.75;
    }
  }
  const tick = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gone = (now - before) / 1000,
      dt = Math.min(0.05, gone);
    before = now;
    clock += dt;
    if (!mode) return;
    if (gone > 0.0001 && gone < 0.4) {
      frames += 1;
      slow += gone;
      if (frames === 60) {
        if (slow / 60 > 1 / 36 && ratio > 0.6) {
          ratio = Math.max(0.6, ratio * 0.82);
          renderer.setPixelRatio(ratio);
          resize();
        }
        frames = 0;
        slow = 0;
      }
    }
    if (mode === 'garage') {
      if (!reduced) stage.kart.group.rotation.y += dt * 0.7;
      stage.kart.hop = Math.max(0, stage.kart.hop - dt);
      stage.kart.sway.position.y = stage.kart.hop > 0 ? Math.abs(Math.sin(stage.kart.hop * 7)) * 0.8 : 0;
    } else {
      drive(dt);
      setKart(me, dt);
      others(dt);
      show(dt);
      if (mode === 'won' && !reduced && Math.random() < dt * 5)
        burst(spot(me.s + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 11, 6), 7, {
          speed: 2.4,
          life: 2,
          size: 1.2,
          fall: 3,
          up: 0.6,
        });
    }
    look(dt);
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
  function drop() {
    if (road) {
      road.group.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
      });
      road.gates.forEach(({ lanes }) => lanes.forEach(({ map }) => map?.dispose()));
      road.kept.forEach((thing) => thing.dispose());
      road.group.removeFromParent();
      road = null;
    }
    dropKart(me);
    me = null;
    rivals.forEach(dropKart);
    rivals = [];
    run = null;
    if (stage) {
      dropKart(stage.kart);
      stage.set.removeFromParent();
      stage = null;
    }
    spark.forEach((b) => {
      b.t = 9;
    });
  }
  resize();
  raf = requestAnimationFrame(tick);

  return {
    // The kart on its stand, turning round.
    garage(id, driver, track) {
      const was = stage?.kart.group.rotation.y ?? -0.7;
      drop();
      mode = 'garage';
      fresh = true;
      scene.fog = null;
      scene.background = sky(track);
      air.color.set('#ffffff');
      air.groundColor.set('#c9b8f0');
      air.intensity = 1.9;
      sun.color.set('#fff4d8');
      sun.intensity = 2.3;
      sun.position.set(-5, 512, 9);
      sun.target.position.set(0, 500, 0);
      sun.target.updateMatrixWorld();
      const set = new Group();
      set.position.y = 500;
      k.drum(set, 2.5, 2.7, 0.36, '#ffcf2e', 0, -0.2, 0, 48);
      k.drum(set, 2.3, 2.3, 0.1, '#ffffff', 0, 0, 0, 48);
      scene.add(set);
      const kart = newKart(id, driver, 0, 0);
      kart.group.position.set(0, 500.06, 0);
      kart.group.rotation.y = was;
      kart.hop = 0.45;
      stage = { set, kart, lift: 500 };
    },
    lift: (n) => {
      if (stage) stage.lift = 500 + n;
    },
    race({ track, kart, driver, things, big, calm }) {
      build(track);
      me = newKart(kart, driver, 0, 0);
      rivals = RIDERS.map(([who, own], i) =>
        Object.assign(newKart(own === kart ? 'fire' : own, who, 0, 0), {
          off: [4.2, 7.4, 10.6][i] - 6,
          gap: [9, 15, 21][i],
          lane: [0, 2, 1][i],
          side: ([0, 2, 1][i] - 1) * LANE,
        }),
      );
      rivals[2].off = 3.8;
      rivals[0].off = 0.4;
      rivals[1].off = 1.2;
      things.forEach((one) => {
        addThing(one);
        if (one.kind === 'ramp')
          for (let i = 0; i < 5; i += 1)
            addThing({ kind: 'star', s: one.s + 7 + i * 2.6, lane: 1 }, 1.7 + Math.sin((i / 4) * Math.PI) * 1.1);
      });
      run = { lane: 1, going: false, turbo: 0, bump: 0, cruise: big ? 17 : 14.5, calm, stopping: false, over: 0, onRamp: false };
      rivals.forEach((one) => {
        one.wait = one.gap;
        one.gap = one.off;
      });
      mode = 'race';
      fresh = true;
    },
    go() {
      if (!run) return;
      run.going = true;
      rivals.forEach((one) => {
        one.gap = one.wait;
      });
      on('go');
    },
    lane: (n) => {
      if (run && mode === 'race' && !run.stopping) run.lane = clamp(n, 0, 2);
    },
    laneNow: () => run?.lane ?? 1,
    ask(i, q) {
      const gate = road?.gates[i];
      if (!gate) return;
      gate.q = q;
      gate.lanes.forEach((one, j) => {
        one.map?.dispose();
        one.map = signMap(q.show, q.lanes[j]);
        one.board.material.map = one.map;
        one.board.material.needsUpdate = true;
      });
    },
    glow: (i, lane) => {
      const gate = road?.gates[i];
      if (gate) gate.glow = lane;
    },
    won(i, lane) {
      const gate = road?.gates[i];
      if (!gate) return;
      gate.joy = 0.7;
      gate.won = lane;
      run.turbo = 1.7;
      burst(spot(gate.s + 3, (lane - 1) * LANE, 3.4), 34, { speed: 7, carry: { way: way(me.s), speed: me.speed } });
    },
    lost: (i, lane) => {
      const gate = road?.gates[i];
      if (gate) gate.lost = lane;
    },
    pass() {
      const next = rivals.filter((one) => one.gap > 0).sort((a, b) => a.gap - b.gap)[0];
      if (!next) return false;
      next.gap = -10 - rivals.indexOf(next) * 5;
      next.passing = 2.4;
      return true;
    },
    cheer: () => {
      if (stage) stage.kart.hop = 0.9;
    },
    snap: (id, driver) => {
      const was = mode,
        size = sizeNow();
      mode = null;
      const url = snapThing(renderer, k, `kart-${id}`, { ratio, px: 220, build: () => buildKart(k, id, driver) });
      mode = was;
      if (size !== sizeNow()) resize();
      return url;
    },
    place: () => rivals.filter((one) => one.gap > 0).length + 1,
    state: () => ({
      mode,
      s: me?.s,
      speed: me?.speed,
      side: me?.side,
      lane: run?.lane,
      up: me?.up,
      gates: road?.gates.map(({ s, done, asked, q }) => ({ s, done, asked, right: q?.right })),
      off: rivals.map((one) => Math.round(one.off)),
      ratio,
      info: { ...renderer.info.render },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      drop();
      owned.forEach((thing) => thing.dispose());
      postShape.dispose();
      bits.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
    },
  };
  function sizeNow() {
    return `${width}x${height}`;
  }
}
