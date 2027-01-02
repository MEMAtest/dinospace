// The test drive in 3D: the track, the bridge over the pond, the land round it, and his own car on it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isLightDevice, shadowSize, sharpness } from '../../../shared/graphics.js';
import { farBrick } from './blockBrick.js';
import { PIECE, WORLD } from './blockCatalog.js';
import { createCrowd } from './blockCrowd.js';
import { createLand } from './blockLand.js';
import { axleOf, frontOf, noseOf } from './blockLife.js';
import { drawnOf } from './blockLook.js';
import { BRIDGE, CONES, CRYSTALS, drive, FLAG, heightAt, LONG, onBridge, parked, placeAt, WIDE } from './driveTrack.js';

const CREAM = '#efe3d2',
  SLATE = '#6f8fc4',
  CUTS = 360;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const spin = (v) => Math.atan2(Math.sin(v), Math.cos(v));
const tinted = (geo, colour) => {
  const out = geo.index ? geo.toNonIndexed() : geo,
    c = new THREE.Color(colour),
    list = new Float32Array(out.attributes.position.count * 3);
  for (let i = 0; i < list.length; i += 3) c.toArray(list, i);
  out.setAttribute('color', new THREE.BufferAttribute(list, 3));
  out.deleteAttribute('uv');
  return out;
};

