import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { isLightDevice, sharpness } from '../../shared/graphics.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { buildKid } from '../worldquest/crewModels.js';
import { snapThing } from '../worldquest/questModels.js';
import {
  HUBS,
  PARTS_TO_PAINT,
  SEATS,
  buildCar,
  buildWheel,
  numberSpot,
  partSpots,
  seatY,
  stickerSpot,
  wheelSize,
} from './carModels.js';
import { buildFriend } from './friendModels.js';
import { buildLift, buildRoom, buildTrolley } from './garageRoom.js';
import { factsOf } from './garagePlan.js';
import { glossy, brightRoom } from '../../shared/polish.js';

const lerp = (a, b, t) => a + (b - a) * t,
  smooth = (t) => t * t * (3 - 2 * t),
  Z = new Vector3(0, 0, 1),
  PARTY = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e', '#ffffff'],
  KID = [-2.5, 0, 0.9],
  KID_SQUARE = [-1.7, 0, -1.2], // a little behind the car on a 4:3 screen, where there is less room beside it
  KID_TALL = [0.8, 0, -2], // behind the front of the car, where a tall screen can see him
  UP = 0.75; // how high the lift goes
const kidSpot = (aspect) => (aspect < 0.86 ? KID_TALL : aspect < 1.62 ? KID_SQUARE : KID);
const wheelSpot = (i, tall) => [(tall ? -0.12 : -0.55) + (i % 2) * 1.02, 0.22, i < 2 ? 2 : 2.98]; // two and two, so they fit an upright screen

