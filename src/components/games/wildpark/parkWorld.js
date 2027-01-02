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
import { buildThing } from '../worldquest/questModels.js';
import { snapThing } from '../../shared/snap.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { createJobStage } from '../jobs/jobStage.js';
import { makeSparks } from '../town/townSparks.js';
import { ANIMALS, FENCE } from './parkPlan.js';
import { makeParkFit, tilt } from './parkFit.js';
import { buildLand } from './parkLand.js';
import { spotsOn } from './parkSpots.js';
import { PARK_JOBS } from './jobs/parkJobs.js';
import { FOOD_MODEL, LOOP, PANELS, buildPanel, dressHome, makeRoad, odd, skyMap } from './parkModels.js';
import { glossy, brightRoom } from '../../shared/polish.js';
import { newSeed } from '../../../data/luck.js';
import { makeSurprises } from '../surprises/makeSurprises.js';
import { alongRoad, pickKinds } from '../surprises/surpriseList.js';

const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, low, high) => Math.min(high, Math.max(low, v)),
  smooth = (t) => t * t * (3 - 2 * t);
const STOP = -5.2; // On a tall screen the truck waits in front of the home, where there is room to see it.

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
  const solid = own(glossy()),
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
  own(brightRoom(renderer, scene, air));

  const { burst, sparks, bits } = makeSparks(scene, own, reduced),
    v3 = new Vector3();
  const { hutAt, hut, wood, gate, wild } = buildLand({ scene, k, low, own, solid, glow, light, road });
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
    for (const old of [plot.base, plot.beside]) {
      if (!old) continue;
      unbake(old);
      old.removeFromParent();
    }
    const g = new Group();
    plot.beside = bake(dressHome(low, g, ground), solid, glow);
    plot.base = bake(g, solid, glow);
    plot.group.add(plot.base, plot.beside);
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
  // The front of the fence would hide what lies there to be picked up, and a stone looks like a hiding place.
  const front = (plot, there) => {
    if (plot.beside) plot.beside.visible = there;
    plot.fence.children.forEach((one) => {
      if (one.position.z > 4) one.visible = there;
    });
  };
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
  // Legs, arms, ears and tails which move by themselves.
  const sweep = (g, at, fast, joy) =>
    g.userData.wheels?.forEach((part) => {
      const { swing: s, leg, arm, knee, roll, spin } = part.userData;
      if (roll || spin || !s || reduced) return;
      const [axis, by, rate, when] = s;
      if (knee) {
        part.rotation.z = -Math.max(0, Math.cos(at * rate * 1.5 + when)) * by * Math.min(1, fast / 1.4);
        return;
      }
      part.rotation[axis] =
        Math.sin(at * rate * (leg ? 1.5 : 1) + when) * by * (leg ? Math.min(1, fast / 1.4) : joy && arm ? 1.6 : 1);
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
      sweep(one.g, clock, plot.ground === 'sea' ? 1 : fast, one.joy > 0);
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
  // Toys along the road, other ones on every drive.
  const surprises = makeSurprises(
    { k, solid, glow, scene, burst, own, reduced, light },
    { big: 0.66, on: (sound) => on('sound', sound) },
  );
  let last = [];
  // Not where a fence stands.
  const besideRoad = (s, side) => {
    const p = road.spot(s, side);
    return plots.every(({ group: { position: at } }) => Math.hypot(at.x - p.x, at.z - p.z) > 11);
  };
  function surprise(from, to) {
    const seed = newSeed();
    last = pickKinds(seed, 8, last);
    surprises.lay(
      alongRoad(last, { seed, from, to, free: besideRoad }).map((one) => {
        const p = road.spot(one.s, one.side);
        return { ...one, x: p.x, z: p.z, turn: Math.atan2(-p.dz, p.dx) + (one.quarter * Math.PI) / 2 };
      }),
    );
  }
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

  // ---- the jobs in a scene of their own: see jobs/ ---------------------------------------------------
  const back4 = new Matrix4(),
    size = {
      get width() {
        return width;
      },
      get height() {
        return height;
      },
    };
  const scene3 = createJobStage(
    {
      k,
      solid,
      glow,
      own,
      camera,
      reduced,
      project: (p) => project(here.group.localToWorld(p)),
      burst: (p, n, opts) => burst(here.group.localToWorld(p.clone()), n, opts),
      local: (line) => line.applyMatrix4(back4.copy(here.group.matrixWorld).invert()),
    },
    { rig: () => here.group, size, makers: PARK_JOBS, on: (name, what) => on('scene', { name, what }) },
  );
  // An animal just so wide or so high, standing at a place.
  function animal(ctx, model, [x, y, z], most, high, turn) {
    const g = buildThing(k, model),
      box = new Box3().setFromObject(g).getSize(new Vector3()),
      holder = new Group();
    const fit = Math.min(most / Math.max(box.x, 0.1), high / Math.max(box.y, 0.1));
    bake(g, solid, glow);
    g.traverse((m) => {
      if (m.isSkinnedMesh) m.frustumCulled = false;
    });
    g.scale.setScalar(fit);
    g.rotation.y = turn;
    holder.userData = { fit, inner: g, joy: 0 };
    holder.add(g);
    holder.position.set(x, y, z);
    ctx.box.add(holder);
    return holder;
  }
  const sway = (holder, at, joy) => sweep(holder.userData.inner, at, 0, joy);
  let photo = null;
  // The picture he took: the part of the screen inside his frame.
  function develop() {
    const { at, half } = photo,
      mid = project(here.group.localToWorld(at.clone())),
      side = project(here.group.localToWorld(at.clone().add(new Vector3(half, 0, 0)))),
      r = Math.max(20, Math.hypot(side.x - mid.x, side.y - mid.y)),
      sharp = renderer.domElement.width / width,
      out = document.createElement('canvas');
    photo = null;
    out.width = out.height = 200;
    out
      .getContext('2d')
      .drawImage(renderer.domElement, (mid.x - r) * sharp, (mid.y - r) * sharp, r * 2 * sharp, r * 2 * sharp, 0, 0, 200, 200);
    on('photo', out.toDataURL('image/jpeg', 0.85));
  }
  const lookAtJob = () => {
    const see = scene3.look();
    if (!see) return {};
    const { x0, x1, y1, z, back } = see;
    return {
      name: scene3.key() + here.i,
      points: [x0, x1].flatMap((x) => [
        [x, 0, z],
        [x, y1, back],
      ]),
    };
  };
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
    scene3.clear();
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
  const { fitted, fittedHome } = makeParkFit(plots, wide, camera);
  function aim() {
    const aspect = width / height;
    if (mode === 'park') {
      turn += reduced ? 0 : 0.0012;
      const { far, slide } = fitted(aspect, facing),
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
    const { far, up, lean } = fittedHome(aspect, { id: here.id, under: scene3.look() ? 0.02 : under0, ...lookAtJob() });
    wantP.copy(
      wide(here, mode === 'visit' ? Math.sin(clock * 0.25) * 0.5 : 0, up + Math.sin(lean) * far, 0.4 + Math.cos(lean) * far),
    );
    wantL.copy(wide(here, 0, up, 0.4));
    return `home${here.i}${scene3.key()}`;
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
    if (!reduced) wild.tick(clock);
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
    const { x, z } = truck.position;
    surprises.tick(dt, clock, { x, z, turn: truck.rotation.y, fast: go.speed }, mode !== 'park');
    gate.visible = !here || here.i !== 11;
    jobs(dt);
    scene3.tick(dt, clock);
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
    if (photo) develop();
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
      surprise(go.s + 7, go.to - 4);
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
      scene3.clear();
      if (here) front(here, true);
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
      const { picks, size } = spotsOn(skin, n, here.i * 31, { belly: here.id === 'seal' });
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
    // A job with a scene of its own. The ones who live here step aside until it is done.
    scene: {
      begin(kind, plan) {
        clearJob();
        clearHerd(here);
        front(here, false);
        const { herd } = ANIMALS[here.id];
        return scene3.begin(kind, plan, {
          y: home(here),
          herd: herd.map(([model]) => model),
          herdOf: (id) => ANIMALS[id].herd.map(([model]) => model),
          animal,
          sway,
          seed: here.i * 17 + 5,
          camera: (what) => (photo = what),
        });
      },
      ask: () => scene3.ask(),
      down: (x, y) => scene3.down(x, y),
      move: (x, y) => scene3.move(x, y),
      up: () => scene3.up(),
      step: () => scene3.step(),
    },
    // Things to touch: homes, gaps, mud, or the road.
    targets() {
      if (mode === 'park')
        return [
          ...plots.map((plot) => ({ id: plot.id ?? `empty${plot.i}`, ...project(wide(plot, 0, 2, 0)) })),
          { id: 'hut', ...project(new Vector3(hutAt[0], 4, hutAt[2])) },
        ];
      if (mode === 'drive') return [{ id: 'truck', ...project(truck.position.clone().setY(1.4)) }];
      if (scene3.look()) return scene3.targets();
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
      const url = snapThing(renderer, k, id, { ratio, px: 220, build: buildThing });
      renderer.setClearColor('#000000', 1);
      return url;
    },
    state: () => ({
      mode,
      surprises: surprises.spots(),
      pals: surprises.pals(),
      here: here?.id ?? null,
      s: go.s,
      to: go.to,
      speed: go.speed,
      cam: view.p.toArray(),
      look: view.l.toArray(),
      settled: view.t >= 1,
      ratio,
      herd: here?.herd.length ?? 0,
      scene: scene3.state(),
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
      [body, hut, wood, gate, rail, ...wild.made, ...foods.values()].forEach(unbake);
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