// The road itself (`top`), or the sides under it: a bank down to the ground, and the edge of the bridge.
function roadShape(top) {
  const at = [],
    faces = [];
  for (let i = 0; i < CUTS; i += 1) {
    const s = (i / CUTS) * LONG,
      high = heightAt(s),
      air = onBridge(s) && high > 0.25;
    for (const side of [-1, 1]) {
      const edge = placeAt(s, side * (WIDE + 0.3)),
        foot = placeAt(s, side * (WIDE + 0.5 + (air ? 0 : high * 1.2)));
      at.push(edge.x, high + 0.06, edge.z, foot.x, air ? high - 0.45 : -0.06, foot.z);
    }
  }
  const n = CUTS * 4;
  for (let i = 0; i < n; i += 4) {
    const [a, b, c, d] = [i, i + 1, i + 2, i + 3],
      [e, f, g, h] = [(i + 4) % n, (i + 5) % n, (i + 6) % n, (i + 7) % n];
    if (top) faces.push(a, c, e, e, c, g);
    else faces.push(b, a, f, f, a, e, c, d, g, g, d, h, b, f, d, d, f, h);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}
const along = (d, lift, from = 0, to = LONG, steps = 160, closed = true) =>
  new THREE.CatmullRomCurve3(
    Array.from({ length: steps }, (_, i) => {
      const s = from + ((to - from) * i) / (closed ? steps : steps - 1),
        { x, y, z } = placeAt(s, d);
      return new THREE.Vector3(x, y + lift(s), z);
    }),
    closed,
  );

function starShape() {
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2,
      r = i % 2 ? 0.13 : 0.3;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  star.closePath();
  return new THREE.ExtrudeGeometry(star, { depth: 0.14, bevelEnabled: false });
}

// `vehicle`: { blocks, flies }. `beside`: builds to stand along the road. onNews(list, car): what has just happened.
export function createDrive(canvas, { vehicle, beside = [], world: where, night = false, reduced = false, onNews, onLost }) {
  const weak = isLightDevice(),
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(sharpness(2));
  renderer.shadowMap.enabled = !weak;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(46, 1, 0.2, 260),
    owned = [],
    keep = (thing) => {
      owned.push(thing);
      return thing;
    },
    world = WORLD[where] ?? WORLD.meadow;

  // ---- light and land ----
  const sky = new THREE.Color(night ? '#3a4585' : world.sky);
  scene.fog = new THREE.Fog(sky, 45, 150);
  const hemi = new THREE.HemisphereLight(night ? '#8ea2ff' : '#ffffff', '#a89bb0', night ? 1.4 : 2.1),
    sun = new THREE.DirectionalLight(night ? '#9fb4ff' : '#fff4d8', night ? 0.7 : 1.7);
  sun.castShadow = !weak;
  sun.shadow.mapSize.setScalar(shadowSize(1024));
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 });
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);
  const land = createLand(keep, 32, true);
  land.outside.scale.setScalar(1.35);
  land.outside.position.y = 0.5 * 1.35;
  land.dress(world, night, true);
  scene.add(land.outside);

  const paint = (colour, more = {}) =>
    keep(new THREE.MeshPhongMaterial({ color: colour, specular: '#2c2c2c', shininess: 24, ...more }));
  const add = (geometry, material, { cast = true, parent = scene } = {}) => {
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.castShadow = cast && !weak;
    mesh.receiveShadow = !weak;
    parent.add(mesh);
    return mesh;
  };
  const crowdOf = (geometry, material, spots, cast = true) => {
    const mesh = new THREE.InstancedMesh(keep(geometry), material, spots.length);
    spots.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = cast && !weak;
    mesh.receiveShadow = !weak;
    mesh.frustumCulled = false;
    scene.add(keep(mesh));
    return mesh;
  };

  // ---- the road ----
  const cream = paint(CREAM),
    slate = paint(SLATE);
  add(roadShape(true), paint('#6d6f80', { side: THREE.DoubleSide }), { cast: false });
  add(roadShape(false), paint(where === 'moon' ? '#b3aecb' : world.plate, { side: THREE.DoubleSide, shininess: 0 }), {
    cast: false,
  });
  for (const side of [-1, 1])
    add(
      new THREE.TubeGeometry(
        along(side * (WIDE + 0.3), () => 0.1),
        CUTS,
        0.27,
        7,
        true,
      ),
      cream,
    );
  const dashes = [],
    turn = new THREE.Quaternion(),
    tilt = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    OUT = new THREE.Vector3(0, 0, 1);
  const standing = (p, lift = 0) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(p.x, p.y + lift, p.z),
      turn.setFromAxisAngle(UP, -p.way).multiply(tilt.setFromAxisAngle(OUT, p.steep)),
      new THREE.Vector3(1, 1, 1),
    );
  for (let s = 0; s < LONG - 1; s += 2.6) dashes.push(standing(placeAt(s), 0.075));
  crowdOf(new RoundedBoxGeometry(1.15, 0.05, 0.2, 2, 0.025), paint('#ffffff'), dashes, false);

  // ---- the pond and its bridge ----
  const mid = placeAt((BRIDGE.from + BRIDGE.to) / 2);
  const pond = (wide, colour, y) => {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 40; i += 1) {
      const a = (i / 40) * Math.PI * 2,
        r = wide + 0.35 * Math.sin(3 * a) + 0.25 * Math.sin(5 * a + 1);
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.78, Math.sin(a) * r * 1.35);
    }
    const mesh = add(new THREE.ShapeGeometry(shape, 1), paint(colour, { shininess: 90 }), { cast: false });
    mesh.rotation.set(-Math.PI / 2, 0, -mid.way);
    mesh.position.set(mid.x, y, mid.z);
  };
  pond(7.2, CREAM, 0.012);
  pond(6.6, where === 'moon' ? '#8fa6d8' : '#55b9ec', 0.03);
  const [from, to] = [BRIDGE.from + 2.4, BRIDGE.to - 2.4],
    arch = (s) => 0.15 + 1.75 * Math.sin((Math.PI * (s - from)) / (to - from)),
    struts = [],
    rod = new THREE.Vector3();
  for (const side of [-1, 1]) {
    const d = side * (WIDE + 0.3);
    add(new THREE.TubeGeometry(along(d, arch, from, to, 30, false), 40, 0.17, 7), slate);
    for (let n = 0; n < 10; n += 1) {
      const [a, b] = [from + 0.5 + n * ((to - from - 1) / 10), from + 0.5 + (n + 1) * ((to - from - 1) / 10)],
        [s1, s2] = n % 2 ? [a, b] : [b, a],
        low = placeAt(s1, d),
        top = placeAt(s2, d),
        p = new THREE.Vector3(low.x, low.y + 0.1, low.z),
        q = new THREE.Vector3(top.x, top.y + arch(s2), top.z);
      struts.push(
        new THREE.Matrix4().compose(
          p.clone().lerp(q, 0.5),
          new THREE.Quaternion().setFromUnitVectors(UP, rod.subVectors(q, p).normalize()),
          new THREE.Vector3(1, p.distanceTo(q), 1),
        ),
      );
    }
  }
  crowdOf(new THREE.CylinderGeometry(0.09, 0.09, 1, 7), slate, struts);
  const posts = [];
  for (const s of [from - 0.3, to + 0.3])
    for (const side of [-1, 1]) {
      const p = placeAt(s, side * (WIDE + 0.75));
      for (const y of [-0.1, 0.9, 1.9]) posts.push(standing({ ...p, y: 0, steep: 0 }, y + 0.5));
    }
  crowdOf(farBrick(), paint(CREAM, { vertexColors: true }), posts);

  // ---- what there is to do ----
  const gold = '#ffc53a',
    many = paint('#ffffff', { vertexColors: true });
  const flag = new THREE.Group(),
    fp = placeAt(FLAG, -(WIDE + 1.5));
  add(
    mergeGeometries([
      tinted(new THREE.CylinderGeometry(0.62, 0.72, 0.36, 20).translate(0, 0.18, 0), gold),
      tinted(new THREE.CylinderGeometry(0.09, 0.09, 4.2, 10).translate(0, 2.3, 0), '#5d6a8c'),
      tinted(new THREE.SphereGeometry(0.17, 12, 8).translate(0, 4.45, 0), '#5d6a8c'),
    ]),
    many,
    { parent: flag },
  );
  const cloth = new THREE.Group();
  cloth.position.y = 3.65;
  add(
    mergeGeometries([
      tinted(new RoundedBoxGeometry(1.9, 1.2, 0.1, 2, 0.05).translate(1, 0, 0), gold),
      tinted(starShape().scale(1.25, 1.25, 1).translate(1, 0, -0.07), '#4b3f8f'),
    ]),
    many,
    { parent: cloth },
  );
  flag.add(cloth);
  flag.position.set(fp.x, 0, fp.z);
  flag.rotation.y = -fp.way - Math.PI / 2;
  scene.add(flag);

  const stone = mergeGeometries([
    tinted(new THREE.OctahedronGeometry(0.5).scale(0.62, 1.35, 0.62).translate(0, 0.7, 0), '#b58af0'),
    tinted(new THREE.OctahedronGeometry(0.5).scale(0.42, 0.85, 0.42).translate(0.36, 0.44, 0.12), '#cfaefb'),
    tinted(new THREE.OctahedronGeometry(0.5).scale(0.4, 0.75, 0.4).translate(-0.32, 0.4, -0.1), '#9c6fe0'),
  ]);
  stone.computeVertexNormals();
  const shine = paint('#ffffff', { vertexColors: true, shininess: 90, emissive: '#5a2fa8', emissiveIntensity: 0.35 });
  const crystals = CRYSTALS.map(({ s, d }) => {
    const p = placeAt(s, d),
      mesh = add(stone, shine);
    mesh.position.set(p.x, p.y + 0.35, p.z);
    return mesh;
  });
  const coneShape = mergeGeometries([
    tinted(new RoundedBoxGeometry(0.74, 0.12, 0.74, 2, 0.05).translate(0, 0.06, 0), '#f5893f'),
    tinted(new THREE.CylinderGeometry(0.1, 0.27, 0.86, 14).translate(0, 0.52, 0), '#f5893f'),
    tinted(new THREE.CylinderGeometry(0.168, 0.222, 0.24, 14).translate(0, 0.56, 0), '#ffffff'),
  ]);
  const cones = CONES.map(({ s, d }) => {
    const p = placeAt(s, d),
      mesh = add(coneShape, many);
    return { mesh, p, way: p.way };
  });

  // ---- trees along the road, and builds of his own in the middle ----
  const scenery = createCrowd(scene, { shadows: false, plain: true }),
    grow = { moon: ['rock'], snow: ['pine', 'rock'], sea: ['palm', 'rock'], dino: ['palm', 'bush', 'rock'], city: ['tree', 'lamp'] }[where] ?? ['tree', 'bush', 'tree', 'rock'], // prettier-ignore
    tints = { rock: 'grey', lamp: 'yellow', palm: 'lime' };
  const around = [];
  for (let i = 0; i < 26; i += 1) {
    const s = (i / 26) * LONG,
      wet = s > BRIDGE.from - 2 && s < BRIDGE.to + 2,
      p = placeAt(s, (i % 3 ? 1 : -1) * (WIDE + (wet ? 9 : 2.6) + ((i * 7) % 5) * 0.35)),
      k = grow[i % grow.length];
    if (Math.hypot(p.x - fp.x, p.z - fp.z) > 3)
      around.push({ k, x: p.x - 0.5, y: 0, z: p.z - 0.5, c: tints[k] ?? 'green', r: i % 4 });
  }
  const PLOTS = [[2, 0], [9, -6], [8, 6], [-4, -8], [-3, 8]]; // prettier-ignore
  beside.slice(0, PLOTS.length).forEach((blocks, n) => {
    const [mx, mz] = ['x', 'z'].map((a) => (Math.min(...blocks.map((b) => b[a])) + Math.max(...blocks.map((b) => b[a]))) / 2);
    around.push(...drawnOf(blocks).map((b) => ({ ...b, x: b.x - mx + PLOTS[n][0], z: b.z - mz + PLOTS[n][1] })));
  });
  scenery.fill(around, 0, { night });

  // ---- his own car ----
  const { blocks, flies } = vehicle,
    span = (a) => [Math.min(...blocks.map((b) => b[a])), Math.max(...blocks.map((b) => b[a])) + 1],
    [x0, x1] = span('x'),
    [z0, z1] = span('z'),
    low = Math.min(...blocks.map((b) => b.y)),
    one = new Set(blocks.map((b) => `${b.x},${b.z}`)).size === 1,
    size = { wide: x1 - x0, deep: z1 - z0 },
    box = { ...size, r: one ? blocks[0].r : 0, way: blocks.length === 1 ? undefined : frontOf(blocks, size) },
    nose = noseOf(box),
    long = Math.max(box.wide, box.deep),
    thin = Math.min(box.wide, box.deep),
    high = Math.max(...blocks.map((b) => b.y + (PIECE[b.k].tall ?? 1))) - low,
    scale = Math.min(one && high < 3 ? 2 : 1.15, 5 / long, 3.9 / thin, 7 / high),
    over = Math.max(0, high * scale - 3.4), // the taller it is, the further away we look from
    half = (thin * scale) / 2,
    own = drawnOf(blocks, true).map((b) => ({ ...b, x: b.x - (x0 + x1) / 2, z: b.z - (z0 + z1) / 2, y: b.y - low })),
    lively = (b) => PIECE[b.k].rolls || b.k === 'prop' || b.k === 'jet' || b.k === 'siren' || PIECE[b.k].limb || one;
  const car = new THREE.Group(),
    body = new THREE.Group(),
    still = createCrowd(body, { shadows: !weak }),
    wheels = createCrowd(body, { shadows: !weak });
  body.scale.setScalar(scale);
  car.add(body);
  scene.add(car);
  still.fill(own, 0, { night, only: (i) => !lively(blocks[i]) });
  const blot = add(
    new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(long * scale * 0.56, 1, Math.max(1, half * 1.25)),
    keep(
      new THREE.MeshBasicMaterial({
        color: '#2b2140',
        transparent: true,
        opacity: weak || flies ? 0.28 : 0.12,
        depthWrite: false,
      }),
    ),
    { cast: false, parent: car },
  );
  blot.position.y = 0.1;

  // ---- going ----
  let state = parked(),
    keys = {},
    last = performance.now() / 1000,
    clock = 0,
    frame = 0,
    gone = false,
    near = 0, // 0: seen from the front as it stands; 1: from behind as it drives
    lift = 0;
  const eye = new THREE.Vector3(),
    aim = new THREE.Vector3(),
    seen = new THREE.Vector3(),
    looked = new THREE.Vector3();
  let fresh = true;
  const taken = new Map(), // crystal -> when
    flown = new Map(); // cone -> when
  function place(dt) {
    const p = placeAt(state.s, state.d),
      way = p.way + state.lean * 0.9,
      speed = Math.abs(state.v);
    lift += ((flies && state.went ? 1 : 0) - lift) * Math.min(1, dt * 2);
    car.position.set(p.x, p.y + 0.06, p.z);
    car.rotation.set(0, -way, 0);
    body.rotation.set(0, nose, 0);
    body.position.y =
      lift * 1.5 + (flies ? Math.sin(clock * 2.4) * 0.1 * lift : Math.abs(Math.sin(clock * 13)) * 0.035 * clamp(speed / 8, 0, 1));
    car.rotateZ(p.steep);
    const motion = (i) => {
      const b = blocks[i],
        out = { roll: -state.rolled / (0.5 * scale), time: clock + 0.01, round: clock };
      if (PIECE[b.k].rolls) out.quarter = axleOf(box);
      if (PIECE[b.k].limb) out.stride = clamp(speed / 3, 0, 1);
      if (b.k === 'prop') out.spin = clock * (2 + speed * 2);
      if (b.k === 'jet' && speed > 1) out.flame = clock + 0.01;
      return out;
    };
    wheels.fill(own, 0, { night, motion, only: (i) => lively(blocks[i]) });
    return { p, way };
  }
  function look({ p, way }, dt) {
    const tall = camera.aspect < 1,
      far = (tall ? 12 : 9.2) + over * 1.3,
      up = (tall ? 7.4 : 4.7) + over * 0.9,
      go = state.went ? 1 : 0;
    near += (go - near) * Math.min(1, dt * 1.8);
    const front = way + (1 - near) * 2.35, // from beside the nose, round to the back
      back = [Math.cos(front), Math.sin(front)];
    eye.set(p.x - back[0] * far, p.y + up - (1 - near) * (tall ? 2.6 : 1.5), p.z - back[1] * far);
    aim.set(p.x + Math.cos(way) * 3.4 * near, p.y + 1.1 + lift + over * 0.45, p.z + Math.sin(way) * 3.4 * near);
    const ease = fresh || reduced ? 1 : Math.min(1, dt * 4.5);
    seen.lerp(eye, ease);
    looked.lerp(aim, fresh || reduced ? 1 : Math.min(1, dt * 7));
    fresh = false;
    camera.position.copy(seen);
    camera.lookAt(looked);
    sun.position.set(p.x + 7, p.y + 17, p.z + 9);
    sun.target.position.set(p.x, p.y, p.z);
  }
  function things() {
    crystals.forEach((mesh, i) => {
      const at = taken.get(i),
        u = at === undefined ? 0 : (clock - at) / 0.5;
      mesh.visible = u < 1;
      mesh.rotation.y = clock * 1.1 + i;
      mesh.scale.setScalar(1 + u * 0.9);
      mesh.position.y = heightAt(CRYSTALS[i].s) + 0.35 + Math.sin(clock * 2 + i) * 0.1 + u * 2.4;
    });
    cones.forEach(({ mesh, p, way }, i) => {
      const hit = flown.get(i),
        t = hit ? clock - hit.at : 0;
      mesh.visible = t < 1.6;
      const on = t * hit?.v * 1.1 || 0,
        off = t * (hit?.side ?? 0) * 2.6;
      mesh.position.set(
        p.x + Math.cos(way) * on - Math.sin(way) * off,
        p.y + 0.06 + Math.max(0, t * 7 - t * t * 8.5),
        p.z + Math.sin(way) * on + Math.cos(way) * off,
      );
      mesh.rotation.set(t * 7, -way, t * 5);
    });
    cloth.rotation.y = Math.sin(clock * 2.2) * 0.16;
  }
  function loop() {
    frame = 0;
    if (gone || document.hidden) return;
    const now = performance.now() / 1000,
      dt = clamp(now - last, 0, 0.05);
    last = now;
    clock += dt;
    const [next, news] = drive(state, keys, dt, half);
    next.got.filter((i) => !taken.has(i)).forEach((i) => taken.set(i, clock));
    next.hit.filter(({ i }) => !flown.has(i)).forEach(({ i, v, side }) => flown.set(i, { at: clock, v, side }));
    state = next;
    look(place(dt), dt);
    things();
    renderer.render(scene, camera);
    if (news.length) onNews?.(news, state);
    frame = requestAnimationFrame(loop);
  }
  const wake = () => {
    if (gone || document.hidden || frame) return;
    last = performance.now() / 1000;
    frame = requestAnimationFrame(loop);
  };
  const resize = () => {
    const [w, h] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w > h ? 46 : 54;
    camera.updateProjectionMatrix();
    fresh = true;
  };
  const lost = (e) => {
    e.preventDefault();
    onLost?.();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', lost);
  // Numbers for checking from outside.
  canvas.driveStats = () => ({
    ...state,
    way: spin(placeAt(state.s).way),
    half,
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
  });
  resize();
  wake();
  return {
    press(next) {
      keys = next;
    },
    reset() {
      state = parked();
      taken.clear();
      flown.clear();
      near = 0;
      fresh = true;
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('webglcontextlost', lost);
      [scenery, still, wheels, land].forEach((thing) => thing.dispose());
      new Set(owned).forEach((thing) => thing.dispose());
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // a tablet has room for only a few of these
    },
  };
}