// The workshop where he builds the car. Nothing here happens unless he does it.
export function createGarageWorld(canvas, { reduced = false, driver = 'amari', on = () => {}, onLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false }),
    light = isLightDevice(),
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    };
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    alive = true,
    raf = 0,
    before = performance.now(),
    slow = 0,
    frames = 0,
    clock = 0;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = PCFShadowMap;
  const k = questKit(),
    solid = own(glossy()),
    glow = own(new MeshBasicMaterial({ vertexColors: true })),
    scene = new Scene(),
    camera = new PerspectiveCamera(34, 1, 0.1, 80),
    air = new HemisphereLight('#ffffff', '#d8c9b0', 1.7),
    sun = new DirectionalLight('#fff4d8', 2.1);
  scene.background = new Color('#ffe9b8');
  sun.position.set(5, 9, 7);
  sun.castShadow = !light;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4 });
  sun.shadow.normalBias = 0.03;
  scene.add(air, sun, sun.target);
  own(brightRoom(renderer, scene, air));
  k.gloss = solid;
  const make = (group) => bake(group, solid, glow),
    room = make(buildRoom(k)),
    trolley = make(buildTrolley(k)),
    lift = make(buildLift(k)),
    kid = make(buildKid(k, driver));
  kid.position.set(...kidSpot(width / height));
  kid.scale.setScalar(1.15);
  kid.rotation.y = -0.6;
  scene.add(room, trolley, lift, kid);

  // ---- the car ---------------------------------------------------------------------------------
  const car = new Group(),
    sway = new Group();
  car.add(sway);
  scene.add(car);
  const S = {
    mode: 'home',
    spec: null,
    x: 0,
    up: 0,
    wantUp: 0,
    yaw: 0,
    wantYaw: 0,
    talk: 0,
    shake: 0,
    hop: 0,
    wheels: 0,
    busy: 0,
    roll: 0,
    tray: 0,
    trayNow: 0,
  };
  let shell = null,
    mud = [],
    row = [],
    flights = [];
  // Built again whenever something is added. Shapes and paints are shared, so this is quick.
  function fit() {
    if (shell) shell.removeFromParent();
    shell = S.spec ? buildCar(k, S.spec) : null;
    if (shell) sway.add(shell);
  }
  const place = ([x, y, z]) => {
    car.updateMatrixWorld(true);
    return sway.localToWorld(new Vector3(x, y, z));
  };

  // ---- sparkles ---------------------------------------------------------------------------------------
  const N = 180,
    bits = new InstancedMesh(own(new SphereGeometry(0.07, 7, 5)), own(new MeshBasicMaterial()), N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 })),
    tint = new Color(),
    m4 = new Matrix4(),
    still = new Quaternion(),
    v3 = new Vector3();
  bits.frustumCulled = false;
  scene.add(bits);
  let nextSpark = 0;
  function burst(p, n, { speed = 3, colours = PARTY, life = 0.9, size = 1, fall = 5, up = 1.2 } = {}) {
    for (let i = 0; i < (reduced ? Math.min(4, n) : n); i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * TAU;
      Object.assign(b, { t: 0, life: life * (0.7 + Math.random() * 0.5), fall, size: size * (0.6 + Math.random() * 0.8) });
      b.p.copy(p);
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
      bits.setMatrixAt(i, m4.compose(b.p, still, v3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001)));
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  // ---- mud -------------------------------------------------------------------------------------------------
  const blob = own(new SphereGeometry(1, 14, 10)),
    brown = own(new MeshStandardMaterial({ color: '#7a4f2a', roughness: 0.9 })),
    ray = new Raycaster();
  function splat() {
    clean();
    car.position.set(0, 0, 0);
    car.updateMatrixWorld(true);
    const eye = new Vector3(2.4, 2.2, 7),
      spots = [];
    // Patches he can see: on the side facing him, and never two in one place.
    for (let t = 1; t < 400 && spots.length < 8; t += 1) {
      const aim = new Vector3(-1.4 + ((t * 0.618) % 1) * 2.9, 0.45 + ((t * 0.414) % 1) * 0.7, 0.6);
      ray.set(eye, aim.sub(eye).normalize());
      const hit = ray.intersectObject(shell, true)[0],
        face = hit?.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if (hit && face.z > 0.5 && hit.point.z > 0.35 && spots.every(({ at }) => at.distanceTo(hit.point) > 0.44))
        spots.push({ at: hit.point.clone(), face });
    }
    spots.forEach(({ at, face }, j) => {
      const m = new Group(),
        r = 0.17 + (j % 3) * 0.03;
      [
        [0, 0, 1],
        [0.85, 0.3, 0.5],
        [-0.65, 0.6, 0.45],
        [-0.3, -0.85, 0.5],
        [0.6, -0.65, 0.3],
      ].forEach(([bx, by, s]) => {
        const drop = new Mesh(blob, brown);
        drop.position.set(bx, by, 0);
        drop.scale.set(s, s, 0.2 + s * 0.1);
        m.add(drop);
      });
      m.quaternion.setFromUnitVectors(Z, face).multiply(new Quaternion().setFromAxisAngle(Z, j * 2.1));
      m.position.copy(sway.worldToLocal(at.clone()));
      m.scale.setScalar(r);
      sway.add(m);
      mud.push({ m, left: 1, r });
    });
  }
  function clean() {
    mud.forEach(({ m }) => m.removeFromParent());
    mud = [];
  }

  // ---- the wheels on the floor ---------------------------------------------------------------------------------
  function layWheels(from) {
    row.forEach((one) => one?.removeFromParent());
    row = HUBS.map((_, i) => {
      if (i < from) return null;
      const one = buildWheel(k, S.spec.body);
      one.rotation.x = -Math.PI / 2;
      one.position.set(...wheelSpot(i, width / height < 0.86));
      scene.add(one);
      return one;
    });
  }
  function fly(obj, to, time, done, high = 1.4) {
    flights.push({ obj, from: obj.position.clone(), turn: obj.rotation.x, to, t: 0, time: reduced ? 0.12 : time, done, high });
  }
  function flying(dt) {
    const landed = [];
    flights = flights.filter((f) => {
      f.t += dt / f.time;
      const t = smooth(Math.min(1, f.t)),
        end = f.to();
      f.obj.position.lerpVectors(f.from, end, t);
      f.obj.position.y += Math.sin(t * Math.PI) * f.high;
      if (f.turn) f.obj.rotation.x = f.turn * (1 - t);
      if (f.t >= 1) landed.push(f);
      return f.t < 1;
    });
    // Afterwards, because one landing can start the next jump.
    landed.forEach((f) => f.done());
  }

  // ---- looking ----------------------------------------------------------------------------------------------------
  const project = (p) => {
    const v = p.clone().project(camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
  };
  function look() {
    const aspect = width / height,
      tall = aspect < 0.86,
      far = 8.4,
      need = tall ? 3.9 : 4.6;
    // On a low screen the car is smaller at first, so his row of cars does not hide it.
    const low = S.mode === 'home' && height < 360;
    camera.fov = Math.max(tall || low ? 40 : 30, (Math.atan(need / 2 / far / aspect) * 360) / Math.PI);
    camera.position.set(2.6, 2.9, 7.8);
    camera.lookAt(0, 1.05, 0);
    // The car moves over when the cards need room.
    const t = S.trayNow;
    // On the first screen the car stands above the row of cars and buttons.
    const above = S.mode === 'home' ? height * (tall ? 0.16 : low ? 0.2 : 0.13) : 0;
    camera.setViewOffset(width, height, tall ? 0 : width * 0.09 * t, above + (tall ? height * 0.09 * t : 0), width, height);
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
          renderer.setPixelRatio(ratio);
          resize();
        }
        frames = 0;
        slow = 0;
      }
    }
    const e = Math.min(1, dt * 5);
    S.trayNow = lerp(S.trayNow, S.tray, e);
    S.busy = Math.max(0, S.busy - dt);
    S.up = lerp(S.up, S.wantUp, Math.min(1, dt * 4));
    if (S.mode === 'home' && !reduced) S.wantYaw += dt * 0.45;
    S.yaw = lerp(S.yaw, S.wantYaw, Math.min(1, dt * 5));
    if (S.mode === 'in') {
      const was = S.x;
      S.x = Math.min(0, S.x + Math.max(0.5, -S.x * 1.9) * dt);
      S.roll = S.x - was;
      if (S.x > -0.03) {
        S.x = 0;
        S.mode = 'job';
        S.hop = 0.5;
        on('in');
      }
    } else if (S.mode === 'out') {
      S.roll = (2 + S.x * 3.4) * dt;
      S.x += S.roll;
      if (S.x > 9) {
        S.mode = 'gone';
        on('out');
      }
    } else S.roll = 0;
    for (const name of ['talk', 'shake', 'hop', 'cheer']) S[name] = Math.max(0, (S[name] ?? 0) - dt);
    car.position.set(S.x, S.up, 0);
    car.rotation.y = S.yaw + (S.shake > 0 ? Math.sin(S.shake * 22) * 0.16 : 0);
    sway.position.y = S.hop > 0 ? Math.abs(Math.sin(S.hop * 9)) * 0.22 : 0;
    const puff = S.talk > 0 && !reduced ? Math.sin(S.talk * 24) * 0.045 : 0;
    sway.scale.set(1 - puff, 1 + puff, 1);
    shell?.userData.wheels?.forEach((hub) => {
      if (hub.userData.roll) hub.rotation.z -= S.roll / hub.userData.roll;
    });
    trolley.position.x = S.onTrolley ? S.x : lerp(trolley.position.x, -12, Math.min(1, dt * 1.6));
    lift.position.y = S.up - 0.04 + (S.up > 0.02 ? 0.2 : 0);
    lift.rotation.y = S.yaw;
    lift.visible = S.wantUp > 0 || S.up > 0.03;
    kid.userData.wheels.forEach((part) => {
      const [axis, far, , when] = part.userData.swing ?? [];
      if (!axis) return;
      part.rotation[axis] =
        S.cheer > 0 && part.userData.arm
          ? part.userData.arm * -2.2 + Math.sin(clock * 14 + when) * 0.3
          : Math.sin(clock * 1.6 + when) * far * 0.12;
    });
    if (!flights.some(({ obj }) => obj === kid))
      kid.position.y = S.cheer > 0 && !reduced ? Math.abs(Math.sin(clock * 8)) * 0.25 : 0;
    flying(dt);
    sparks(dt);
    look();
    renderer.render(scene, camera);
  };
  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(1, Math.round(box?.width ?? 1));
    height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    if (kid.visible && !flights.some(({ obj }) => obj === kid)) kid.position.set(...kidSpot(camera.aspect));
    look();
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

  const settle = () => {
    clean();
    flights = [];
    layAway();
    Object.assign(S, { up: 0, wantUp: 0, x: 0, busy: 0, shake: 0, talk: 0 });
    kid.visible = true;
    kid.position.set(...kidSpot(width / height));
  };
  function layAway() {
    row.forEach((one) => one?.removeFromParent());
    row = [];
  }
  return {
    // One of his finished cars turns slowly, or the empty workshop waits.
    home(spec) {
      settle();
      S.mode = 'home';
      S.onTrolley = false;
      trolley.position.x = -12;
      S.spec = spec;
      kid.visible = !spec; // otherwise he is sitting in the car
      S.hop = 0.4;
      fit();
    },
    // A car comes in on the trolley. If he left halfway, it is already here with all he has done.
    start(spec, muddy) {
      settle();
      S.spec = spec;
      S.yaw = 0;
      S.wantYaw = 0;
      S.onTrolley = spec.wheels === 0;
      fit();
      if (muddy) splat();
      if (muddy) {
        S.x = -8;
        S.mode = 'in';
      } else {
        S.mode = 'job';
        if (S.onTrolley) trolley.position.x = 0;
      }
    },
    tray(open) {
      S.tray = open ? 1 : 0;
    },
    rub(x, y) {
      let hit = false;
      mud.forEach((one) => {
        if (one.left <= 0) return;
        const p = one.m.getWorldPosition(new Vector3()),
          q = project(p);
        if (Math.hypot(q.x - x, q.y - y) > Math.max(46, height / 9)) return;
        hit = true;
        one.left -= 0.11;
        one.m.scale.setScalar(one.r * (0.5 + one.left * 0.5));
        if (Math.random() < 0.5) burst(p, 2, { colours: ['#ffffff', '#bfefff'], speed: 1.4, fall: -1, size: 1.6 });
        if (one.left > 0) return;
        one.m.visible = false;
        burst(p, 12, { colours: ['#ffffff', '#8fe0ff'], size: 1.4 });
        on('spot', mud.filter(({ left }) => left > 0).length);
      });
      return hit;
    },
    choose(word) {
      S.spec = { ...S.spec, colour: word, painted: [] };
    },
    // Paints the part nearest his finger.
    paint(x, y) {
      if (S.busy > 0) return false;
      const spots = partSpots(S.spec.body),
        next = spots
          .map((spot, i) => ({ i, p: place(spot) }))
          .filter(({ i }) => !S.spec.painted.includes(i))
          .map((one) => ({ ...one, ...project(one.p) }))
          .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0],
        mid = project(place([0, 0.8, 0]));
      if (!next || Math.hypot(mid.x - x, mid.y - y) > Math.max(width, height) * 0.36) return false;
      S.busy = 0.2;
      S.hop = 0.18;
      S.spec = { ...S.spec, painted: [...S.spec.painted, next.i] };
      fit();
      burst(next.p, 26, { colours: [factsOf(S.spec.colour).hex, '#ffffff', factsOf(S.spec.colour).hex], size: 1.7, speed: 2.6 });
      on('painted', PARTS_TO_PAINT - S.spec.painted.length);
      return true;
    },
    raise(from = 0) {
      S.wheels = from;
      S.spec = { ...S.spec, wheels: from };
      S.onTrolley = false;
      S.wantUp = UP;
      S.wantYaw = from > 1 ? Math.PI : 0;
      fit();
      layWheels(from);
    },
    // One tap, one wheel. The car turns round after the second.
    wheel() {
      const i = S.wheels,
        one = row[i];
      if (!one || S.busy > 0) return false;
      S.wheels += 1;
      S.busy = i === 1 ? 1.3 : 0.7;
      row[i] = null;
      const [x, side] = HUBS[i],
        to = () => place([x, wheelSize(S.spec.body), side * 0.76]);
      fly(one, to, 0.5, () => {
        one.removeFromParent();
        if (!S.spec) return;
        S.spec = { ...S.spec, wheels: i + 1 };
        fit();
        S.hop = 0.18;
        burst(to(), 10, { colours: ['#ffd23c', '#ffffff'], speed: 2 });
        if (i === 1) S.wantYaw = Math.PI;
        if (i === 3) S.wantYaw = TAU;
        on('wheel', i + 1);
      });
      return true;
    },
    lower() {
      S.wantUp = 0;
      layAway();
    },
    number(word) {
      S.spec = { ...S.spec, number: word };
      fit();
      S.hop = 0.35;
      burst(place(numberSpot(S.spec.body)), 24);
    },
    sticker(word) {
      S.spec = { ...S.spec, shape: word };
      fit();
      S.hop = 0.35;
      burst(place(stickerSpot(S.spec.body)), 24);
    },
    // His friend jumps in, and then he does.
    friend(word) {
      const one = make(buildFriend(k, word)),
        seat =
          ([x, z]) =>
          () =>
            place([x, seatY(S.spec.body), z]);
      one.position.set(4.6, 0, 2);
      scene.add(one);
      const gone = () => {
        unbake(one);
        one.removeFromParent();
      };
      fly(one, seat(SEATS.friend), 0.9, () => {
        gone();
        S.spec = { ...S.spec, friend: word };
        fit();
        S.hop = 0.3;
        burst(place([-0.2, 1.4, 0.3]), 16);
        fly(kid, seat(SEATS.driver), 0.8, () => {
          kid.visible = false;
          S.spec = { ...S.spec, driver };
          fit();
          S.hop = 0.5;
          burst(place([0, 1.6, 0]), 40);
          on('ready');
        });
      });
    },
    away() {
      S.mode = 'out';
    },
    talk() {
      S.talk = 0.5;
    },
    no() {
      S.shake = 0.5;
    },
    yes() {
      S.hop = 0.35;
      S.cheer = 1.2;
    },
    // Where a hand can point: the next muddy patch, the next part to paint, or the next wheel.
    next() {
      const dirt = mud.find(({ left }) => left > 0);
      if (dirt) return project(dirt.m.getWorldPosition(new Vector3()));
      if (S.spec?.painted && S.spec.painted.length < PARTS_TO_PAINT) {
        const i = partSpots(S.spec.body).findIndex((_, j) => !S.spec.painted.includes(j));
        return project(place(partSpots(S.spec.body)[i]));
      }
      const one = row.find(Boolean);
      return project(one ? one.position : place([0, 0.8, 0.6]));
    },
    snap(id, build) {
      const size = `${width}x${height}`,
        url = snapThing(renderer, k, id, { ratio, px: 240, build });
      if (size !== `${width}x${height}`) resize();
      return url;
    },
    friendPicture(word) {
      return this.snap(`friend-${word}`, () => buildFriend(k, word));
    },
    carPicture(spec) {
      return this.snap('car', () => buildCar(k, spec));
    },
    state: () => ({
      ...S,
      mud: mud.filter(({ left }) => left > 0).length,
      flying: flights.length,
      ratio,
      info: { ...renderer.info.render },
      memory: { ...renderer.info.memory },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      [room, trolley, lift, kid].forEach(unbake);
      owned.forEach((thing) => thing.dispose());
      bits.dispose();
      k.dispose();
      renderer.dispose();
    },
  };
}
