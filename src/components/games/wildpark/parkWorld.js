import {
  Box3,
  BufferAttribute,
  BufferGeometry,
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
  PlaneGeometry,
  Quaternion,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { isLightDevice, sharpness } from '../../shared/graphics.js';
import { buildThing, snapThing } from '../worldquest/questModels.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { ANIMALS, FENCE } from './parkPlan.js';
import {
  FOOD_MODEL,
  LOOP,
  PANELS,
  buildFlowers,
  buildGate,
  buildHut,
  buildPanel,
  dressHome,
  makeRoad,
  odd,
  skyMap,
} from './parkModels.js';

const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, low, high) => Math.min(high, Math.max(low, v)),
  smooth = (t) => t * t * (3 - 2 * t);
const WIDE = 2.7,
  STOP = -5.2; // On a tall screen the truck waits in front of the home, where there is room to see it.

export function createParkWorld(canvas, { reduced = false, on = () => {}, onLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false }),
    light = isLightDevice(),
    road = makeRoad(),
    gap = road.long / LOOP.homes;
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    alive = true,
    raf = 0,
    before = performance.now(),
    frames = 0,
    slow = 0,
    clock = 0,
    mode = 'park';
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
  const solid = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.02 })),
    glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scene = new Scene(),
    camera = new PerspectiveCamera(42, 1, 0.3, 420),
    air = new HemisphereLight('#ffffff', '#b9d49a', 1.8),
    sun = new DirectionalLight('#fff1cf', 2.5);
  scene.background = own(skyMap());
  scene.fog = new Fog('#d8f1f4', 90, 260);
  sun.castShadow = !light;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 });
  scene.add(air, sun, sun.target);

  // ---- hearts, dust and bubbles -----------------------------------------------------------
  const N = 200,
    bits = new InstancedMesh(own(new SphereGeometry(0.13, 7, 5)), own(new MeshBasicMaterial()), N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 }));
  bits.frustumCulled = false;
  scene.add(bits);
  let nextSpark = 0;
  const tint = new Color(),
    m4 = new Matrix4(),
    still = new Quaternion(),
    v3 = new Vector3();
  function burst(
    p,
    n,
    { speed = 5, colours = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e'], life = 0.9, size = 1, fall = 9, up = 1.3 } = {},
  ) {
    for (let i = 0; i < (reduced ? Math.min(4, n) : n); i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.copy(p);
      b.fall = fall;
      b.size = size * (0.6 + Math.random() * 0.8);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * up * (0.3 + Math.random() * 0.7), Math.sin(a) * speed * Math.random());
      bits.setColorAt(nextSpark, tint.set(colours[i % colours.length]));
      nextSpark = (nextSpark + 1) % N;
    }
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  function sparks(dt) {
    spark.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
      }
      m4.compose(b.p, still, v3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  // ---- the land ------------------------------------------------------------------------------
  const paint = (colour, more) => own(new MeshStandardMaterial({ color: colour, roughness: 1, ...more }));
  const flat = (shape, colour, x, y, z, more) => {
    const m = new Mesh(own(shape), paint(colour, more));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  flat(new CircleGeometry(300, 48), '#86cb58', 0, -0.06, 0);
  function ribbon(from, to, y, colour) {
    const n = 360,
      at = [],
      index = [];
    for (let i = 0; i <= n; i += 1)
      for (const side of [from, to]) {
        const p = road.spot((i / n) * road.long, side);
        at.push(p.x, y, p.z);
      }
    for (let i = 0; i < n; i += 1) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = own(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const m = new Mesh(g, paint(colour, { side: 2 }));
    m.receiveShadow = true;
    scene.add(m);
  }
  ribbon(-WIDE - 0.5, WIDE + 0.5, 0.02, '#c79a63');
  ribbon(-WIDE, WIDE, 0.05, '#ecd2a0');
  const lake = flat(new CircleGeometry(1, 48), '#57bdf0', -13, 0.05, 2, { roughness: 0.25 });
  lake.scale.set(10.5, 8, 1);
  const shore = flat(new CircleGeometry(1, 48), '#f3dfa8', -13, 0.02, 2);
  shore.scale.set(11.6, 9.1, 1);
  const hutAt = [13, 0, 1],
    hut = bake(
      (() => {
        const g = new Group();
        buildHut(k, g);
        return g;
      })(),
      solid,
      glow,
    );
  hut.position.set(...hutAt);
  hut.scale.setScalar(1.9);
  scene.add(hut);
  const wood = new Group();
  {
    const made = new Map(),
      put = (id, x, z, size, turn) => {
        if (!made.has(id)) {
          const one = buildThing(low, id);
          one.userData.wheels = undefined;
          made.set(id, one);
        }
        const one = made.get(id).clone();
        one.position.set(x, 0, z);
        one.scale.setScalar(size);
        one.rotation.y = turn;
        wood.add(one);
      };
    for (let i = 0; i < (light ? 70 : 110); i += 1) {
      const a = i * 2.39996,
        r = 1.62 + odd(i) * 1.5;
      put(
        ['oak', 'pine', 'acacia', 'oak', 'bigtree', 'sakura'][i % 6],
        Math.cos(a) * LOOP.a * r,
        Math.sin(a) * (LOOP.b + 8) * r,
        1 + odd(i + 9) * 0.8,
        a,
      );
    }
    for (let i = 0; i < 40; i += 1) {
      const a = i * 2.39996,
        r = 0.28 + odd(i + 40) * 0.42,
        x = Math.cos(a) * LOOP.a * r,
        z = Math.sin(a) * LOOP.b * r;
      if (Math.hypot((x + 13) / 13, (z - 2) / 10.5) < 1 || Math.hypot(x - 13, z - 1) < 9) continue;
      put(['oak', 'fern', 'sakura', 'stone', 'pine'][i % 5], x, z, 0.8 + odd(i) * 0.5, a);
    }
    for (let i = 0; i < LOOP.homes; i += 1) {
      const p = road.spot((i + 0.5) * gap, 10 + odd(i) * 2);
      put(['oak', 'pine', 'sakura'][i % 3], p.x, p.z, 0.95, i);
      const q = road.spot((i + 0.5) * gap, 5);
      put('fern', q.x, q.z, 0.8, i);
    }
    for (let i = 0; i < 44; i += 1) {
      const p = road.spot((i / 44) * road.long, i % 2 ? -4.6 - odd(i) : 4.3);
      if (
        Array.from({ length: LOOP.homes }, (_, n) => road.spot(((n + 0.02) * road.long) / LOOP.homes, LOOP.out)).some(
          (at) => Math.hypot(at.x - p.x, at.z - p.z) < 10.5,
        )
      )
        continue;
      const bed = new Group();
      buildFlowers(low, bed, i);
      bed.position.set(p.x, 0, p.z);
      bed.rotation.y = i;
      wood.add(bed);
    }
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * TAU,
        hill = low.egg(
          wood,
          ['#79bd52', '#6fb34f', '#8acb62'][i % 3],
          [Math.cos(a) * 178, -6, Math.sin(a) * 168],
          [62, 34 + odd(i) * 26, 62],
        );
      hill.castShadow = false;
    }
    bake(wood, solid, glow);
    scene.add(wood);
    made.clear();
  }
  for (let i = 0; i < 12; i += 1) {
    const cloud = new Group(),
      white = low.paint('#ffffff', true);
    for (let j = 0; j < 4; j += 1) low.ball(cloud, 2.4, white, j * 2.7 - 4, Math.sin(j * 2) * 0.8, 0).scale.y = 0.6;
    bake(cloud, solid, glow);
    const a = (i / 12) * TAU;
    cloud.position.set(Math.cos(a) * 130, 40 + odd(i) * 16, Math.sin(a) * 130);
    cloud.rotation.y = -a + Math.PI / 2;
    cloud.scale.setScalar(1.7);
    scene.add(cloud);
  }
  const gate = bake(
    (() => {
      const g = new Group();
      buildGate(k, g);
      return g;
    })(),
    solid,
    glow,
  );
  {
    const p = road.spot(gap * 11.5 - 7);
    gate.position.set(p.x, 0, p.z);
    gate.rotation.y = Math.atan2(p.dx, p.dz);
    gate.scale.set(1.15, 1.5, 1);
    scene.add(gate);
  }

  // ---- the homes ---------------------------------------------------------------------------------
  const plots = Array.from({ length: LOOP.homes }, (_, i) => {
    const s = (i + 0.02) * gap,
      p = road.spot(s, LOOP.out),
      q = road.spot(s),
      group = new Group();
    group.position.set(p.x, 0, p.z);
    group.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    group.updateMatrixWorld(true);
    scene.add(group);
    return { i, s, group, id: null, ground: null, base: null, fence: new Group(), have: 0, herd: [], pool: null };
  });
  const wide = (plot, x, y, z) => plot.group.localToWorld(new Vector3(x, y, z)),
    rail = bake(
      (() => {
        const g = new Group();
        buildPanel(k, g);
        return g;
      })(),
      solid,
      glow,
    ),
    ghost = own(new MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.55, depthWrite: false })),
    water = own(new MeshStandardMaterial({ color: '#4fc3ee', transparent: true, opacity: 0.62, roughness: 0.15 })),
    pond = own(new PlaneGeometry(10.9, 6.8));
  plots.forEach((plot) => plot.group.add(plot.fence));
  function floor(plot, ground) {
    if (plot.ground === ground) return;
    if (plot.base) {
      unbake(plot.base);
      plot.base.removeFromParent();
    }
    const g = new Group();
    dressHome(low, g, ground);
    plot.base = bake(g, solid, glow);
    plot.group.add(plot.base);
    plot.ground = ground;
    if (plot.pool) {
      plot.pool.removeFromParent();
      plot.pool = null;
    }
    if (ground === 'sea') {
      plot.pool = new Mesh(pond, water);
      plot.pool.rotation.x = -Math.PI / 2;
      plot.pool.position.set(0, 0.46, 0.6);
      plot.group.add(plot.pool);
    }
  }
  function panels(plot, have, open = false) {
    plot.fence.clear();
    plot.have = have;
    plot.gaps = [];
    PANELS.forEach(([x, z, turn], i) => {
      const missing = i < FENCE - have;
      if (missing && !open) return;
      const one = rail.clone();
      one.position.set(x, 0, z);
      one.rotation.y = (turn * Math.PI) / 2;
      if (missing) {
        one.traverse((m) => {
          if (m.isMesh) {
            m.material = ghost;
            m.castShadow = false;
          }
        });
        plot.gaps.push({ i, one, at: wide(plot, x, 0.7, z) });
      }
      plot.fence.add(one);
    });
  }
  // Where each one stands: spread out, so they can always be counted.
  const PLACES = {
    2: [
      [-2.2, 0.4],
      [2.4, 1],
    ],
    3: [
      [-2.8, 0],
      [0.4, -1.4],
      [3, 1.4],
    ],
  };
  const grid = (n) =>
    Array.from({ length: n }, (_, i) => {
      const back = Math.floor(n / 2),
        row = i < back ? 0 : 1,
        m = row ? n - back : back,
        j = row ? i - back : i;
      return [(j - (m - 1) / 2) * (10 / Math.max(3, m)), row ? 2 : -1.7];
    });
  const creature = (plot, [model, size], x, z, seed) => {
    const g = bake(buildThing(k, model), solid, glow),
      body = new Group(),
      one = {
        g,
        body,
        size,
        x,
        z,
        turn: -0.5 + odd(seed) * 0.4,
        to: null,
        wait: 2 + odd(seed + 3) * 5,
        speed: 0,
        joy: 0,
        seed,
        shown: 1,
        eat: 0,
      };
    body.add(g);
    body.scale.setScalar(size * 1.3);
    g.traverse((m) => {
      if (m.isSkinnedMesh) m.frustumCulled = false;
    });
    plot.group.add(body);
    return one;
  };
  const home = (plot) => (plot.ground === 'sea' ? 0.52 : 0.14);
  function clearHerd(plot) {
    plot.herd.forEach((one) => {
      unbake(one.g);
      one.body.removeFromParent();
    });
    plot.herd = [];
  }
  function settle(plot, herd = ANIMALS[plot.id].herd) {
    clearHerd(plot);
    const at = PLACES[herd.length] ?? grid(herd.length);
    plot.herd = herd.map((one, i) => creature(plot, one, ...at[i], plot.i * 9 + i));
  }
  const swing = (one, dt, fast) =>
    one.g.userData.wheels?.forEach((part) => {
      const { swing: s, leg, arm, knee, roll, spin } = part.userData;
      if (roll || spin || !s || reduced) return;
      const [axis, by, rate, when] = s;
      if (knee) {
        part.rotation.z = -Math.max(0, Math.cos(clock * rate * 1.5 + when)) * by * Math.min(1, fast / 1.4);
        return;
      }
      part.rotation[axis] =
        Math.sin(clock * rate * (leg ? 1.5 : 1) + when) * by * (leg ? Math.min(1, fast / 1.4) : one.joy > 0 && arm ? 1.6 : 1);
    });
  let grow = 1; // The animals are drawn bigger on the map of the whole park.
  function wander(plot, dt, busy) {
    const y = home(plot);
    plot.herd.forEach((one) => {
      let fast = 0;
      one.wait -= dt;
      if (!busy && !one.to && one.wait <= 0 && !reduced) {
        one.to = [clamp(one.x + (Math.random() - 0.5) * 5, -4, 4), clamp(one.z + (Math.random() - 0.5) * 3, -2.2, 2.6)];
        if (
          plot.herd.some(
            (two) =>
              (two !== one && Math.hypot(two.x - one.to[0], two.z - one.to[1]) < 3.2) ||
              Math.hypot(two.x - (one.x + one.to[0]) / 2, two.z - (one.z + one.to[1]) / 2) < 2.4,
          )
        ) {
          one.to = null;
          one.wait = 1;
        }
      }
      if (one.to) {
        const dx = one.to[0] - one.x,
          dz = one.to[1] - one.z,
          far = Math.hypot(dx, dz),
          want = Math.atan2(-dz, dx);
        let d = want - one.turn;
        d -= Math.round(d / TAU) * TAU;
        one.turn += clamp(d, -dt * 3, dt * 3);
        if (Math.abs(d) < 0.6) {
          fast = one.run ?? 0.9;
          const step = Math.min(far, fast * dt);
          one.x += (dx / far) * step;
          one.z += (dz / far) * step;
        }
        if (far < 0.08) {
          one.to = null;
          one.run = undefined;
          one.wait = 3 + Math.random() * 6;
        }
      } else if (busy || one.joy > 0) {
        let d = (one.face ?? -0.75) - one.turn;
        d -= Math.round(d / TAU) * TAU;
        one.turn += clamp(d, -dt * 3, dt * 3);
      }
      one.joy = Math.max(0, one.joy - dt);
      one.shown = Math.min(1, one.shown + dt * 2.2);
      const hop = one.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 7 + one.seed)) * 0.34 : 0;
      one.body.position.set(
        one.x,
        y + hop + (plot.ground === 'sea' && !reduced ? Math.sin(clock * 1.6 + one.seed) * 0.05 : 0),
        one.z,
      );
      one.body.rotation.set(0, one.turn, one.eat > 0 && !reduced ? -Math.abs(Math.sin(clock * 5 + one.seed)) * 0.1 : 0);
      one.body.scale.setScalar(one.size * 1.3 * smooth(one.shown) * grow);
      one.eat = Math.max(0, one.eat - dt);
      swing(one, dt, plot.ground === 'sea' ? 1 : fast);
    });
  }

  // ---- the truck ----------------------------------------------------------------------------------
  const truck = new Group(),
    body = bake(buildThing(k, 'truck'), solid, glow),
    under = new Mesh(
      own(new CircleGeometry(1, 28)),
      own(new MeshBasicMaterial({ color: '#1c2a18', transparent: true, opacity: 0.25, depthWrite: false })),
    );
  under.rotation.x = -Math.PI / 2;
  under.scale.set(2, 1.1, 1);
  under.position.y = 0.09;
  truck.add(body, under);
  truck.scale.setScalar(1.15);
  scene.add(truck);
  const go = { s: plots[0].s + STOP, side: 0, want: 0, speed: 0, held: false, until: 0, from: 0, to: 0, plot: null, lean: 0 };
  let stars = [],
    here = null,
    busy = false;
  const starShape = own(new TorusGeometry(0.34, 0.15, 8, 5)),
    gold = own(new MeshStandardMaterial({ color: '#ffd21f', emissive: '#c98a00', roughness: 0.35 }));
  const stop = () => (width < height * 0.9 ? 0 : STOP - 2);
  function placeTruck(dt) {
    if (mode === 'job') {
      const long = road.long,
        off = ((((here.s + stop() - go.s) % long) + long * 1.5) % long) - long / 2;
      if (Math.abs(off) < 12) go.s += off * Math.min(1, dt * 2.5);
    }
    const p = road.spot(go.s, go.side);
    truck.position.set(p.x, 0.05 + (reduced ? 0 : Math.sin(clock * 23) * 0.012 * Math.min(1, go.speed / 8)), p.z);
    truck.rotation.set(0, Math.atan2(-p.dz, p.dx) + go.lean * 0.25, 0);
    body.rotation.x = go.lean * 0.05;
    body.userData.wheels.forEach((part) => {
      if (part.userData.roll) part.rotation.z -= (go.speed * dt) / part.userData.roll;
    });
  }
  function drive(dt, now) {
    if (mode !== 'drive') {
      go.speed = lerp(go.speed, 0, Math.min(1, dt * 6));
      go.lean = lerp(go.lean, 0, Math.min(1, dt * 6));
      return;
    }
    const left = go.to - go.s,
      held = go.held || now < go.until,
      top = clamp((go.to - go.from) / 6, 11, 20),
      want = held ? Math.min(top, 1.2 + left * 1.5) : 0;
    go.speed = lerp(go.speed, want, Math.min(1, dt * (held ? 2.2 : 3)));
    go.s = Math.min(go.to, go.s + go.speed * dt);
    const aim = left < 9 ? 0 : go.want,
      dx = aim - go.side,
      step = Math.sign(dx) * Math.min(Math.abs(dx), 3.4 * dt * Math.min(1, go.speed / 5));
    go.side += step;
    go.lean = lerp(go.lean, clamp(step / Math.max(dt, 0.001) / 3.4, -1, 1), Math.min(1, dt * 8));
    if (go.speed > 5 && !reduced && Math.random() < dt * 22) {
      const p = road.spot(go.s - 1.7, go.side + (Math.random() - 0.5) * 1.3);
      burst(new Vector3(p.x, 0.25, p.z), 1, { colours: ['#e8cd9b', '#f6e6c4'], speed: 1.3, fall: -0.4, life: 0.8, size: 2 });
    }
    stars.forEach((one) => {
      if (one.gone) return;
      one.g.rotation.y = clock * 3;
      if (Math.abs(one.s - go.s) < 1.7 && Math.abs(one.side - go.side) < 1.7) {
        one.gone = true;
        one.g.visible = false;
        burst(one.g.position, 9, { colours: ['#ffd21f', '#fff3b0'], speed: 4 });
        on('star');
      }
    });
    if (left < 0.25) {
      mode = 'job';
      here = go.plot;
      busy = false;
      go.speed = 0;
      stars.forEach(({ g }) => g.removeFromParent());
      stars = [];
      on('arrive');
    }
  }

  // ---- the jobs --------------------------------------------------------------------------------------
  const foods = new Map(),
    food = (id) => {
      if (!foods.has(id)) foods.set(id, bake(buildThing(k, FOOD_MODEL[id]), solid, glow));
      return foods.get(id).clone();
    },
    thrown = [],
    flying = [];
  let mud = [],
    washed = null;
  const mudShape = own(new SphereGeometry(1, 14, 10)),
    brown = own(new MeshStandardMaterial({ color: '#6f4526', roughness: 0.95 }));
  const clearJob = () => {
    thrown.forEach(({ g }) => g.removeFromParent());
    thrown.length = 0;
    flying.length = 0;
    mud.forEach(({ m }) => m.removeFromParent());
    mud = [];
    washed = null;
  };
  function jobs(dt) {
    flying.forEach((one) => {
      one.t += dt;
      const t = clamp(one.t / 0.6, 0, 1);
      one.g.position.lerpVectors(one.a, one.b, t);
      one.g.position.y += Math.sin(t * Math.PI) * 2.2;
      one.g.rotation.y += dt * 6 * (1 - t);
      if (t >= 1 && !one.down) {
        one.down = true;
        burst(one.g.position.clone().setY(0.5), 5, { speed: 2, size: 0.7 });
      }
    });
    thrown.forEach((one) => {
      if (one.bite === undefined) return;
      one.bite -= dt;
      if (one.bite < 0) {
        one.g.scale.setScalar(Math.max(0.001, one.g.scale.x - dt * 2.4));
      }
    });
    if (washed)
      mud.forEach((one) => {
        one.skin.getVertexPosition(one.i, one.m.position);
        one.m.scale.setScalar(Math.max(0.001, 0.3 + one.left * 0.7) * one.r);
      });
  }

  // ---- looking -----------------------------------------------------------------------------------------
  const view = { p: new Vector3(), l: new Vector3(), p0: new Vector3(), l0: new Vector3(), t: 1, key: '' },
    wantP = new Vector3(),
    wantL = new Vector3();
  let turn = 0,
    facing = 0,
    under0 = 0.25;
  // The nearest the map can be with every home still on the screen.
  const tilt = (aspect) => (aspect < 0.9 ? [0.42, 0.91] : [0.72, 0.7]),
    scout = new PerspectiveCamera(),
    fit = { key: '', far: 100, slide: 0 };
  function fitted(aspect) {
    const key = `${facing}-${aspect.toFixed(3)}`;
    if (fit.key === key) return fit;
    fit.key = key;
    scout.fov = camera.fov;
    scout.aspect = aspect;
    scout.updateProjectionMatrix();
    const sin = Math.sin(facing),
      cos = Math.cos(facing);
    for (let far = 50; far < 260; far += 4) {
      let slide = 0,
        low,
        high,
        side;
      for (let go = 0; go < 8; go += 1) {
        low = 9;
        high = -9;
        side = 0;
        const [flat, rise] = tilt(aspect);
        scout.position.set(sin * (far * flat + slide), far * rise, cos * (far * flat + slide));
        scout.lookAt(sin * slide, 0, cos * slide);
        scout.updateMatrixWorld();
        plots.forEach((plot) =>
          [-5, 5].forEach((x) =>
            [-4, 4].forEach((z) => {
              v3.copy(wide(plot, x, 0.5, z)).project(scout);
              low = Math.min(low, v3.y);
              high = Math.max(high, v3.y);
              side = Math.max(side, Math.abs(v3.x));
            }),
          ),
        );
        slide -= ((low + high + 0.12) / 2) * far * 0.5;
      }
      fit.far = far;
      fit.slide = slide;
      if (side < 0.97 && high - low < 1.76) break;
    }
    return fit;
  }
  // The nearest a home can be with its fence, its animals and nothing under the buttons.
  const close = { key: '', far: 14, up: 1, lean: 0.3 };
  function fittedHome(aspect) {
    const tall = here.id === 'giraffe' ? 5.3 : here.id === 'camel' ? 3.6 : 2.9,
      key = `${tall}-${aspect.toFixed(3)}-${under0.toFixed(3)}`;
    if (close.key === key) return close;
    close.key = key;
    close.lean = aspect < 0.9 ? 0.72 : 0.54;
    scout.fov = camera.fov;
    scout.aspect = aspect;
    scout.updateProjectionMatrix();
    const low0 = -1 + under0 * 2 + 0.03,
      high0 = 0.93,
      points = [
        [-6.3, 0, 4.9],
        [6.3, 0, 4.9],
        [-6.3, 1.4, 4.9],
        [6.3, 1.4, 4.9],
        [-6.2, 1.3, -4],
        [6.2, 1.3, -4],
        [-2, tall, 0],
        [2, tall, 0],
      ],
      flat = Math.cos(close.lean),
      rise = Math.sin(close.lean);
    for (let far = 9; far < 90; far += 0.5) {
      let up = 1,
        low,
        high,
        side;
      for (let go = 0; go < 9; go += 1) {
        low = 9;
        high = -9;
        side = 0;
        scout.position.set(0, up + rise * far, 0.4 + flat * far);
        scout.lookAt(0, up, 0.4);
        scout.updateMatrixWorld();
        points.forEach(([x, y, z]) => {
          v3.set(x, y, z).project(scout);
          low = Math.min(low, v3.y);
          high = Math.max(high, v3.y);
          side = Math.max(side, Math.abs(v3.x));
        });
        up += ((low + high) / 2 - (low0 + high0) / 2) * far * 0.36;
      }
      close.far = far;
      close.up = up;
      if (side < 0.975 && high - low <= high0 - low0) break;
    }
    return close;
  }
  function aim() {
    const aspect = width / height;
    if (mode === 'park') {
      turn += reduced ? 0 : 0.0012;
      const { far, slide } = fitted(aspect),
        a = facing + Math.sin(turn) * 0.05;
      const [flat, rise] = tilt(aspect);
      wantP.set(Math.sin(a) * (far * flat + slide), far * rise, Math.cos(a) * (far * flat + slide));
      wantL.set(Math.sin(a) * slide, 0, Math.cos(a) * slide);
      return `park${facing}`;
    }
    if (mode === 'drive') {
      const back = aspect < 0.8 ? 12 : 9.6,
        p = road.spot(go.s - back, go.side * 0.5 - 0.8),
        q = road.spot(go.s + 9, go.side * 0.4 + 1.2);
      wantP.set(p.x, aspect < 0.8 ? 6.2 : 5, p.z);
      wantL.set(q.x, 0.5, q.z);
      return 'drive';
    }
    const { far, up, lean } = fittedHome(aspect);
    wantP.copy(
      wide(here, mode === 'visit' ? Math.sin(clock * 0.25) * 0.5 : 0, up + Math.sin(lean) * far, 0.4 + Math.cos(lean) * far),
    );
    wantL.copy(wide(here, 0, up, 0.4));
    return `home${here.i}`;
  }
  function look(dt) {
    const key = aim();
    if (key !== view.key) {
      view.p0.copy(view.p);
      view.l0.copy(view.l);
      view.t = view.key ? 0 : 1;
      view.key = key;
    }
    view.t = Math.min(1, view.t + dt / (reduced ? 0.01 : 1.5));
    const e = smooth(view.t);
    view.p.lerpVectors(view.p0, wantP, e);
    view.l.lerpVectors(view.l0, wantL, e);
    if (e < 1 && view.p0.y < 20 && wantP.y < 20) view.p.y += Math.sin(e * Math.PI) * 2;
    const haze = mode === 'park' ? view.p.length() : 60;
    scene.fog.near = lerp(scene.fog.near, haze * 1.35, Math.min(1, dt * 4));
    scene.fog.far = lerp(scene.fog.far, haze * 1.35 + 190, Math.min(1, dt * 4));
    camera.position.copy(view.p);
    camera.lookAt(view.l);
    camera.updateMatrixWorld();
    const mid = mode === 'park' ? v3.set(0, 0, 0) : mode === 'drive' ? truck.position : here.group.position;
    sun.target.position.copy(mid);
    sun.position.set(mid.x - 14, 30, mid.z + 16);
    sun.target.updateMatrixWorld();
  }
  const tick = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gone = (now - before) / 1000,
      dt = Math.min(0.05, gone);
    before = now;
    clock += dt;
    if (gone > 0.0001 && gone < 0.4) {
      frames += 1;
      slow += gone;
      if (frames === 60) {
        if (slow / 60 > 1 / 36 && ratio > 0.6) {
          ratio = Math.max(0.6, ratio * 0.82);
          if (ratio < 0.85) renderer.shadowMap.enabled = sun.castShadow = false;
          renderer.setPixelRatio(ratio);
          resize();
        }
        frames = 0;
        slow = 0;
      }
    }
    grow = lerp(
      grow,
      mode === 'park' ? (width < height ? 2.2 : 1.7) : mode !== 'drive' && width < height * 0.9 ? 1.25 : 1,
      Math.min(1, dt * 3),
    );
    drive(dt, now);
    placeTruck(dt);
    gate.visible = !here || here.i !== 11;
    jobs(dt);
    const eye = mode === 'park' ? null : mode === 'drive' ? truck.position : here.group.position;
    plots.forEach((plot) => {
      const near = !eye || plot.group.position.distanceTo(eye) < (light ? 34 : 46);
      plot.herd.forEach((one, i) => {
        one.body.visible = near && (Boolean(eye) || i < (light ? 1 : 2));
      });
      if (near) wander(plot, dt, plot === here && busy);
    });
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
  resize();
  const project = (p) => {
      const q = p.clone().project(camera);
      return { x: ((q.x + 1) / 2) * width, y: ((1 - q.y) / 2) * height, ok: q.z < 1 };
    },
    plotOf = (id) => plots.find((plot) => plot.id === id);
  raf = requestAnimationFrame(tick);

  return {
    // Every home as it stands; the rest are empty plots.
    fill(ids) {
      plots.forEach((plot, i) => {
        const id = ids[i] ?? null;
        if (plot.id === id && plot.ground && (!id || plot.herd.length)) return;
        plot.id = id;
        clearHerd(plot);
        floor(plot, id ? ANIMALS[id].ground : 'bare');
        panels(plot, id ? FENCE : 0);
        if (id) settle(plot);
      });
    },
    park(id) {
      const plot = plotOf(id) ?? plots.find((one) => !one.id) ?? plots[0];
      facing =
        width >= height ? (plot.group.position.z > 0 ? Math.PI : 0) : plot.group.position.x > 0 ? -Math.PI / 2 : Math.PI / 2;
      clearJob();
      mode = 'park';
      here = null;
      busy = false;
    },
    drive(id) {
      clearJob();
      const plot = plotOf(id);
      go.plot = plot;
      go.from = go.s;
      let to = plot.s + stop();
      while (to < go.s + 26) to += road.long;
      go.to = to;
      if (go.to - go.s > 130) {
        go.s = go.to - 130;
        go.from = go.s;
      }
      go.speed = 0;
      go.want = 0;
      go.held = false;
      go.until = 0;
      stars.forEach(({ g }) => g.removeFromParent());
      stars = Array.from({ length: Math.min(8, Math.floor((go.to - go.s - 16) / 9)) }, (_, i) => {
        const s = go.s + 12 + i * 9,
          side = Math.sin(i * 1.1 + plot.i) * 1.5,
          p = road.spot(s, side),
          g = new Mesh(starShape, gold);
        g.position.set(p.x, 1, p.z);
        scene.add(g);
        return { s, side, g, gone: false };
      });
      mode = 'drive';
    },
    hold(down, x = null) {
      go.held = down;
      if (down) go.until = performance.now() + 700;
      if (x !== null) go.want = clamp(-(x / width - 0.5) * 5, -1.7, 1.7);
    },
    at(id) {
      here = plotOf(id);
      go.s = here.s + stop();
      go.side = 0;
      mode = 'job';
    },
    // A new home, a piece at a time.
    claim(id) {
      const plot = plotOf(id) ?? plots.find((one) => !one.id);
      if (plot.id !== id) {
        plot.id = id;
        floor(plot, 'bare');
        panels(plot, 0);
      }
      return plot.i;
    },
    ground(kind) {
      floor(here, kind);
      burst(wide(here, 0, 0.6, 1), 34, { speed: 8, colours: ['#ffffff', '#fff3b0', '#8dff9e'] });
    },
    gaps(have) {
      panels(here, have, true);
    },
    gapAt(x, y) {
      const near = (here?.gaps ?? [])
        .map((one) => {
          const p = project(one.at);
          return { one, far: Math.hypot(p.x - x, p.y - y) };
        })
        .sort((a, b) => a.far - b.far)[0];
      return near && near.far < Math.max(90, width / 7) ? near.one.i : null;
    },
    mend(i) {
      const n = here.gaps.findIndex((one) => one.i === i);
      if (n < 0) return -1;
      const [one] = here.gaps.splice(n, 1);
      one.one.traverse((m) => {
        if (m.isMesh) {
          m.material = solid;
          m.castShadow = true;
        }
      });
      burst(one.at, 12, { speed: 4, colours: ['#ffcf2e', '#d9914a', '#ffffff'] });
      return here.gaps.length;
    },
    arrive() {
      settle(here);
      here.herd.forEach((one, i) => {
        one.to = [one.x, one.z];
        one.run = 3.4;
        one.x *= 0.35;
        one.z = -8.5 - i * 1.4;
        one.turn = -Math.PI / 2;
        one.joy = 1.4;
      });
    },
    // How much of the bottom of the screen the buttons take up.
    under(v) {
      under0 = clamp(v, 0.1, 0.42);
    },
    busy(v) {
      busy = v;
      if (v && here)
        here.herd.forEach((one) => {
          one.to = null;
        });
    },
    cheer(t = 2) {
      here?.herd.forEach((one) => {
        one.joy = t;
        const p = wide(here, one.x, 2, one.z);
        burst(p, 5, { colours: ['#ff5d8f', '#ff9fc0'], speed: 2, fall: -1.4, life: 1.3, size: 1.5 });
      });
    },
    throwFood(id, i) {
      const g = food(id),
        a = i * 2.4,
        r = 0.5 + (i % 4) * 0.38,
        b = wide(here, Math.cos(a) * r * 1.9, home(here) + 0.15, 2.9 + Math.sin(a) * r * 0.55);
      g.scale.setScalar(id === 'grass' || id === 'leaves' || id === 'seagrass' ? 0.6 : 0.72);
      scene.add(g);
      const one = { g, a: truck.position.clone().setY(1.8), b, t: 0 };
      thrown.push(one);
      flying.push(one);
    },
    eat() {
      busy = false;
      here.herd.forEach((one, i) => {
        one.to = [(i - (here.herd.length - 1) / 2) * (here.herd.length > 2 ? 3.3 : 4), 1.7];
        one.run = 1.8;
        one.wait = 9;
        one.eat = 5;
      });
      thrown.forEach((one, i) => {
        one.bite = 1.2 + i * 0.16;
      });
    },
    count(id, n) {
      const [first, ...rest] = ANIMALS[id].herd,
        all = Array.from({ length: n }, (_, i) => {
          const [model, size] = [first, ...rest][i % ANIMALS[id].herd.length];
          return [
            model,
            size * (['elephant', 'giraffe', 'camel', 'lion', 'jaguar', 'seal', 'zebra', 'turtle'].includes(id) ? 0.68 : 0.95),
          ];
        });
      clearHerd(here);
      const at = grid(n);
      here.herd = all.map((one, i) => creature(here, one, ...at[i], i + 3));
      busy = true;
    },
    point(i) {
      const one = here.herd[i];
      if (one) {
        one.joy = 0.7;
        burst(wide(here, one.x, 2, one.z), 8, { speed: 3 });
      }
    },
    regroup() {
      if (here?.id) settle(here);
      busy = false;
    },
    muddy(n) {
      const big = here.herd.reduce((a, b) => (b.size > a.size ? b : a));
      here.herd.forEach((one) => {
        if (one !== big) {
          one.body.visible = true;
          one.x = one.x < 0 ? -4.6 : 4.6;
          one.z = -2.4;
          one.to = null;
        }
      });
      busy = true;
      big.x = 0;
      big.z = 1.6;
      big.face = -0.12;
      big.turn = -0.12;
      big.body.updateMatrixWorld(true);
      big.g.updateMatrixWorld(true);
      let skin = null;
      big.g.traverse((m) => {
        if (m.isSkinnedMesh) skin = m;
      });
      washed = big;
      const { position: at, normal: way } = skin.geometry.attributes,
        picks = [],
        box = new Box3().setFromBufferAttribute(at).getSize(new Vector3()),
        flat = box.y < box.x * 0.45 && here.id !== 'seal',
        size = Math.max(0.1, Math.min(0.24, box.y * 0.085, Math.max(box.x, box.z) * 0.13));
      for (let t = 0; t < 6000 && picks.length < n; t += 1) {
        const i = Math.floor(odd(t + here.i * 31) * at.count),
          p = new Vector3().fromBufferAttribute(at, i);
        if (
          (flat ? way.getY(i) > 0.55 && way.getZ(i) > -0.1 : way.getZ(i) > 0.6) &&
          p.y > box.y * 0.14 &&
          !picks.some((q) => q.p.distanceTo(p) < size * (2.7 - t / 2600))
        )
          picks.push({ i, p, way: new Vector3().fromBufferAttribute(way, i).normalize() });
      }
      mud = picks.map(({ i, way: face }, j) => {
        const m = new Group();
        [
          [0, 0, 1],
          [0.8, 0.3, 0.5],
          [-0.65, 0.55, 0.45],
          [-0.3, -0.85, 0.5],
          [0.6, -0.6, 0.3],
        ].forEach(([x, y, r]) => {
          const drop = new Mesh(mudShape, brown);
          drop.position.set(x, y, 0);
          drop.scale.set(r, r, 0.22 + r * 0.1);
          m.add(drop);
        });
        m.quaternion
          .setFromUnitVectors(new Vector3(0, 0, 1), face)
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), j * 2.1));
        skin.add(m);
        return { m, i, skin, left: 1, r: size * (0.85 + odd(j + 5) * 0.35) };
      });
      jobs(0);
    },
    rub(x, y) {
      let hit = false;
      mud.forEach((one) => {
        if (one.left <= 0) return;
        const p = one.m.getWorldPosition(new Vector3()),
          q = project(p);
        if (Math.hypot(q.x - x, q.y - y) < Math.max(46, height / 9)) {
          hit = true;
          one.left -= 0.09;
          if (Math.random() < 0.5) burst(p, 2, { colours: ['#ffffff', '#bfefff'], speed: 1.8, fall: -1, life: 0.9, size: 1.5 });
          if (one.left <= 0) {
            one.left = 0;
            one.m.visible = false;
            burst(p, 12, { colours: ['#ffffff', '#8fe0ff'], speed: 3, size: 1.3 });
            on('spot', mud.filter(({ left }) => left > 0).length);
          }
        }
      });
      return hit;
    },
    visit(id) {
      here = plotOf(id);
      mode = 'visit';
      busy = false;
      this.cheer(1.6);
    },
    // Things to touch: homes, gaps, mud, or the road.
    targets() {
      if (mode === 'park')
        return [
          ...plots.map((plot) => ({ id: plot.id ?? `empty${plot.i}`, ...project(wide(plot, 0, 2, 0)) })),
          { id: 'hut', ...project(new Vector3(hutAt[0], 4, hutAt[2])) },
        ];
      if (mode === 'drive') return [{ id: 'truck', ...project(truck.position.clone().setY(1.4)) }];
      if (here?.gaps?.length) return here.gaps.map((one) => ({ id: one.i, ...project(one.at) }));
      if (washed)
        return mud.filter(({ left }) => left > 0).map(({ m }, i) => ({ id: i, ...project(m.getWorldPosition(new Vector3())) }));
      return [];
    },
    marker(id) {
      const plot = plotOf(id);
      return plot ? project(wide(plot, 0, 5.4, 0)) : null;
    },
    party() {
      for (let i = 0; i < 7; i += 1)
        burst(new Vector3((Math.random() - 0.5) * 60, 16, (Math.random() - 0.5) * 40), 22, {
          speed: 12,
          life: 2.4,
          size: 5,
          fall: 7,
        });
    },
    snap: (id) => {
      const url = snapThing(renderer, k, id, { ratio, px: 220 });
      renderer.setClearColor('#000000', 1);
      return url;
    },
    state: () => ({
      mode,
      here: here?.id ?? null,
      s: go.s,
      to: go.to,
      speed: go.speed,
      cam: view.p.toArray(),
      look: view.l.toArray(),
      settled: view.t >= 1,
      ratio,
      herd: here?.herd.length ?? 0,
      info: { ...renderer.info.render },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      clearJob();
      plots.forEach((plot) => {
        clearHerd(plot);
        if (plot.base) unbake(plot.base);
      });
      [body, hut, wood, gate, rail, ...foods.values()].forEach(unbake);
      scene.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
      });
      owned.forEach((one) => one.dispose());
      bits.dispose();
      sun.shadow.map?.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
    },
  };
}
