import {
  AdditiveBlending, AmbientLight, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Plane,
  PlaneGeometry, Points, PointsMaterial, Quaternion, Raycaster, Scene, SphereGeometry, SpotLight, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { ground as grain } from '../../../shared/texture.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CAR_GAP, CELL, COLS, ROWS, cellAt, centre, piece, pieceFrom } from './track.js';
import { ahead, extend, network, placeOn, startRoute, stationsAfter, stopsOn, trim, turnOf } from './network.js';
import { bake, buildCar, buildEngine, buildRails, buildTunnel, makeKit, RAIL_TOP, starShape, unbake } from './trainModels.js';
import { alight, board, canBoard, newTrip, PETS, refill } from './trips.js';
import { trainSpeed } from './trainStore.js';

import { sharpness } from '../../../shared/graphics.js';
import { dayOrNight, frameView, lightScene, LOOKS, groundTexture, makeBeam, makeEffects, makeNight, makeScenery, makeShop, makeSignals, makeStations, snapToy, paintDome, seeded } from './trainScenery.js';
import { STOP_COLOURS } from './trainScenery.js';
export { STOP_COLOURS };
const W = COLS * CELL, D = ROWS * CELL, SPEEDS = { slow: 1.75, fast: 3.3 };
const lerp = (a, b, t) => a + (b - a) * t;
const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export function createTrainWorld(canvas, { big, reduced = false, onCell, onRelease, onStop, onJunction, onBoard, onAlight, onLeave, onChuff, onFrame, onLost }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const owned = [], own = (thing) => { owned.push(thing); return thing; };
  const kit = makeKit(), toy = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.04 }));
  const glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const stone = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: 2 }));
  const camera = new PerspectiveCamera(38, 1, 0.1, 160), eye = new Vector3(0, 12, 12), look = new Vector3();
  const land3d = new Scene(), shop = new Scene();
  const petTexture = {};
  const loader = new TextureLoader();
  for (const pet of PETS) { petTexture[pet] = own(loader.load(`/art/rescue-animals-v2/animal-${pet}.webp`)); petTexture[pet].colorSpace = SRGBColorSpace; }

  const suns = [lightScene(land3d), lightScene(shop)];

  // ---- the board -------------------------------------------------------
  let land = null, scenery = null, sceneryOwned = [], deco = new Map(), hills = new Map(), starMeshes = [], railsRoot = new Group(), rails = new Map();
  land3d.add(railsRoot);
  const stopsRoot = new Group();
  land3d.add(stopsRoot);
  const tooth = (list) => list.forEach((thing) => thing.dispose());


  const { plant, mountain, landmark } = makeScenery(kit);
  const { starry, moonBall, earth, haloMap } = makeNight(own);
  land3d.add(starry);
  const stations = makeStations(kit, own, toy, haloMap), { ticketPaint } = stations;
  function setLand(next) {
    if (land === next) return;
    land = next;
    if (scenery) { scenery.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); }); land3d.remove(scenery); tooth(sceneryOwned); }
    for (const [, entry] of rails) drop(entry);
    rails = new Map();
    dotPaint.color.set(LOOKS[land.id].dot ?? '#ffffff');
    const look3 = LOOKS[land.id], keep = (thing) => { sceneryOwned.push(thing); return thing; };
    scenery = new Group(); sceneryOwned = []; deco = new Map(); hills = new Map(); starMeshes = [];
    land3d.add(scenery);
    land3d.fog = new Fog(look3.sky[1], 34, 92);
    // Two squares side by side make room for a landmark.
    // Sky dome, far ground, island and the painted squares.
    dome = keep(new SphereGeometry(120, 24, 16)); dome.setAttribute('color', new BufferAttribute(new Float32Array(dome.attributes.position.count * 3), 3));
    scenery.add(new Mesh(dome, keep(new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false }))));
    const far = new Mesh(keep(new CircleGeometry(118, 40)), grain(keep, keep(new MeshStandardMaterial({ color: look3.far, roughness: 1 }))));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.62; far.receiveShadow = true; scenery.add(far);
    const island = new Mesh(keep(new RoundedBoxGeometry(W + 1.1, 0.7, D + 1.1, 4, 0.3)), grain(keep, keep(new MeshStandardMaterial({ color: look3.ground, roughness: 0.95 }))));
    island.position.y = -0.36; island.receiveShadow = true; scenery.add(island);
    const top3 = new Mesh(keep(new PlaneGeometry(W, D)), grain(keep, keep(new MeshStandardMaterial({ map: keep(groundTexture(look3, land)), roughness: 0.92 })), new Color(look3.light)));
    top3.rotation.x = -Math.PI / 2; top3.receiveShadow = true; scenery.add(top3);
    const place = (make, x, z, turn = 0, scale = 1, y = 0) => { const g = new Group(); make(g); bake(g, toy, glow); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(scale); scenery.add(g); return g; };
    // Far away hills and clouds make the world feel wide from the cab.
    for (let i = 0; i < 16; i += 1) { const a = i / 16 * Math.PI * 2 + seeded(i), r = 24 + seeded(i + 40) * 16; place((g) => (i % 3 ? plant(land.id, g, seeded(i + 9)) : mountain(land.id, g)), Math.cos(a) * r, Math.sin(a) * r * 0.9, seeded(i) * 6, i % 3 ? 2.4 : 3.6 + seeded(i + 3) * 2, -0.62); }
    for (let i = 0; i < 7; i += 1) { const a = i / 7 * Math.PI * 2 + 0.3; place((g) => { for (const [x, s] of [[0, 1], [0.95, 0.72], [-0.9, 0.66]]) kit.ball(g, 1, '#ffffff', x, 0, 0).scale.setScalar(s); g.scale.y = 0.62; }, Math.cos(a) * 34, Math.sin(a) * 32, -a, 2.1 + seeded(i) * 1.4, 12 + seeded(i + 5) * 6); }
    for (const cell of land.hills) { const c = centre(cell); hills.set(cell, place((g) => mountain(land.id, g), c.x, c.z, seeded(cell) * 0.6)); }
    if (land.blocked.length) { const mid = land.blocked.map(centre).reduce((s, c) => ({ x: s.x + c.x / land.blocked.length, z: s.z + c.z / land.blocked.length }), { x: 0, z: 0 }); const mark = place((g) => landmark(land.id, g), mid.x, mid.z, land.id === 'dino' ? 0.25 : land.blocked.length > 1 ? 0 : 0.5); mark.userData.tall = land.blocked.length > 1 ? 2.2 : 1.5; deco.set('mark', mark); }
    for (let cell = 0; cell < COLS * ROWS; cell += 1) {
      if (land.water.includes(cell) || land.hills.includes(cell) || land.blocked.includes(cell) || land.stars.includes(cell) || cell === land.guide[0] || seeded(cell + land.id.length * 31) < 0.42) continue;
      const c = centre(cell), s = seeded(cell + 5);
      deco.set(cell, place((g) => plant(land.id, g, s), c.x + (seeded(cell + 1) - 0.5) * 0.7, c.z + (seeded(cell + 2) - 0.5) * 0.7, s * 6, 0.85 + s * 0.35));
    }
    // Woods outside the board, thicker where a tall phone screen shows them.
    for (let i = 0; i < 26; i += 1) { const end = i < 14, sideways = i % 2 ? 1 : -1, x = end ? sideways * (10 + seeded(i + 60) * 8) : (seeded(i + 60) - 0.5) * 22, z = end ? (seeded(i + 80) - 0.5) * 15 : sideways * (7.8 + seeded(i + 80) * 6); deco.set(`wood${i}`, place((g) => plant(land.id, g, seeded(i + 100)), x, z, i, 1.1 + seeded(i) * 0.7, -0.62)); }
    paintSky();
    const starGeometry = keep(starShape()), gold = keep(new MeshStandardMaterial({ color: '#ffd23c', emissive: '#ff9d00', emissiveIntensity: 0.35, roughness: 0.3 }));
    starMeshes = land.stars.map((cell) => { const mesh = new Mesh(starGeometry, gold), c = centre(cell); mesh.position.set(c.x, 0.62, c.z); mesh.castShadow = true; mesh.userData.cell = cell; scenery.add(mesh); return mesh; });
  }

  const { beam, spotLight, ray3 } = makeBeam(own);
  land3d.add(beam);
  let night = false, dome = null;
  function paintSky() {
    if (!land || !dome) return;
    const dark = paintDome(dome, land3d.fog, LOOKS[land.id], night);
    starry.visible = Boolean(dark); earth.visible = Boolean(LOOKS[land.id].space); moonBall.visible = !LOOKS[land.id].space;
    dayOrNight(suns[0], night);
    spotLight.intensity = night ? 46 : 0; beam.visible = night;
    Object.values(petPaint).forEach((paint) => paint.color.set(night ? '#c3cbee' : '#ffffff'));
    effects.night(night);
    stopsRoot.traverse((n) => { if (n.userData.night) n.visible = night; });
  }

  // ---- rails -----------------------------------------------------------
  let path = [], closed = false, branches = [], net = null, on = [], stops = [], showGuide = false;
  const laid = (cell) => path.includes(cell) || branches.some((branch) => branch.includes(cell)) || draft.includes(cell);
  let draft = [];
  const drop = (entry) => { entry.group.traverse((n) => n.geometry?.dispose()); railsRoot.remove(entry.group); };
  const dotShape = own(new CircleGeometry(0.17, 18)), dotPaint = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false }));
  const dots = new InstancedMesh(dotShape, dotPaint, COLS * ROWS * 2);
  dots.count = 0; dots.frustumCulled = false; land3d.add(dots);
  const beacon = new Mesh(own(new TorusGeometry(0.62, 0.09, 10, 34)), own(new MeshBasicMaterial({ color: '#ff4f9a', transparent: true })));
  beacon.rotation.x = -Math.PI / 2; land3d.add(beacon);
  const goal = beacon.clone(); goal.material = own(new MeshBasicMaterial({ color: '#ffe14a', transparent: true })); land3d.add(goal);

  function setTrack(track, { quiet = false, pulling = [] } = {}) {
    const same = track.path === path && track.branches === branches;
    path = track.path; closed = track.closed; branches = track.branches ?? []; draft = pulling;
    net = closed ? network({ path, branches }, land) : null;
    if (!same) on = branches.map(() => false);
    const parts = net ? [...net.pieces.values()] : path.map((_, i) => piece(path, i, closed, land));
    if (net && draft.length > 1) draft.forEach((cell, i) => parts.push(pieceFrom(cell, i ? draft[i - 1] : path[(path.indexOf(cell) - 1 + path.length) % path.length], draft[i + 1] ?? null, land)));
    const seen = new Map(), now = performance.now();
    let fresh = 0;
    parts.forEach((part) => {
      const key = part.key, before = rails.get(key);
      if (before) { seen.set(key, before); rails.delete(key); return; }
      if (seen.has(key)) return;
      const group = new Group();
      group.add(buildRails(part, land, toy));
      if (part.hill) group.add(buildTunnel(part, land, stone));
      group.children.forEach((mesh) => { const c = centre(part.cell); mesh.position.set(-c.x, 0, -c.z); });
      if (part.hill) for (const k of [3, 7]) { const top = new Group(), c = centre(part.cell), p = part.points[k]; plant(land.id, top, seeded(part.cell + k)); bake(top, toy, glow); top.scale.setScalar(k === 3 ? 0.5 : 0.7); top.position.set(p.x - c.x, 1.8, p.z - c.z); group.add(top); }
      const c = centre(part.cell); group.position.set(c.x, 0, c.z);
      // A piece that only changed shape does not need to drop in again.
      const known = [...rails.keys(), ...seen.keys()].some((old) => old.startsWith(`${part.cell}:`));
      railsRoot.add(group);
      seen.set(key, { group, born: quiet || known || reduced ? 0 : now + fresh * 45 });
      if (!known) fresh += 1;
    });
    for (const [, entry] of rails) drop(entry);
    rails = seen;
    for (const [cell, mesh] of deco) if (cell !== 'mark') mesh.userData.off = laid(cell);
    for (const [cell, mesh] of hills) mesh.visible = !laid(cell);
    starMeshes.forEach((mesh) => { const got = laid(mesh.userData.cell); if (got && !mesh.userData.got && !quiet) sparkle(mesh.position.x, 0.8, mesh.position.z, 14); mesh.userData.got = got; });
    const m = new Matrix4(), flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2), one = new Vector3(1, 1, 1), at = new Vector3();
    let n = 0;
    if (showGuide && !closed) for (let i = 0; i < land.guide.length; i += 1) {
      if (path.includes(land.guide[i])) continue;
      const part = piece(land.guide, i, true, land);
      for (const k of [2, 7]) { const p = part.points[k]; m.compose(at.set(p.x, 0.05, p.z), flat, one); dots.setMatrixAt(n, m); n += 1; }
    }
    dots.count = n; dots.instanceMatrix.needsUpdate = true;
    if (!same) { makeStops(); makePoints(); }
  }

  function makeStops() {
    stopsRoot.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); });
    stopsRoot.clear();
    stops = net ? stopsOn(net, big ? 3 : 2) : [];
    for (const stop of stops) {
      const group = stations.build(stop.index, night);
      group.position.set(stop.x + stop.nx * 0.93, 0, stop.z + stop.nz * 0.93);
      group.rotation.y = Math.atan2(stop.nx, stop.nz);
      stopsRoot.add(group);
      for (const [cell, mesh] of deco) if (cell !== 'mark' && Math.hypot(mesh.position.x - group.position.x, mesh.position.z - group.position.z) < 1.15) mesh.userData.off = true;
      stop.group = group;
    }
  }

  // ---- points and signals ----------------------------------------------
  const pointsRoot = new Group(); land3d.add(pointsRoot);
  const signalFor = makeSignals(kit, own, toy, glow);
  let signals = [];
  function makePoints() {
    pointsRoot.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); });
    pointsRoot.clear();
    signals = (net?.points ?? []).map(({ k, from }) => signalFor(pointsRoot, k, net.pieces.get(`m${from}`), net.pieces.get(`a${k}`)));
    signals.forEach(({ k }) => throwPoints(k, on[k]));
  }
  function throwPoints(k, way) {
    const signal = signals.find((one) => one.k === k);
    if (!signal) return;
    on[k] = way;
    const p = (way ? signal.turn : signal.straight).points[8];
    signal.arrow.position.set(p.x, 0.5, p.z); signal.arrow.rotation.y = Math.atan2(-p.dz, p.dx);
    signal.light(way);
    asked = null;
  }
  let asked = null;
  // What the child needs to know to choose: which way, and which station.
  const junctionAt = (k) => { const { straight, turn } = signals.find((one) => one.k === k); return { k, on: on[k], ways: [false, true].map((way) => { const list = stationsAfter(net, stops, on, k, way); return { way, turn: turnOf(way ? turn : straight), station: list[0] ?? null, list }; }) }; };

  // ---- the train -------------------------------------------------------
  const trainRoot = new Group();
  const effects = makeEffects(own, trainRoot, reduced), { sparkle } = effects;
  function puff(size = 1) {
    if (engine) effects.puff(engine.localToWorld(new Vector3(engine.userData.chimney.x, engine.userData.chimney.y, 0)), size);
  }
  let engine = null, cars = [], engineLook = '';
  makeShop(shop, own, toy);
  function setTrain(look3, list) {
    const id = JSON.stringify(look3);
    if (id !== engineLook) {
      if (engine) { unbake(engine); trainRoot.remove(engine); }
      engine = bake(buildEngine(kit, look3), toy, glow);
      engine.userData.pop = engineLook && !reduced ? performance.now() : 0;
      engineLook = id;
      trainRoot.add(engine);
    }
    while (cars.length && (cars.length > list.length || cars[cars.length - 1].userData.id !== list[cars.length - 1])) { const gone = cars.pop(); unbake(gone); trainRoot.remove(gone); }
    list.forEach((car, i) => {
      if (cars[i]) return;
      const group = bake(buildCar(kit, car, i), toy, glow);
      group.userData.id = car;
      group.userData.slide = reduced ? 0 : performance.now();
      cars.push(group);
      trainRoot.add(group);
    });
  }
  const turnWheels = (group, moved) => group.userData.wheels.forEach((axle) => { axle.rotation.z -= moved / axle.userData.size; });
  function seat(group, s) {
    const a = placeOn(route, s + 0.36), b = placeOn(route, s - 0.36), dx = a.x - b.x, dz = a.z - b.z, flat = Math.hypot(dx, dz) || 1;
    group.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + RAIL_TOP, (a.z + b.z) / 2);
    group.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(a.y - b.y, flat), 'YXZ');
    group.scale.setScalar(1);
  }

  // ---- passengers ------------------------------------------------------
  const petSprites = new Set();
  const petPaint = Object.fromEntries(PETS.map((pet) => [pet, own(new SpriteMaterial({ map: petTexture[pet], alphaTest: 0.35, fog: false }))]));
  function makePet({ pet, to }) {
    const sprite = new Group(), body = new Sprite(petPaint[pet]);
    body.scale.setScalar(0.82); body.position.y = 0.36; sprite.add(body);
    if (big) { const ticket = new Sprite(ticketPaint[to]); ticket.scale.setScalar(0.34); ticket.position.y = 0.92; sprite.add(ticket); }
    land3d.add(sprite); petSprites.add(sprite);
    return sprite;
  }
  const forget = (sprite) => { if (!sprite) return; land3d.remove(sprite); petSprites.delete(sprite); };
  let trip = null, waiting = [], riders = [];
  const standAt = (stop, i, count) => { const along = (i - (count - 1) / 2) * 0.52, tx = stop.nz, tz = -stop.nx; return new Vector3(stop.x + stop.nx * 1.02 + tx * along, 0.2, stop.z + stop.nz * 1.02 + tz * along); };
  const seatSpot = (i) => { const car = cars[i]; return car.localToWorld(new Vector3(0, car.userData.seat - 0.05, 0)); };
  function showWaiting(k) {
    waiting[k]?.forEach(forget);
    waiting[k] = trip.waiting[k].map((rider, i, list) => { if (!rider) return null; const sprite = makePet(rider); sprite.position.copy(standAt(stops[k], i, list.length)); sprite.userData.born = performance.now(); return sprite; });
  }
  const hops = new Set();
  const hop = (sprite, to, done) => { const h = { sprite, from: sprite.position.clone(), to, t: 0, done }; hops.add(h); sprite.userData.hopping = true; };

  // ---- driving ---------------------------------------------------------
  let mode = 'track', view = 'board', s = 0, v = 0, going = false, pace = 'slow', nextStop = 0, resting = null, chuffed = 0, sinceView = 0;
  let route = null, served = -1;
  const parking = () => cars.length * CAR_GAP / 2, tail = () => cars.length * CAR_GAP + 1;
  // How far to the next platform, and which one, the way the points lie now.
  function toNext() {
    for (const { id, start } of ahead(route, net, on, s + 90)) {
      const stop = stops.find((one) => one.id === id), mark = stop && start + stop.offset;
      if (stop && mark > served + 0.05 && mark + parking() >= s - 0.01) { nextStop = stop.index; return { left: mark + parking() - s, mark }; }
    }
    return { left: 99, mark: null };
  }
  function toPoints() {
    for (const { id, start } of ahead(route, net, on, s + 9)) {
      if (start < s + 0.42 || !signals.length) continue;
      const signal = signals.find(({ k }) => id === `a${k}` || id === `m${net.points[k].from}`);
      if (signal) return { k: signal.k, gap: start - s };
    }
    return null;
  }
  function startDriving() {
    if (!net) return;
    petSprites.forEach((sprite) => land3d.remove(sprite)); petSprites.clear(); hops.clear();
    riders = cars.map(() => null); waiting = [];
    trip = newTrip(stops.length, cars.length, big);
    stops.forEach((_, k) => showWaiting(k));
    ({ route, s } = startRoute(net, stops[0].piece, 3.4, tail()));
    extend(route, net, on, s + 0.5); served = -1; asked = null;
    v = 0; going = false; resting = null; nextStop = 0;
  }
  function arrive() {
    v = 0;
    const k = nextStop;
    resting = { station: k, since: performance.now(), count: 0 };
    const { off, trip: after } = alight(trip, k);
    trip = after;
    off.forEach(({ seat: from }, i) => {
      const sprite = riders[from]; riders[from] = null;
      if (!sprite) return;
      const target = standAt(stops[k], i, off.length).add(new Vector3(stops[k].nx * 0.75, 0, stops[k].nz * 0.75));
      setTimeout(() => { if (petSprites.has(sprite)) hop(sprite, target, () => { sparkle(target.x, 0.9, target.z, 10); sprite.userData.leave = performance.now() + 1500; }); }, reduced ? 0 : 220 + i * 260);
    });
    onStop?.({ station: k, off: off.length, canBoard: canBoard(trip, k), waiting: trip.waiting[k].map((rider) => rider?.pet ?? null) });
    if (off.length) onAlight?.(off.length);
  }
  function boardPet(index) {
    if (!resting) return false;
    const done = board(trip, resting.station, index);
    if (!done) return false;
    trip = done.trip;
    const sprite = waiting[resting.station][index]; waiting[resting.station][index] = null;
    riders[done.seat] = sprite;
    hop(sprite, null, null);
    [...hops].at(-1).seat = done.seat;
    onBoard?.({ seat: done.seat, more: canBoard(trip, resting.station) });
    return true;
  }
  function leave() {
    if (!resting) { going = true; return; }
    const k = resting.station;
    resting = null; going = true; sinceView = 0;
    onLeave?.();
    const mine = trip;
    setTimeout(() => { if (mode === 'drive' && trip && mine.waiting.length === trip.waiting.length && stops[k] && !trip.waiting[k].some(Boolean)) { trip = refill(trip, k, big); showWaiting(k); } }, 2600);
  }

  // ---- camera ----------------------------------------------------------
  let width = 1, height = 1, goalEye = new Vector3(0, 12, 12), goalLook = new Vector3(), jump = true;
  const delta = new Vector3();
  const frame = (points, yaw, pitch, fill) => frameView(camera, points, yaw, pitch, goalEye, goalLook, fill);
  const boardPoints = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [new Vector3(x * (W / 2 + 0.3), 0, z * (D / 2 + 0.3)), new Vector3(x * (W / 2 - 0.6), 1.75, z * (D / 2 - 0.4))]));
  const tall = () => camera.aspect < 0.95;
  const inCab = () => mode === 'drive' && view === 'cab' && !resting;
  function aim() {
    if (mode === 'engine' || mode === 'cars') {
      const n = mode === 'cars' ? cars.length : 0, long = 0.95 + n * CAR_GAP, room = mode === 'cars' && n < maxCars ? 0.7 : 0;
      const sway = reduced || mode === 'cars' ? 0 : Math.sin(performance.now() / 1900) * 0.22;
      frame([[0.95, 0], [-long - room, 0]].flatMap(([x]) => [0, 1.5].flatMap((y) => [-0.5, 0.5].map((z) => new Vector3(x, y, z)))), (mode === 'engine' ? 0.72 : tall() ? 0.6 + n * 0.09 : 0.5) + sway, 0.3, tall() ? 0.9 : 0.78);
      return;
    }
    if (mode === 'track' || view === 'board' || !route || !engine) { frame(boardPoints, tall() ? Math.PI / 2 : 0, tall() ? 1.06 : 0.92, 0.97); return; }
    const p = engine.position, yaw = engine.rotation.y, fx = Math.cos(yaw), fz = -Math.sin(yaw);
    if (resting) {
      const stop = stops[resting.station], n = tall() ? 6.4 : 5;
      goalEye.set(stop.x + stop.nx * n + stop.nz * 0.9, tall() ? 3.1 : 2.05, stop.z + stop.nz * n - stop.nx * 0.9);
      goalLook.set(stop.x + stop.nx * 0.35, 0.86, stop.z + stop.nz * 0.35);
      return;
    }
    if (view === 'cab') { goalEye.set(p.x + fx * 0.72, p.y + 0.72, p.z + fz * 0.72); goalLook.set(p.x + fx * 4, p.y + 0.12, p.z + fz * 4); return; }
    const gap = tall() ? 5.4 : 4.4 + cars.length * 0.3;
    goalEye.set(p.x - fx * gap - fz * 1.7, p.y + (tall() ? 3.1 : 2.35), p.z - fz * gap + fx * 1.7);
    goalLook.set(p.x + fx * 1.6, p.y + (tall() ? 0.5 : 0.85), p.z + fz * 1.6);
  }
  let maxCars = 3;
  const inTheWay = (mesh) => {
    if (view === 'board' || mode !== 'drive' || inCab()) return false;
    // Hide trees that stand between the camera and what it looks at.
    delta.copy(look).sub(eye).setY(0);
    const length = delta.length() || 1, x = mesh.position.x - eye.x, z = mesh.position.z - eye.z, t = (x * delta.x + z * delta.z) / length;
    if (t < -1.5 || t > length - 0.5) return false;
    return Math.abs(x * delta.z - z * delta.x) / length < (mesh.userData.tall ?? 1.25) + 0.3 && t < length;
  };

  // ---- touch -----------------------------------------------------------
  const ray = new Raycaster(), ground = new Plane(new Vector3(0, 1, 0), 0), spot = new Vector2(), hit = new Vector3();
  let finger = null, lastCell = -1;
  const cellUnder = (event) => {
    const box = canvas.getBoundingClientRect();
    spot.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    ray.setFromCamera(spot, camera);
    return ray.ray.intersectPlane(ground, hit) ? cellAt(hit.x, hit.z) : -1;
  };
  const down = (event) => { if (mode !== 'track' || finger !== null) return; finger = event.pointerId; try { canvas.setPointerCapture(event.pointerId); } catch { /* the pointer already left */ } lastCell = cellUnder(event); if (lastCell >= 0) onCell?.(lastCell, true); };
  const move = (event) => {
    if (finger !== event.pointerId || mode !== 'track') return;
    for (const e of event.getCoalescedEvents?.().length ? event.getCoalescedEvents() : [event]) { const cell = cellUnder(e); if (cell >= 0 && cell !== lastCell) { lastCell = cell; onCell?.(cell, false); } }
  };
  const up = (event) => { if (finger !== event.pointerId) return; finger = null; lastCell = -1; onRelease?.(); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // ---- every frame -----------------------------------------------------
  const vehicles = () => [engine, ...cars];
  let raf = 0, before = performance.now(), slow = 0, frames = 0, ratio = sharpness(2), alive = true, shopRoll = 0;
  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    width = Math.max(1, box.width); height = Math.max(1, box.height);
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.fov = camera.aspect < 0.95 ? 46 : 38; camera.updateProjectionMatrix();
    jump = true;
  }
  const watcher = new ResizeObserver(resize); watcher.observe(canvas.parentElement);

  function update(now, dt) {
    for (const [, { group, born }] of rails) { const t = born ? (now - born) / 340 : 1; const k = t >= 1 ? 1 : t <= 0 ? 0.001 : Math.max(0.001, back(t)); group.scale.setScalar(k); group.position.y = t >= 1 ? 0 : (1 - Math.max(0, t)) * 1.1; }
    const pulse = 1 + Math.sin(now / 210) * 0.09, end = path[path.length - 1];
    beacon.visible = goal.visible = mode === 'track' && !closed;
    if (beacon.visible) { const c = centre(path.length ? end : land.guide[0]); beacon.position.set(c.x, land.water.includes(end) ? 0.5 : 0.2, c.z); beacon.scale.setScalar(pulse); goal.visible = path.length > 2; if (goal.visible) { const g = centre(path[0]); goal.position.set(g.x, 0.2, g.z); goal.scale.setScalar(2.1 - pulse); } }
    starMeshes.forEach((mesh, i) => { mesh.rotation.y = now / 900 + i; const want = mesh.userData.got ? 0 : 1; mesh.scale.setScalar(Math.max(0.001, lerp(mesh.scale.x, want, Math.min(1, dt * 9)))); mesh.visible = mesh.scale.x > 0.02 && mode === 'track'; });
    if (mode === 'engine' || mode === 'cars') {
      shopRoll = lerp(shopRoll, 0, Math.min(1, dt * 5));
      vehicles().forEach((group, i) => {
        if (!group) return;
        const slide = group.userData.slide ? Math.min(1, (now - group.userData.slide) / 520) : 1, away = i ? (1 - slide * (2 - slide)) * 7 : 0;
        const pop = i === 0 && group.userData.pop ? Math.min(1, (now - group.userData.pop) / 420) : 1;
        const was = group.position.x, bump = i && slide >= 1 && now - group.userData.slide < 760 ? Math.sin((now - group.userData.slide - 520) / 240 * Math.PI) * -0.07 : 0;
        group.position.set(-i * CAR_GAP - away + bump, RAIL_TOP + (pop < 1 ? Math.sin(pop * Math.PI) * 0.34 : 0), 0);
        group.rotation.set(0, 0, 0); group.scale.setScalar(pop < 1 ? 0.8 + 0.2 * back(pop) : 1);
        group.visible = mode === 'cars' || i === 0;
        turnWheels(group, away ? group.position.x - was : 0);
      });
    }
    if (mode === 'drive' && net && route && stops.length) {
      if (!resting) {
        const { left, mark } = toNext(), was = v, near = toPoints();
        // Slow down for the points, so there is time to choose.
        v = trainSpeed(v, going ? Math.min(SPEEDS[pace], near && near.gap < 3.4 ? 1.35 : 9) : 0, left, dt);
        const moved = Math.min(left, v * dt);
        s += moved; chuffed += moved;
        extend(route, net, on, s + 0.42); trim(route, s - tail());
        const ask = near && near.gap < (pace === 'fast' ? 8 : 6.2) && going ? near.k : null;
        if (ask !== asked) { asked = ask; onJunction?.(ask === null ? null : junctionAt(ask)); }
        vehicles().forEach((group) => turnWheels(group, moved));
        if (chuffed > 0.95) { chuffed = 0; puff(); onChuff?.(); }
        if (going && (left - moved < 0.02 || (left < 0.08 && v < 0.05 && was <= v))) { served = mark; arrive(); }
      }
      vehicles().forEach((group, i) => { group.visible = !(inCab() && i === 0); seat(group, s - i * CAR_GAP); });
      for (const h of [...hops]) {
        h.t = Math.min(1, h.t + dt / (reduced ? 0.01 : 0.62));
        const to = h.seat === undefined ? h.to : seatSpot(h.seat);
        h.sprite.position.lerpVectors(h.from, to, h.t); h.sprite.position.y += Math.sin(h.t * Math.PI) * 1.15;
        if (h.t >= 1) { hops.delete(h); h.sprite.userData.hopping = false; h.done?.(); }
      }
      riders.forEach((sprite, i) => { if (sprite && !sprite.userData.hopping) { sprite.position.copy(seatSpot(i)); sprite.position.y += Math.abs(Math.sin(now / 260 + i)) * 0.05 * Math.min(1, v); } });
      waiting.forEach((list, k) => list?.forEach((sprite, i) => { if (sprite && !sprite.userData.hopping) sprite.position.y = 0.2 + (reduced ? 0 : Math.max(0, Math.sin(now / (resting?.station === k ? 170 : 420) + i * 1.7)) * (resting?.station === k ? 0.2 : 0.07)); }));
      petSprites.forEach((sprite) => { if (sprite.userData.leave && now > sprite.userData.leave) { const k = 1 - (now - sprite.userData.leave) / 300; if (k <= 0) forget(sprite); else sprite.scale.setScalar(k); } });
      beam.position.copy(engine.position); beam.quaternion.copy(engine.quaternion); ray3.visible = !inCab();
      if (engine.userData.blink) engine.userData.blink.visible = Math.floor(now / 260) % 2 === 0;
    }
    if (mode !== 'drive') beam.visible = false; else beam.visible = night;
    signals.forEach(({ arrow }) => { arrow.position.y = 0.5 + (reduced ? 0 : Math.sin(now / 260) * 0.07); arrow.scale.setScalar(tall() ? 1.25 : 1.05); });
    effects.step(dt);
    aim();
    sinceView += dt;
    const ease = jump || reduced ? 1 : inCab() ? Math.min(1, dt * (sinceView < 0.9 ? 6 : 60)) : 1 - Math.exp(-dt * (mode === 'drive' && view !== 'board' ? 2.6 : 4.5));
    eye.lerp(goalEye, ease); look.lerp(goalLook, ease); jump = false;
    camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld();
    for (const [, mesh] of deco) mesh.visible = !mesh.userData.off && !inTheWay(mesh);
    for (const [cell, mesh] of hills) mesh.visible = !laid(cell) && !inTheWay(mesh);
  }
  function tick(now) {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gap = now - before, dt = Math.min(0.05, gap / 1000); before = now;
    if (!land) return;
    update(now, dt);
    renderer.render(mode === 'engine' || mode === 'cars' ? shop : land3d, camera);
    onFrame?.(project);
    // An older tablet gets a lighter picture instead of a slow one.
    if (gap < 500) { frames += 1; slow += gap; }
    if (frames >= 50) { if (slow / frames > 34 && (ratio > 1 || renderer.shadowMap.enabled)) { if (ratio > 1) ratio = Math.max(1, ratio - 0.5); else { renderer.shadowMap.enabled = false; suns.forEach((sun) => { sun.castShadow = false; }); } resize(); jump = false; } canvas.dataset.draws = `${renderer.info.render.calls} ${renderer.info.render.triangles} ${Math.round(slow / frames)}ms`; frames = 0; slow = 0; }
  }
  const project = (point) => { hit.set(point.x, point.y ?? 0, point.z).project(camera); return { x: (hit.x + 1) / 2 * width, y: (1 - hit.y) / 2 * height, seen: hit.z < 1 }; };
  const lost = (event) => { event.preventDefault(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);

  function setMode(next) {
    mode = next;
    const scene = next === 'engine' || next === 'cars' ? shop : land3d;
    if (trainRoot.parent !== scene) { scene.add(trainRoot); effects.move(trainRoot); scene.add(trainRoot); jump = true; }
    trainRoot.visible = next !== 'track';
    if (next !== 'drive') { petSprites.forEach((sprite) => { sprite.visible = false; }); trip = null; resting = null; route = null; going = false; v = 0; if (next !== 'track') view = 'board'; }
    vehicles().forEach((group) => { if (group) { group.userData.pop = 0; group.userData.slide = 0; } });
    pointsRoot.visible = true;
    if (next === 'drive') startDriving();
  }

  // Small pictures of the real toys for the buttons.
  function snap(kind, value) {
    const group = kind === 'car' ? buildCar(kit, value, 0) : buildEngine(kit, value.engine);
    const focus = { top: [0.12, 1.02, 1.75], wheels: [0.05, 0.28, 2.1] }[value.focus];
    return snapToy(renderer, group, { focus, ratio, width, height });
  }

  resize();
  raf = requestAnimationFrame(tick);
  return {
    setLand, setTrack, setTrain, setMode, snap, boardPet, leave, sparkle, project,
    setGuide: (on) => { showGuide = on; },
    setMax: (n) => { maxCars = n; },
    setGoing: (on) => { going = on; if (on && resting) leave(); },
    setPace: (next) => { pace = next; },
    setNight: (next) => { night = next; paintSky(); },
    throwPoints: (k, way) => { throwPoints(k, way); return junctionAt(k); },
    junctionAt, riders: () => trip?.seats.filter(Boolean).map((rider) => rider.to) ?? [],
    pointSpots: () => signals.map(({ k, cell }) => ({ k, ...project({ ...centre(cell), y: 0.3 }) })),
    setView: (next) => { view = next; sinceView = 0; },
    toot: () => { for (let i = 0; i < 3; i += 1) setTimeout(() => alive && puff(1.5), i * 130); },
    cheer: () => { const p = engine?.position ?? new Vector3(); sparkle(p.x, 1.2, p.z, 60, 1.7); },
    waitingSpots: () => (resting ? waiting[resting.station].map((sprite) => (sprite ? project({ x: sprite.position.x, y: 0.55, z: sprite.position.z }) : null)) : []),
    state: () => ({ mode, view, s, v, going, resting: resting?.station ?? null, nextStop, seats: trip?.seats.map((rider) => rider?.pet ?? null) ?? [], ratio, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() {
      alive = false; cancelAnimationFrame(raf); watcher.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('webglcontextlost', lost);
      for (const scene of [land3d, shop]) scene.traverse((n) => { n.geometry?.dispose(); });
      tooth(sceneryOwned); tooth(owned); kit.dispose(); renderer.dispose();
    },
  };
}
