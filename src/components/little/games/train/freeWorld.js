// The 3D board for "my own" railway. Each square is built once and kept; the
// squares are melted together in six blocks, so a full board is only a handful
// of things to draw, and a change rebuilds only the block it is in.
import {
  CanvasTexture, CircleGeometry, BackSide, Color, BufferAttribute, DoubleSide, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap,
  PerspectiveCamera, Plane, PlaneGeometry, Quaternion, Raycaster, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { ground as grain } from '../../../shared/texture.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sharpness, shadowSize } from '../../../shared/graphics.js';
import { arrowShape, bake, buildCar, buildEngine, buildRails, buildTunnel, makeKit, RAIL_TOP } from './trainModels.js';
import { dayOrNight, lightScene, LOOKS, makeBeam, makeEffects, makeNight, makeScenery, paintDome, seeded, snapToy } from './trainScenery.js';
import { makeThingKit } from './freeThings.js';
import { at, CAR_GAP, MAX_TRAINS, pointOn, tick, trainOn } from './freeSim.js';
import { bit, blocks, CELL, cellAt, centre, COLS, neighbour, opposite, pointsAt, riseAt, ROWS, SIDES, sidesOf, SIZE, trace } from './freeTrack.js';
import { arrive, stepCrowd } from './freeRiders.js';
import { buildRaised, FIGURES, makeLife, pillars } from './freeLife.js';
import { makeView } from './freeCamera.js';

const W = COLS * CELL, D = ROWS * CELL, BLOCK = 5, ACROSS = Math.ceil(COLS / BLOCK), BLOCKS = ACROSS * Math.ceil(ROWS / BLOCK);
const blockOf = (cell) => Math.floor((cell % COLS) / BLOCK) + ACROSS * Math.floor(Math.floor(cell / COLS) / BLOCK);
export const TRAIN_LOOKS = Object.freeze([
  { body: 0, colour: 0, top: 0, wheels: 1, cars: ['coach', 'treasure'] },
  { body: 2, colour: 1, top: 2, wheels: 0, cars: ['coach', 'coach'] },
  { body: 3, colour: 2, top: 1, wheels: 1, cars: ['logs', 'garden'] },
  { body: 1, colour: 3, top: 3, wheels: 2, cars: ['icecream', 'tanker'] },
]);
const CAR_TINT = [3, 0, 2, 1]; // which of the carriage paints matches the engine
const BIG = 1.15;
// The city is paved in pale stone, so that roads, parks and buildings stand out.
const OWN_GROUND = { city: { ground: '#98a3b2', light: '#c6cdd7', dark: '#b7c0cc', far: '#a9b3bf' }, snow: { ground: '#bcd6f2', light: '#c9def6', dark: '#bfd7f3' }, beach: { light: '#f7d993', dark: '#f1d188' } };
const LOOK_FOR = (id) => ({ ...LOOKS[id], ...OWN_GROUND[id] });

// Streets of towers behind and beside the city, with shops and parks in front,
// where nothing tall may hide the board.
const skyline = (put) => {
  const step = 2.5, back = -(D / 2 + 5), side = W / 2 + 2.1;
  for (let i = -8; i <= 8; i += 1) { put(i % 4 === 0 ? 'shop' : 'tower', i * step, back, 1.25); if (i % 2) put('tower', i * step, back - 3.2, 1.9); }
  for (const way of [-1, 1]) for (let i = 0; i < 5; i += 1) {
    const z = -D / 2 + 1.2 + i * step * 1.55;
    put(i % 3 === 1 ? 'park' : 'tower', way * side, z, 1.2);
    put(i % 3 === 2 ? 'shop' : 'tower', way * (side + 2.9), z + 0.6, 1.3);
  }
  for (let i = -5; i <= 5; i += 1) put(i % 2 ? 'park' : 'shop', i * step * 1.1, D / 2 + 2.6, 1.15);
};

// The rails of one square as the shared rail builder expects them.
const partOf = (cell, a, b, bridge, board = null) => {
  const leg = { cell, a, b, length: a === null || b === null ? CELL / 2 + 0.3 : opposite(a) === b ? CELL : Math.PI * CELL / 4 };
  const points = Array.from({ length: 11 }, (_, i) => {
    const point = pointOn(leg, leg.length * i / 10, bridge);
    if (board) point.y += riseAt(board, cell, a, b, i / 10, leg.length);
    return point;
  });
  return { cell, straight: a !== null && b !== null && opposite(a) === b, water: bridge, points, raised: points.some((point) => !bridge && point.y > 0.05) };
};
const legsOf = (mask) => {
  const sides = sidesOf(mask), points = pointsAt(mask);
  if (sides.length === 1) return [[sides[0], null]];
  if (sides.length === 2) return [sides];
  if (points) return [points.through, [points.through[0], points.branch], [points.through[1], points.branch]];
  return [[0, 2], [3, 1]];
};

export function createFreeWorld(canvas, { reduced = false, onDown, onCells, onUp, onEvents, onFrame, onChuff, onLost, onDark, riders }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // Nothing which casts a shadow moves, so shadows are drawn only after a change.
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0, 0);
  const owned = [], own = (thing) => { owned.push(thing); return thing; };
  const kit = makeKit({ low: true }), toy = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.03, side: DoubleSide })), glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scenery = makeScenery(kit), makeThing = makeThingKit(kit, scenery);
  const camera = new PerspectiveCamera(30, 1, 0.5, 240), scene = new Scene();
  const sun = lightScene(scene);
  sun.position.set(-10, 22, 13);
  sun.shadow.mapSize.setScalar(shadowSize(2048));
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 15, bottom: -15, near: 1, far: 60 });
  const { starry, moonBall, earth } = makeNight(own);
  starry.visible = false; scene.add(starry);
  const effects = makeEffects(own, scene, reduced);
  const beams = makeBeam(own);
  beams.beam.visible = false; scene.add(beams.beam);
  const view = makeView(camera, reduced);
  // A picture of a thing, for the signs and the thought bubbles.
  const life = makeLife({ kit, own, toy, scene, picture: (kind) => picture(kind, true) });
  let signs = {}, crowd = null, people = [];

  // ---- the land ----------------------------------------------------------
  let land = null, night = false, dome = null, world = null, worldOwned = [];
  function groundTexture(look) {
    const c = document.createElement('canvas'), S = 64, g = c.getContext('2d');
    c.width = COLS * S; c.height = ROWS * S;
    for (let r = 0; r < ROWS; r += 1) for (let k = 0; k < COLS; k += 1) {
      g.fillStyle = (r + k) % 2 ? look.light : look.dark; g.fillRect(k * S, r * S, S, S);
      if (land === 'city') { // four paving stones to a square
        g.strokeStyle = '#97a2b166'; g.lineWidth = 2;
        g.beginPath(); g.moveTo((k + 0.5) * S, r * S); g.lineTo((k + 0.5) * S, (r + 1) * S); g.moveTo(k * S, (r + 0.5) * S); g.lineTo((k + 1) * S, (r + 0.5) * S); g.stroke();
      }
      g.fillStyle = '#ffffff55';
      for (let i = 0; i < 3; i += 1) g.fillRect((k + seeded(r * 31 + k * 7 + i)) * S, (r + seeded(r * 11 + k * 17 + i)) * S, 3, 3);
    }
    g.strokeStyle = '#ffffff40'; g.lineWidth = 2;
    for (let r = 0; r < ROWS; r += 1) for (let k = 0; k < COLS; k += 1) g.strokeRect(k * S + 3, r * S + 3, S - 6, S - 6);
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace; texture.anisotropy = 4;
    return texture;
  }
  // Hills, woods, clouds and a river or road along the back, all in one piece.
  function surroundings(id) {
    const root = new Group();
    const place = (make, x, z, turn = 0, scale = 1, y = -0.62) => { const g = new Group(); make(g); g.position.set(x, y, z); g.rotation.y = turn; g.scale.multiplyScalar(scale); root.add(g); };
    for (let i = 0; i < 14; i += 1) { const a = i / 14 * Math.PI * 2 + seeded(i), r = 36 + seeded(i + 40) * 16; place((g) => scenery.mountain(id, g), Math.cos(a) * r, Math.sin(a) * r * 0.85, seeded(i) * 6, 3.4 + seeded(i + 3) * 2.4); }
    for (let i = 0; i < 6; i += 1) { const a = i / 6 * Math.PI * 2 + 0.3; place((g) => { for (const [x, s] of [[0, 1], [0.95, 0.72], [-0.9, 0.66]]) kit.ball(g, 1, '#ffffff', x, 0, 0).scale.setScalar(s); g.scale.y = 0.62; }, Math.cos(a) * 44, Math.sin(a) * 40, -a, 2.4, 14 + seeded(i + 5) * 6); }
    if (id === 'city') skyline((kind, x, z, scale) => place((g) => makeThing(kind, id, g, seeded(Math.round(x * 7 + z * 13) + 500)), x, z, 0, scale));
    else for (let i = 0; i < 44; i += 1) {
      const sideways = i < 20, way = i % 2 ? 1 : -1;
      const x = sideways ? way * (W / 2 + 2 + seeded(i + 60) * 8) : (seeded(i + 60) - 0.5) * (W + 8), z = sideways ? (seeded(i + 80) - 0.5) * D : way * (D / 2 + (way < 0 ? 5 : 2) + seeded(i + 80) * 7);
      place((g) => scenery.plant(id, g, seeded(i + 100)), x, z, i, 1.3 + seeded(i) * 0.7);
    }
    const back = -(D / 2 + 2.3), flow = { dino: '#ff7a2f', snow: '#9fd6f7', moon: '#4c4d70', candy: '#ff9ac4', city: '#5b6275' }[id] ?? '#45b9f2';
    for (let i = 0; i < 15; i += 1) {
      const x = -W / 2 - 14 + i * 4, z = back + Math.sin(i * 1.3) * (id === 'city' ? 0 : 0.6);
      kit.box(root, 4.3, 0.06, 2.2, flow, x, -0.57, z);
      kit.pane(root, id === 'city' ? 1.3 : 0.9, 0.02, id === 'city' ? 0.14 : 0.1, '#ffffff', x + (i % 2) * 0.8, -0.53, z + (id === 'city' ? 0 : (i % 3 - 1) * 0.5));
    }
    bake(root, toy, glow);
    return root;
  }
  const paintSky = () => {
    if (!land || !dome) return;
    const look = LOOKS[land], dark = paintDome(dome, scene.fog, look, night);
    starry.visible = dark; earth.visible = Boolean(look.space); moonBall.visible = !look.space;
    dayOrNight(sun, night);
    effects.night(night);
  };
  function setLand(next) {
    if (land === next) return;
    land = next;
    if (world) { scene.remove(world); worldOwned.forEach((thing) => thing.dispose()); world.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); }); }
    world = new Group(); worldOwned = []; scene.add(world);
    const look = LOOK_FOR(land), keep = (thing) => { worldOwned.push(thing); return thing; };
    scene.fog = new Fog(look.sky[1], 90, 180);
    dome = keep(new SphereGeometry(120, 20, 12)); dome.setAttribute('color', new BufferAttribute(new Float32Array(dome.attributes.position.count * 3), 3));
    world.add(new Mesh(dome, keep(new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false }))));
    const far = new Mesh(keep(new CircleGeometry(118, 32)), grain(keep, keep(new MeshStandardMaterial({ color: look.far, roughness: 1 }))));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.62; world.add(far);
    const island = new Mesh(keep(new RoundedBoxGeometry(W + 0.9, 0.7, D + 0.9, 2, 0.3)), grain(keep, keep(new MeshStandardMaterial({ color: look.ground, roughness: 0.95 }))));
    island.position.y = -0.36; world.add(island);
    const top = new Mesh(keep(new PlaneGeometry(W, D)), grain(keep, keep(new MeshStandardMaterial({ map: keep(groundTexture(look)), roughness: 0.92 })), new Color(look.light)));
    top.rotation.x = -Math.PI / 2; top.receiveShadow = true; world.add(top);
    world.add(surroundings(land));
    for (const [cell, entry] of built) { clear(entry); built.delete(cell); }
    life.setLand(land);
    meshes.forEach((pair) => pair.forEach((mesh) => { mesh.visible = false; }));
    paintSky();
    dirtyShadows();
  }

  // ---- the squares ---------------------------------------------------------
  let board = null, sim = null;
  const built = new Map(); // square -> { key, solid, glow }
  const meshes = Array.from({ length: BLOCKS }, () => [toy, glow].map((material, lit) => { const mesh = new Mesh(undefined, material); mesh.visible = false; mesh.castShadow = !lit; mesh.receiveShadow = !lit; scene.add(mesh); return mesh; }));
  const clear = (entry) => [...entry.solid, ...entry.glow].forEach((geometry) => geometry.dispose());
  const dirtyShadows = () => { renderer.shadowMap.needsUpdate = true; };

  // Which side of the rails a station platform stands on.
  const beside = (cell) => {
    const free = sidesOf(~board.mask[cell] & 15), open = (side) => { const next = neighbour(cell, side); return next >= 0 && !board.mask[next] && !blocks(board.things[next]); };
    return [2, 1, 3, 0].find((side) => free.includes(side) && open(side)) ?? [2, 1, 3, 0].find((side) => free.includes(side)) ?? 2;
  };
  // A road joins the roads beside it, and any level crossing it leads onto.
  const roadJoins = (cell) => [0, 1, 2, 3].reduce((joins, side) => { const next = neighbour(cell, side), kind = board.things[next]; return next >= 0 && (kind === 'road' || (kind === 'crossing' && !(board.mask[next] & bit(side)))) ? joins | bit(side) : joins; }, 0);
  const keyOf = (cell) => {
    const mask = board.mask[cell], kind = board.things[cell];
    if (!mask && !kind) return '';
    const bridges = [board.over[cell], ...[0, 1, 2, 3].map((side) => board.over[neighbour(cell, side)])].join(',');
    return `${mask}|${kind ?? ''}|${kind === 'road' ? roadJoins(cell) : kind === 'station' ? beside(cell) : ''}|${bridges}`;
  };
  function buildCell(cell) {
    const mask = board.mask[cell], kind = board.things[cell], c = centre(cell), solid = [], bright = [];
    const root = new Group();
    if (kind && !['station', 'bridge', 'tunnel', 'crossing'].includes(kind)) {
      const g = new Group();
      makeThing(kind, land, g, seeded(cell + 3), { joins: roadJoins(cell), rails: Boolean(mask) });
      g.position.set(c.x, 0, c.z);
      root.add(g);
    }
    if (mask) for (const [a, b] of legsOf(mask)) {
      const part = partOf(cell, a, b, kind === 'bridge', board);
      solid.push(buildRails(part, { id: land }, toy).geometry);
      // The tunnel is tall enough for a driver to see along it.
      if (kind === 'tunnel') solid.push(buildTunnel(part, { id: land }, toy).geometry.scale(1, 1.2, 1));
      if (part.raised) {
        const raised = buildRaised(kit, part, toy, board.over[cell] !== undefined);
        solid.push(...raised.geometry);
        root.add(raised.posts);
      }
      if (b === null) {
        // A buffer stands just past the middle.
        const g = new Group(), side = SIDES[a];
        for (const z of [-0.3, 0.3]) kit.box(g, 0.12, 0.42, 0.12, '#39425f', 0, 0.22, z);
        kit.box(g, 0.16, 0.2, 0.86, '#e5483f', 0, 0.42, 0);
        for (const z of [-0.22, 0.22]) kit.ball(g, 0.09, '#ffd54a', 0.08, 0.42, z);
        g.position.set(c.x - side.x * 0.36, 0, c.z - side.z * 0.36);
        g.rotation.y = Math.atan2(-side.z, side.x);
        root.add(g);
      }
    }
    if (board.over[cell] !== undefined) { const g = new Group(); pillars(kit, g, cell); root.add(g); }
    if (kind === 'crossing') { const g = makeThing(kind, land, new Group(), 0); g.position.set(c.x, 0, c.z); g.rotation.y = mask & 2 ? 0 : Math.PI / 2; root.add(g); }
    if (kind === 'bridge') { const g = new Group(); kit.drum(g, 0.98, 0.98, 0.04, LOOKS[land].water, 0, 0.02, 0); g.position.set(c.x, 0, c.z); root.add(g); }
    if (kind === 'station') {
      const g = new Group(), side = SIDES[beside(cell)];
      makeThing('station', land, g, seeded(cell + 9), { empty: true });
      g.position.set(c.x + side.x * 0.9, 0, c.z + side.z * 0.9);
      g.rotation.y = Math.atan2(side.x, side.z);
      root.add(g);
    }
    if (root.children.length) {
      bake(root, toy, glow);
      for (const mesh of [...root.children]) if (mesh.isMesh) (mesh.material === glow ? bright : solid).push(mesh.geometry);
    }
    return { solid, glow: bright };
  }
  function rebuild() {
    const dirty = new Set();
    for (let cell = 0; cell < SIZE; cell += 1) {
      const key = keyOf(cell), old = built.get(cell);
      if ((old?.key ?? '') === key) continue;
      dirty.add(blockOf(cell));
      if (old) { clear(old); built.delete(cell); }
      if (key) built.set(cell, { key, ...buildCell(cell) });
    }
    for (const block of dirty) {
      const here = [...built].filter(([cell]) => blockOf(cell) === block);
      meshes[block].forEach((mesh, lit) => {
        const parts = here.flatMap(([, entry]) => (lit ? entry.glow : entry.solid));
        mesh.geometry?.dispose();
        mesh.visible = parts.length > 0;
        if (parts.length) mesh.geometry = mergeGeometries(parts);
      });
    }
    if (dirty.size) dirtyShadows();
    drawPoints();
  }

  // ---- points: a disc and an arrow on each --------------------------------
  const arrowGeometry = own(arrowShape()), discGeometry = own(new CircleGeometry(0.55, 20)).rotateX(-Math.PI / 2);
  const arrows = new InstancedMesh(arrowGeometry, own(new MeshBasicMaterial({ color: '#0f8f45' })), SIZE), discs = new InstancedMesh(discGeometry, own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false })), SIZE);
  arrows.frustumCulled = discs.frustumCulled = false; arrows.count = discs.count = 0; scene.add(discs, arrows);
  const m4 = new Matrix4(), q4 = new Quaternion(), up = new Vector3(0, 1, 0), spot = new Vector3(), size = new Vector3();
  function drawPoints() {
    let n = 0;
    for (let cell = 0; cell < SIZE && board; cell += 1) {
      const points = pointsAt(board.mask[cell]);
      if (!points || board.things[cell] === 'tunnel') continue;
      const c = centre(cell), side = SIDES[sim?.way[cell] ? points.branch : points.through[0]], high = riseAt(board, cell, ...points.through, 0.5, CELL);
      m4.compose(spot.set(c.x, high + 0.26, c.z), q4.identity(), size.set(1, 1, 1)); discs.setMatrixAt(n, m4);
      m4.compose(spot.set(c.x + side.x * 0.08, high + 0.36, c.z + side.z * 0.08), q4.setFromAxisAngle(up, Math.atan2(-side.z, side.x)), size.set(1.15, 1.4, 1.15)); arrows.setMatrixAt(n, m4);
      n += 1;
    }
    arrows.count = discs.count = n;
    arrows.instanceMatrix.needsUpdate = discs.instanceMatrix.needsUpdate = true;
  }

  // ---- trains ----------------------------------------------------------------
  const fleet = new Map(); // colour -> { cars, vehicles }
  const toyTrain = (colour, cars) => {
    const look = TRAIN_LOOKS[colour];
    const vehicles = [buildEngine(kit, look), ...Array.from({ length: cars }, (_, i) => buildCar(kit, look.cars[i % look.cars.length], CAR_TINT[colour]))];
    for (const group of vehicles) {
      group.userData.wheels = [];
      bake(group, toy, glow);
      group.traverse((n) => { n.castShadow = false; });
      group.scale.setScalar(BIG);
    }
    return vehicles;
  };
  const shed = (entry) => entry.vehicles.forEach((group) => { group.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); }); scene.remove(group); });
  const shadowShape = own(new CircleGeometry(0.62, 18)).rotateX(-Math.PI / 2);
  const shadows = new InstancedMesh(shadowShape, own(new MeshBasicMaterial({ color: '#10233f', transparent: true, opacity: 0.22, depthWrite: false })), MAX_TRAINS * 3);
  shadows.frustumCulled = false; shadows.count = 0; scene.add(shadows);
  const ring = new Mesh(own(new RingGeometry(0.9, 1.15, 28)).rotateX(-Math.PI / 2), own(new MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.9, depthWrite: false })));
  ring.visible = false; scene.add(ring);
  let follow = 0, chosen = null, going = false, dark = false;
  const smoke = [0, 0, 0, 0];
  function seatTrains(dt) {
    for (const [colour, entry] of fleet) if (!sim.trains.some((train) => train.colour === colour && train.cars === entry.cars)) { shed(entry); fleet.delete(colour); }
    let n = 0;
    for (const train of sim.trains) {
      let entry = fleet.get(train.colour);
      if (!entry) { entry = { cars: train.cars, vehicles: toyTrain(train.colour, train.cars) }; entry.vehicles.forEach((group) => scene.add(group)); fleet.set(train.colour, entry); }
      entry.vehicles.forEach((group, i) => {
        const s = train.s - 0.66 - i * CAR_GAP, a = at(board, train, s + 0.36), b = at(board, train, s - 0.36);
        let dx = a.x - b.x, dz = a.z - b.z;
        if (Math.hypot(dx, dz) < 0.05) { const p = at(board, train, s); dx = p.dx; dz = p.dz; }
        group.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + RAIL_TOP, (a.z + b.z) / 2);
        group.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(a.y - b.y, Math.hypot(dx, dz) || 1), 'YXZ');
        m4.compose(spot.set(group.position.x, 0.2 + (a.y + b.y) / 2, group.position.z), q4.identity(), size.set(1, 1, 1));
        shadows.setMatrixAt(n, m4); n += 1;
      });
      smoke[train.colour] += train.v * dt;
      if (smoke[train.colour] > 1.3) {
        smoke[train.colour] = 0;
        const engine = entry.vehicles[0], chimney = engine.userData.chimney;
        engine.updateMatrixWorld();
        effects.puff(engine.localToWorld(new Vector3(chimney.x, chimney.y, 0)), 0.9);
        onChuff?.(train.colour);
      }
    }
    shadows.count = n; shadows.instanceMatrix.needsUpdate = true;
    const picked = chosen === null ? null : fleet.get(chosen);
    ring.visible = Boolean(picked);
    ring.visible &&= view.view !== 'cab';
    if (picked) ring.position.set(picked.vehicles[0].position.x, picked.vehicles[0].position.y + 0.07, picked.vehicles[0].position.z);
    const lead = night ? (fleet.get(follow) ?? [...fleet.values()][0])?.vehicles[0] : null;
    beams.beam.visible = Boolean(lead);
    if (lead) { beams.beam.position.copy(lead.position); beams.beam.quaternion.copy(lead.quaternion); }
    beams.spotLight.intensity = night ? 46 : 0;
  }

  // ---- where riders sit --------------------------------------------------
  const lead = () => fleet.get(follow) ?? [...fleet.values()][0] ?? null;
  // The top of each kind of carriage, where its two riders perch.
  const TOP = { coach: 1.13, logs: 0.94, icecream: 0.92, treasure: 0.86, tanker: 1.02, garden: 0.78 };
  const seat = new Vector3();
  function seatOf(person) {
    const entry = fleet.get(person.train);
    if (!entry) return null;
    const car = entry.cars ? 1 + Math.floor(person.seat / 2) : 0, vehicle = entry.vehicles[car];
    if (!vehicle || (!entry.cars && view.view === 'cab' && entry === lead())) return null;
    vehicle.updateMatrixWorld();
    vehicle.localToWorld(seat.set(car ? (person.seat % 2 ? -0.27 : 0.27) : -0.36, car ? TOP[TRAIN_LOOKS[person.train].cars[(car - 1) % 2]] : 1.07, 0));
    // Ducking: nobody pokes up through a tunnel or a bridge deck.
    const cell = cellAt(seat.x, seat.z);
    if (cell >= 0 && (board.things[cell] === 'tunnel' || (board.over[cell] !== undefined && vehicle.position.y < 1))) return null;
    return { x: seat.x, y: seat.y, z: seat.z, yaw: vehicle.rotation.y };
  }
  let width = 1, height = 1;
  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    width = Math.max(1, box.width); height = Math.max(1, box.height);
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
    camera.aspect = width / height;
    view.resized(); dirtyShadows();
  }

  // ---- touch ---------------------------------------------------------------
  const ray = new Raycaster(), floor = new Plane(new Vector3(0, 1, 0), 0), mark = new Vector2(), hit = new Vector3();
  let finger = null, last = -1, was = null, start = null;
  const under = (event, lift = 0) => {
    const box = canvas.getBoundingClientRect();
    mark.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    ray.setFromCamera(mark, camera);
    floor.constant = -lift;
    return ray.ray.intersectPlane(floor, hit) ? { x: hit.x, z: hit.z } : null;
  };
  const down = (event) => {
    if (finger !== null) return;
    const point = under(event);
    if (!point || !board) return;
    finger = event.pointerId;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* the pointer already left */ }
    was = point; last = cellAt(point.x, point.z); start = { x: event.clientX, y: event.clientY, far: false };
    const high = under(event, 1), upper = high ? cellAt(high.x, high.z) : -1, rail = under(event, 0.55);
    const train = rail ? trainOn(board, sim, rail.x, rail.z, 0.85) : null;
    // A finger on somebody waiting is for them, not for the board.
    const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    let person = null, close = 32;
    for (const one of people) {
      if (one.state !== 'wait' && one.state !== 'wave') continue;
      const spot = project(one), far = Math.hypot(spot.x - x, spot.y - y);
      if (far < close) { close = far; person = one.id; }
    }
    onDown?.({ cell: last, upper: upper >= 0 && board.things[upper] ? upper : -1, train: train?.colour ?? null, person, driving: view.view === 'cab' });
  };
  const move = (event) => {
    if (finger !== event.pointerId || view.view === 'cab') return;
    if (!start.far && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 14) start.far = true;
    const cells = [], events = event.getCoalescedEvents?.() ?? [];
    for (const e of events.length ? events : [event]) {
      const point = under(e);
      if (!point) continue;
      const passed = trace(last, was, point);
      was = point;
      if (passed.length) { cells.push(...passed); last = passed[passed.length - 1]; }
    }
    if (cells.length) onCells?.(cells);
  };
  const end = (event) => { if (finger !== event.pointerId) return; finger = null; onUp?.({ tap: !start.far && event.type === 'pointerup' }); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  // ---- every frame ---------------------------------------------------------
  let raf = 0, before = performance.now(), slow = 0, frames = 0, ratio = sharpness(2), alive = true, count = 0;
  const project = (point) => { hit.set(point.x, point.y ?? 0, point.z).project(camera); return { x: (hit.x + 1) / 2 * width, y: (1 - hit.y) / 2 * height }; };
  // Read by the tests: where everything is, in the world and on the screen.
  function note() {
    const round = (v) => Math.round(v * 100) / 100;
    canvas.dataset.trains = JSON.stringify([...fleet].map(([colour, entry]) => ({ colour, at: entry.vehicles.map(({ position }) => [round(position.x), round(position.z)]), screen: entry.vehicles.map(({ position }) => Object.values(project({ x: position.x, y: 0.5, z: position.z })).map(Math.round)) })));
    canvas.dataset.cells = JSON.stringify(Array.from({ length: SIZE }, (_, cell) => Object.values(project(centre(cell))).map(Math.round)));
    canvas.dataset.people = JSON.stringify(people.map((one) => ({ id: one.id, state: one.state, screen: Object.values(project(one)).map(Math.round) })));
    canvas.dataset.crossings = JSON.stringify([...life.crossings].map(([cell, one]) => ({ cell: Number(cell), shut: one.shut, arm: round(one.arm), p: round(one.p) })));
    canvas.dataset.draws = `${renderer.info.render.calls} ${renderer.info.render.triangles}`;
  }
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const gap = now - before, dt = Math.min(0.05, gap / 1000); before = now;
    if (!land || !board) return;
    const happened = tick(board, sim, dt, going);
    happened.off = 0; happened.on = 0;
    // A game which looks after its own passengers takes over here.
    if (riders) riders({ crowd, board, sim, dt, happened });
    else if (crowd) {
      stepCrowd(crowd, board, sim, dt);
      for (const colour of happened.stopped) {
        const train = sim.trains.find((one) => one.colour === colour), did = arrive(crowd, board, train, train.halted);
        happened.off += did.off; happened.on += did.on;
      }
    }
    if (happened.toot.length || happened.stopped.length) onEvents?.(happened);
    seatTrains(dt);
    effects.step(dt);
    drawPoints();
    const engine = lead()?.vehicles[0];
    // Look a little way round a bend, to where the front of the train is going.
    const train = view.view === 'cab' && (sim.trains.find((one) => one.colour === follow) ?? sim.trains[0]);
    const nose = train && at(board, train, train.s);
    const cut = view.move(dt, engine, nose && Math.atan2(engine.position.z - nose.z, nose.x - engine.position.x));
    // The driver looks out of the engine, so is not shown it.
    for (const entry of fleet.values()) entry.vehicles[0].visible = !(view.view === 'cab' && !reduced && entry.vehicles[0] === engine);
    const inside = view.view === 'cab' && engine && board.things[cellAt(engine.position.x, engine.position.z)] === 'tunnel' ? 'tunnel' : '';
    if (cut || inside !== dark) { dark = inside; onDark?.(cut ? 'cut' : inside); if (cut) dark = 'cut'; }
    people = life.step(dt, { board, sim, signs, crowd, beside, seatOf, camera, reduced, cards: view.view === 'cab' && !reduced ? 0.6 : 1 });
    renderer.render(scene, camera);
    onFrame?.(project);
    count += 1;
    if (count % 6 === 0) note();
    if (gap < 500) { frames += 1; slow += gap; }
    if (frames >= 50) {
      // An older tablet gets a lighter picture instead of a slow one.
      if (slow / frames > 34 && (ratio > 1 || renderer.shadowMap.enabled)) { if (ratio > 1) ratio = Math.max(1, ratio - 0.5); else { renderer.shadowMap.enabled = false; sun.castShadow = false; } resize(); }
      canvas.dataset.pace = `${Math.round(slow / frames)}ms`; frames = 0; slow = 0;
    }
  }
  const watcher = new ResizeObserver(resize); watcher.observe(canvas.parentElement);
  const lost = (event) => { event.preventDefault(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  raf = requestAnimationFrame(frame);

  // A small picture of a thing or a train, for the shelf.
  function picture(kind, raw = false) {
    const group = new Group(), scratch = [];
    let engine = null;
    if (typeof kind === 'number') { engine = buildEngine(kit, TRAIN_LOOKS[kind]); group.add(engine); }
    else if (kind.startsWith('figure-')) { const g = new Group(); FIGURES[Number(kind.slice(7))](kit, g); g.scale.setScalar(2); group.add(g); }
    else {
      const rails = ['bridge', 'tunnel', 'station', 'crossing'].includes(kind);
      if (rails) { const part = partOf(0, 3, 1, kind === 'bridge'), c = centre(0); for (const mesh of [buildRails(part, { id: land }, toy), ...(kind === 'tunnel' ? [buildTunnel(part, { id: land }, toy)] : [])]) { mesh.position.set(-c.x, 0, -c.z); scratch.push(mesh.geometry); group.add(mesh); } }
      if (kind === 'bridge') kit.drum(group, 1.05, 1.05, 0.04, LOOKS[land].water, 0, 0.02, 0);
      else if (kind === 'station') { const g = makeThing('station', land, new Group(), 0.1); g.position.z = 0.9; group.add(g); }
      else if (kind !== 'tunnel') group.add(makeThing(kind, land, new Group(), 0.37));
      if (kind === 'tunnel') group.rotation.y = 0.9;
    }
    // The pictures on signs are drawn close up, to be seen when small.
    // A passenger's portrait is taken close up.
    const frame = engine ? {} : String(kind).startsWith('figure-') ? { focus: [0, 0.74, 3.7], lift: 0.16, side: 0.22 } : { focus: [0, raw ? 0.8 : 0.7, raw ? 5.2 : 7.4], lift: 0.62, side: 0.3 };
    const url = snapToy(renderer, group, { ratio, width, height, raw, ...frame });
    scratch.forEach((geometry) => geometry.dispose());
    dirtyShadows();
    return url;
  }

  return {
    setLand, picture, project,
    setBoard: (next, trains, newSigns = {}, newCrowd = null) => { board = next; sim = trains; signs = newSigns; crowd = newCrowd; rebuild(); },
    setGoing: (on) => { going = on; },
    setNight: (on) => { night = on; paintSky(); dirtyShadows(); },
    setView: (next) => { view.set(next); life.hideBehind(next === 'cab'); },
    setFollow: (colour) => { follow = colour; },
    focus: (cells) => view.focus(cells),
    choose: (colour) => { chosen = colour; },
    sparkle: (cell, many = 18) => { const c = centre(cell); effects.sparkle(c.x, 0.7, c.z, many, 1.4); },
    toot: (colour) => { const engine = fleet.get(colour)?.vehicles[0]; if (engine) for (let i = 0; i < 3; i += 1) setTimeout(() => alive && effects.puff(engine.localToWorld(new Vector3(engine.userData.chimney.x, engine.userData.chimney.y + 0.1, 0)), 1.4), i * 130); },
    dispose() {
      alive = false; cancelAnimationFrame(raf); watcher.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', end); canvas.removeEventListener('pointercancel', end); canvas.removeEventListener('webglcontextlost', lost);
      for (const [, entry] of built) clear(entry);
      for (const [, entry] of fleet) shed(entry);
      life.dispose();
      scene.traverse((n) => { n.geometry?.dispose(); });
      worldOwned.forEach((thing) => thing.dispose()); owned.forEach((thing) => thing.dispose()); kit.dispose(); renderer.dispose();
    },
  };
}
