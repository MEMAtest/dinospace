import {
  AmbientLight, Box3, CanvasTexture, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Quaternion, Raycaster, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bake, buildEngine, unbake } from '../train/trainModels.js';
import { COINS, NOTES, isNote } from './money.js';
import { questKit } from '../../../games/worldquest/questKit.js';
import { brightRoom, glossy } from '../../../shared/polish.js';
import { GOODS, SHELF } from './shopPlan.js';
import { buildGood } from './shopGoods.js';
import { buildGuest, makeGuest } from './shopGuests.js';
import { CASE, buildCase, buildCupboard, buildPlate, buildShutter, buildWindow, caseGood, caseSpot, viewShape } from './shopPlaces.js';
import { VIEW, VIEWS } from './shopViews.js';
import { LOOKS, PITCH, RACK, buildBag, buildDecor, buildDoor, buildFront, buildLedge, buildRack, buildShelf, buildTill, buildWagon, coinFaces, coinShape, noteFace, noteShape, counterFront, shopKit, wallPaper } from './shopModels.js';

import { createJobRoom } from './jobs/jobRoom.js';
import { calmSharpness, shadowSize } from '../../../shared/graphics.js';
const V = (x, y, z) => new Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const springy = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const WALL = -2, TRAIN = 0.5;

// Where everything stands: side by side on a wide screen, stacked on a tall one.
const LAYOUTS = {
  wide: {
    window: [V(-2.12, 2.5, WALL + 0.02), 2, 1.9], pitch: 0.13, shelf: V(1.75, 1.8, -1.05), pet: V(-2.15, 0.78, 0.2), size: 1.95, door: V(-4.35, 0, WALL + 0.12), from: V(-4.4, 0.55, -1.2), bag: V(-0.72, 1, 1.45), rack: V(0.72, 1, 1.42), till: V(3.02, 1, 1.35), tillSize: 0.86, park: 2.7,
    bubble: { x: -2.15, y: 2.78, z: 0.2 }, bunting: [V(-2.45, 4, WALL + 0.35), 0.86], plant: [V(-3.62, 1, 1.3), 0.82], fish: [V(-2.5, 4.44, -1.64), 0.6], clock: [V(-0.62, 2.45, WALL + 0.12), 0.8], balloons: [V(3.98, 1, 0.8), 1], lamps: [V(1.75, 4.1, -0.86), 1],
    see: [[-3.75, 0.86, 2.2], [3.75, 0.86, 2.2], [-3.3, 4.98, -1.2], [3.85, 4.98, -1.2]],
  },
  tall: {
    window: [V(-0.1, 1.98, WALL + 0.02), 2.9, 1.5], pitch: 0.11, shelf: V(0, 3.02, -1.05), pet: V(-1.12, 0.86, 0.2), size: 1.76, door: V(-4.35, 0, WALL + 0.12), from: V(-3.6, 0.6, -0.2), bag: V(-0.42, 1, 1.42), rack: V(0.6, 1, 1.42), till: V(1.36, 1, 1.05), tillSize: 0.74, park: 1.3,
    bubble: { x: -0.2, y: 2.24, z: 0.2 }, bunting: [V(0, 2.92, -0.8), 0.78], plant: [V(-1.68, 5.52, -1.3), 0.56], fish: [V(-0.3, 5.52, -1.3), 0.6], clock: [V(-1.02, 5.52, -1.3), 0.56], balloons: [V(1.72, 1, 0.75), 0.86], lamps: [V(0, 5.32, -0.86), 1],
    see: [[-1.72, 0.86, 2.1], [1.72, 0.86, 2.1], [-1.95, 6.22, -1.2], [1.95, 6.22, -1.2]],
  },
};

// A phone on its side has room to spare, so the till stands clear of the shelf.
LAYOUTS.flat = { ...LAYOUTS.wide, till: V(4.25, 1, 1.35), tillSize: 0.95, balloons: [V(5.7, 1, 0.8), 1], fish: [V(5.55, 1, 1.35), 0.8], see: [[-4.2, 0.86, 2.2], [5, 0.86, 2.2], ...LAYOUTS.wide.see.slice(2)] };
const besides = (layout) => layout !== LAYOUTS.tall;

export function createShopWorld(canvas, { big, reduced = false, onPoke, onFrame, onLost, onJob }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const owned = [], own = (thing) => { owned.push(thing); return thing; };
  const kit = shopKit(), living = questKit(), toy = own(glossy({}, true)), glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const faint = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, transparent: true, opacity: 0.3 }));
  const scene = new Scene(), camera = new PerspectiveCamera(34, 1, 0.1, 60);
  const air = new HemisphereLight('#ffffff', '#d9b98f', 1.45), sun = new DirectionalLight('#ffefd0', 1.75);
  scene.add(air, new AmbientLight('#ffffff', 0.12)); own(brightRoom(renderer, scene, air, 0.34));
  sun.position.set(-2.6, 6.6, 10); sun.target.position.set(0, 2, 0); sun.castShadow = true; sun.shadow.mapSize.setScalar(shadowSize(1536));
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5.5, bottom: -5, near: 1, far: 18 }); sun.shadow.normalBias = 0.025; sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);
  const made = (group) => bake(group, toy, glow);
  const drop = (group) => { if (!group) return; unbake(group); group.removeFromParent(); };

  // ---- the room ----------------------------------------------------------
  let layout = LAYOUTS.wide, shopId = null, paintId = null;
  const room = new Group(), wallShape = own(new PlaneGeometry(26, 12)), frontShape = own(new PlaneGeometry(26, 4)); scene.add(room);
  const wallPaint = own(new MeshStandardMaterial({ roughness: 0.95 })), frontPaint = own(new MeshStandardMaterial({ roughness: 0.7 }));
  const wall = new Mesh(wallShape, wallPaint), front = new Mesh(frontShape, frontPaint);
  wall.position.set(0, 4, WALL); wall.receiveShadow = true; front.position.set(0, -2.44, 2.2); front.receiveShadow = true; scene.add(wall, front);
  const slab = new Mesh(own(new RoundedBoxGeometry(26, 0.18, 1.75, 3, 0.07)), own(new MeshStandardMaterial({ roughness: 0.5 }))); slab.position.set(0, 0.91, 1.42); slab.receiveShadow = true; slab.castShadow = true; scene.add(slab);
  const parts = {}, decor = new Map(), shutters = new Map();
  // The view behind the window, and the glass in front of the counter.
  const view2d = document.createElement('canvas'); Object.assign(view2d, { width: VIEW.w, height: VIEW.h });
  const viewMap = own(new CanvasTexture(view2d)); viewMap.colorSpace = SRGBColorSpace;
  const outside = new Mesh(own(new PlaneGeometry(1, 1)), own(new MeshBasicMaterial({ map: viewMap }))); scene.add(outside);
  const glass = new Mesh(own(new PlaneGeometry(18, CASE.top - CASE.foot)), own(new MeshBasicMaterial({ map: own(streaks()), transparent: true, depthWrite: false }))); glass.position.set(0, (CASE.top + CASE.foot) / 2, CASE.front + 0.04); scene.add(glass);
  function streaks() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 0, 512, 128);
    for (const [x, w, much] of [[90, 46, 0.2], [150, 16, 0.16], [330, 60, 0.18], [410, 14, 0.14]]) { g.fillStyle = `rgba(255,255,255,${much})`; g.beginPath(); g.moveTo(x + 46, 0); g.lineTo(x + 46 + w, 0); g.lineTo(x + w - 20, 128); g.lineTo(x - 20, 128); g.fill(); }
    const map = new CanvasTexture(c); map.wrapS = RepeatWrapping; map.repeat.set(3.5, 1); map.colorSpace = SRGBColorSpace; return map;
  }
  // The window is built for the shape of the screen.
  let framed = '';
  function frameWindow() {
    const [at, w, h] = layout.window, id = `${shopId}${w}`;
    if (framed === id) return;
    framed = id; drop(parts.window); parts.window = made(buildWindow(kit, shopId, w, h)); parts.window.position.copy(at); room.add(parts.window);
    outside.geometry.dispose(); outside.geometry = viewShape(shopId, w, h); outside.position.copy(at).setZ(at.z + 0.01);
  }
  const place = (group, at, scale = 1) => { group.position.copy(at); group.scale.setScalar(scale); return group; };
  function arrange() {
    if (!parts.shelf) return;
    frameWindow(); place(parts.cupboard, V(layout.shelf.x, 0, -1.06)); parts.cupboard.visible = besides(layout);
    for (const [i, group] of shutters) group.position.copy(homeOf(i)).add(V(0, PITCH - 0.13, 0.27));
    place(parts.shelf, layout.shelf); parts.ledge.position.set(0, layout.shelf.y + PITCH * 2 + 0.1, -1); place(parts.door, layout.door); parts.door.visible = besides(layout);
    place(parts.till, layout.till, layout.tillSize); parts.till.rotation.y = -0.16; place(parts.rack, layout.rack, besides(layout) ? 1.05 : 0.86); parts.rack.visible = big; bagHome();
    for (const [id, group] of decor) { const [at, scale] = layout[id]; place(group, at, scale); group.userData.home = at; group.userData.size = scale; }
    goods.forEach((good, i) => { good.home = homeOf(i); if (!good.busy) good.group.position.copy(good.home); });
    if (guest && !guest.moving) guest.sprite.position.copy(petSpot());
    if (guest) guest.sprite.scale.setScalar(layout.size);
    train.y = layout.shelf.y + PITCH * 2 + 0.16; if (!train.going) train.x = layout.park;
    laid.forEach((coin, i) => { if (!coin.busy) coin.mesh.position.copy(rackSpot(i, laid.length).at); });
  }

  // ---- goods on the shelf --------------------------------------------------
  let goods = [];
  const goodSize = 0.92;
  const homeOf = (i) => V(layout.shelf.x + (i % 3 - 1) * PITCH, layout.shelf.y + (i < 3 ? PITCH : 0) + 0.01, layout.shelf.z - 0.28);
  const newGood = (id) => made(buildGood(kit, id));
  function addGood(i, id) {
    const group = new Group(), body = newGood(id); group.add(body); group.scale.setScalar(goodSize); room.add(group);
    goods[i] = { id, group, body, home: homeOf(i), born: 0, busy: false }; group.position.copy(goods[i].home);
    return goods[i];
  }
  // What he does not sell yet is behind a little shutter, which rolls up when it comes.
  function shut() {
    for (let i = 0; i < SHELF; i += 1) {
      const need = !goods[i] && i >= opening;
      if (need && !shutters.has(i)) { const group = made(buildShutter(kit, shopId)); shutters.set(i, group); room.add(group); } else if (!need && shutters.has(i) && !shutters.get(i).userData.up) { drop(shutters.get(i)); shutters.delete(i); }
    }
  }
  let opening = 0;
  // In the glass counter stands what he sells, and the same again further on. A tap on it is as good as one on the shelf.
  let filled = 0;
  function fillCounter() {
    const n = goods.length; if (filled === n) return;
    filled = n; for (const old of [...parts.show.children]) drop(old);
    const plates = new Map();
    for (let i = 0; i < CASE.many; i += 1) {
      const id = GOODS[shopId][caseGood(i, n)]; if (!plates.has(id)) plates.set(id, made(buildPlate(kit, shopId, id)));
      const one = plates.get(id).clone(); one.position.set(...caseSpot(i)); one.userData = { home: caseSpot(i)[1], good: id }; one.children.forEach((mesh) => { mesh.castShadow = false; }); parts.show.add(one);
    }
  }
  // A thing leaves the shelf and another one is behind it.
  function shine(names) { halo.visible = names.length > 0; goods.forEach((good) => { good.shine = names.includes(good.id); if (good.shine) halo.userData.good = good; }); }
  function fade(names) { goods.forEach((good) => good.body.children.forEach((mesh) => { mesh.material = names.includes(good.id) ? faint : mesh.userData.was ?? (mesh.userData.was = mesh.material); })); }

  // ---- things that fly -----------------------------------------------------
  const flights = new Set();
  // Things that are only passing by: when he goes to another shop they go too.
  const passing = (thing) => { thing.userData.passing = true; return thing; };
  function fly(thing, to, { time = 0.55, arc = 0.7, size = null, spin = 0, wait = 0, done } = {}) {
    for (const old of flights) if (old.thing === thing) flights.delete(old);
    flights.add({ thing, to, time: reduced ? 0.02 : time, arc: reduced ? 0 : arc, size, spin, wait: reduced ? 0 : wait, done, t: 0, from: null });
  }
  const later = new Set();
  const after = (seconds, run) => { const job = { left: seconds, run }; later.add(job); return job; };

  // ---- the bag ---------------------------------------------------------------
  let bag = null, inBag = [];
  const bagSize = () => (besides(layout) ? 1 : 0.84);
  const bagHome = () => { if (bag && !bag.userData.away) place(bag, layout.bag, bagSize()); };
  function newBag() { bag = made(buildBag(kit, shopId)); bag.userData.born = performance.now(); inBag = []; room.add(bag); bagHome(); }
  const inBagSpot = (n) => [[-0.19, 0.46, -0.04], [0.19, 0.46, -0.05], [0, 0.6, -0.1], [-0.27, 0.66, -0.13], [0.27, 0.66, -0.13]][n % 5];

  // ---- the customer --------------------------------------------------------
  let guest = null;
  const leaving = new Set(), petSpot = () => layout.pet.clone().add(V(0, layout.size / 2, 0));
  const doorSpot = () => layout.from.clone().add(V(0, layout.size / 2, 0));
  function walk(who, to, seconds, done) { who.moving = { from: who.sprite.position.clone(), to, t: 0, seconds: reduced ? 0.05 : seconds, done }; }
  function enter(pet, done, hat = null) {
    const body = makeGuest(living, pet, hat, toy, glow), sprite = body.all; sprite.scale.setScalar(layout.size); sprite.position.copy(doorSpot()); scene.add(sprite);
    guest = { pet, body, sprite, joy: 0, no: 0, going: 'in' };
    openDoor(); walk(guest, petSpot, 1.35, done);
  }
  function leave(done) {
    const who = guest; if (!who) { done?.(); return; }
    guest = null; leaving.add(who);
    const mine = passing(bag); bag = null; mine.userData.away = true; who.bag = mine; who.waits = true;
    who.joy = 1;
    fly(mine, () => who.sprite.position.clone().add(V(0.42, -layout.size / 2 + 0.12, 0.35)), { time: 0.6, arc: 0.5, size: 0.8, done: () => { who.waits = false; } });
    after(reduced ? 0.05 : 0.75, () => { newBag(); openDoor(); who.going = 'out'; walk(who, doorSpot, 1.25, () => { drop(mine); who.body.free(); leaving.delete(who); }); done?.(); });
  }

  // ---- coins ---------------------------------------------------------------
  const faces = own(coinFaces()), metal = own(new MeshStandardMaterial({ map: faces, roughness: 0.34, metalness: 0.12 })), coinShapes = Object.fromEntries([...COINS.map((value) => [value, own(coinShape(value))]), ...NOTES.map((value) => [value, own(noteShape(value))])]);
  const paper = Object.fromEntries(NOTES.map((value) => [value, own(new MeshStandardMaterial({ map: own(noteFace(value)), roughness: 0.8, side: 2 }))])), skin = (value) => paper[value] ?? metal;
  let laid = [];
  const coinMesh = (value) => { const mesh = passing(new Mesh(coinShapes[value], skin(value))); mesh.castShadow = true; scene.add(mesh); return mesh; };
  function rackSpot(i, n) {
    let rows = 1, cell = 0;
    for (let r = 1; r <= 6; r += 1) { const c = Math.min((RACK.w - 0.12) / Math.ceil(n / r), (RACK.h - 0.12) / r, 0.46); if (c > cell + 0.001) { cell = c; rows = r; } }
    const cols = Math.ceil(n / rows), row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), x = (i % cols - (inRow - 1) / 2) * cell, y = RACK.h / 2 + ((rows - 1) / 2 - row) * cell;
    parts.rack.updateMatrixWorld(true);
    return { at: parts.rack.children[0] ? parts.rack.localToWorld(V(x, 0.05 + y * Math.cos(RACK.lean) + 0.02, 0.12 - y * Math.sin(RACK.lean) + 0.05)) : V(0, 0, 0), size: cell * 0.96 * parts.rack.scale.x };
  }
  function tidyRack() { laid.forEach((coin, i) => { coin.busy = true; const n = laid.length, { size } = rackSpot(i, n); fly(coin.mesh, () => rackSpot(i, n).at, { time: 0.34, arc: coin.fresh ? 0.45 : 0, size: isNote(coin.value) ? size * 0.64 : size, done: () => { coin.busy = false; coin.fresh = false; } }); }); }
  const tillSpot = () => parts.till.localToWorld(V(0, 0.34, 0.5));
  function openTill() { parts.till.userData.open = performance.now(); parts.till.userData.jolt = performance.now(); }
  // A coin goes from anywhere on the screen to the rack, or into the till.
  function layCoin(value, from, { till = false, done } = {}) {
    const mesh = coinMesh(value); mesh.position.copy(under(from.x, from.y, 1.9)); mesh.scale.setScalar(0.42); mesh.rotation.x = -RACK.lean;
    if (till) { openTill(); fly(mesh, tillSpot, { time: 0.5, arc: 0.55, size: 0.24, spin: 1, done: () => { mesh.removeFromParent(); done?.(); } }); return; }
    laid.push({ value, mesh, fresh: true }); tidyRack();
  }
  function refuseCoin(value, from) {
    const mesh = coinMesh(value), start = under(from.x, from.y, 1.9), spot = big ? rackSpot(0, 1).at : tillSpot(); mesh.position.copy(start); mesh.scale.setScalar(0.42); mesh.rotation.x = -RACK.lean;
    fly(mesh, () => spot, { time: 0.34, arc: 0.4, done: () => fly(mesh, () => start.clone().add(V(0, -0.5, 0)), { time: 0.5, arc: 0.6, size: 0.2, spin: -1, done: () => mesh.removeFromParent() }) });
  }
  function liftCoin() { const coin = laid.pop(); if (!coin) return; fly(coin.mesh, () => coin.mesh.position.clone().add(V(0, -1, 0.7)), { time: 0.35, arc: 0.5, size: 0.1, done: () => coin.mesh.removeFromParent() }); if (laid.length) tidyRack(); }
  function clearRack({ to = 'till', done } = {}) {
    const all = laid; laid = []; if (to === 'till') openTill();
    all.forEach(({ mesh }, i) => fly(mesh, to === 'till' ? tillSpot : () => (guest ? guest.sprite.position.clone() : V(0, 2, 0)), { time: 0.5, arc: 0.7, size: 0.16, spin: 1, wait: Math.min(0.5, i * 0.06), done: () => { mesh.removeFromParent(); if (i === all.length - 1) done?.(); } }));
    if (!all.length) done?.();
  }
  // The customer pays with these coins.
  function give(values, done) {
    openTill();
    values.forEach((value, i) => { const mesh = coinMesh(value); mesh.position.copy(guest ? guest.sprite.position : V(-2, 2, 0.3)).add(V(0.3, 0, 0.4)); mesh.scale.setScalar(0.4); mesh.rotation.x = -RACK.lean; fly(mesh, tillSpot, { time: 0.8, arc: 0.9, size: 0.26, wait: 0.1 + i * 0.18, done: () => { mesh.removeFromParent(); if (i === values.length - 1) done?.(); } }); });
    if (!values.length) done?.();
  }

  // ---- the till's little window ---------------------------------------------
  const pad = document.createElement('canvas'); pad.width = 256; pad.height = 96;
  const padMap = own(new CanvasTexture(pad)); padMap.colorSpace = SRGBColorSpace;
  const screen = new Mesh(own(new PlaneGeometry(0.78, 0.28)), own(new MeshBasicMaterial({ map: padMap })));
  function write(text) {
    const g = pad.getContext('2d'); g.fillStyle = '#16324f'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#8effb0';
    if (text) { g.font = '900 74px "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 53); } else { for (const x of [92, 164]) { g.beginPath(); g.ellipse(x, 38, 11, 15, 0, 0, 7); g.fill(); } g.strokeStyle = '#8effb0'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(128, 48, 30, 0.35, Math.PI - 0.35); g.stroke(); }
    padMap.needsUpdate = true;
  }
  write('');

  // ---- the toy train on the ledge --------------------------------------------
  const engine = made(buildEngine(kit, { body: 0, colour: 0, top: 0, wheels: 0 })), wagon = made(buildWagon(kit)), train = { x: 0, y: 0, going: null, cargo: null };
  engine.scale.setScalar(TRAIN); wagon.scale.setScalar(TRAIN); scene.add(engine, wagon);
  function drive(to, seconds, done) { train.going = { from: train.x, to, t: 0, seconds: reduced ? 0.05 : seconds, done }; }
  const wagonAt = (x) => x - 1.24 * TRAIN;
  function lap() { if (train.going || train.cargo) return; drive(layout.park + 7, 1.7, () => { train.x = -9; drive(layout.park, 3, null); }); }
  function deliver(cargo, x, done) {
    const size = new Box3().setFromObject(cargo).getSize(V(0, 0, 0));
    train.cargo = cargo; cargo.scale.setScalar(0.6 / Math.max(size.x, size.y)); scene.add(cargo); train.x = -8.5;
    drive(x + 1.24 * TRAIN, 3, () => { train.cargo = null; done(); after(0.5, () => drive(layout.park, 1.6, null)); });
  }

  // Whoever is in the shop goes at once, and nothing is left in the air.
  function dismiss() { table.clear(); aim(); for (const { thing } of flights) if (thing.userData.passing) drop(thing); flights.clear(); later.clear(); for (const who of [guest, ...leaving]) if (who) { who.body.free(); drop(who.bag); } guest = null; leaving.clear(); drop(train.cargo); train.cargo = null; train.going = null; train.x = layout.park; halo.visible = false; }

  // ---- opening a shop, and new things in it ------------------------------------
  function setShop({ shop, stock, decor: pretty, paint }) {
    if (shop !== shopId) {
      for (const group of Object.values(parts)) drop(group);
      goods.forEach((good) => drop(good.group)); goods = []; for (const group of shutters.values()) drop(group); shutters.clear(); opening = 0; filled = 0; framed = ''; delete parts.window; for (const [, group] of decor) drop(group); decor.clear(); drop(bag); bag = null; dismiss(); laid.forEach(({ mesh }) => mesh.removeFromParent()); laid = [];
      shopId = shop;
      Object.assign(parts, { shelf: made(buildShelf(kit, shop)), ledge: made(buildLedge(kit, shop)), door: made(buildDoor(kit, shop)), till: made(buildTill(kit, shop)), rack: new Group(), cupboard: made(buildCupboard(kit, shop)), case: made(buildCase(kit, shop)), show: new Group() });
      for (const part of [parts.ledge, parts.case]) part.children.forEach((mesh) => { mesh.castShadow = false; });
      VIEWS[shop](view2d.getContext('2d')); viewMap.needsUpdate = true;
      parts.rack.add(made(buildRack(kit, shop))); screen.position.set(0, 1.02, -0.105); parts.till.add(screen);
      room.add(...Object.values(parts)); newBag(); slab.material.color.set(LOOKS[shop].top);
      frontPaint.map?.dispose(); frontPaint.map = counterFront(shop); frontPaint.map.repeat.set(26, 4); frontPaint.needsUpdate = true; paintId = null;
    }
    if (paint !== paintId) { paintId = paint; wallPaint.map?.dispose(); wallPaint.map = wallPaper(shop, paint); wallPaint.map.repeat.set(26 / 4, 3); wallPaint.needsUpdate = true; }
    for (let i = 0; i < stock; i += 1) if (!goods[i]) addGood(i, GOODS[shop][i]); shut(); fillCounter();
    for (const id of pretty) if (!decor.has(id)) { const group = made(buildDecor(kit, id)); decor.set(id, group); room.add(group); }
    arrange();
  }
  // Something new comes in on the train and hops to its own place.
  function bring({ type, id }, done) {
    const group = type === 'good' ? new Group() : made(buildDecor(kit, id));
    let to, size, end;
    const rollUp = () => { if (type !== 'good') return; const shutter = shutters.get(goods.length); if (shutter) { shutter.userData.up = performance.now(); opening = goods.length + 1; } };
    if (type === 'good') { const i = goods.length; group.add(newGood(id)); to = homeOf(i); size = goodSize; end = () => { goods[i] = { id, group, body: group.children[0], home: homeOf(i), born: 0, busy: false }; }; } else { [to, size] = layout[id]; end = () => { decor.set(id, group); group.userData.home = layout[id][0]; group.userData.size = layout[id][1]; }; }
    const x = Math.max(besides(layout) ? -2.6 : -0.9, Math.min(to.x, layout.park - 0.5));
    deliver(group, x, () => { rollUp(); room.attach(group); fly(group, () => to, { time: 0.9, arc: 0.7, size, done: () => { end(); arrange(); fillCounter(); sparkle(to.x, to.y + 0.5, to.z + 0.4, 30); done?.(); } }); });
  }

  // ---- sparkles ----------------------------------------------------------------
  const BITS = 90, bits = new InstancedMesh(own(new RoundedBoxGeometry(0.1, 0.1, 0.025, 1, 0.01)), own(new MeshBasicMaterial({ color: '#ffffff' })), BITS), bitState = Array.from({ length: BITS }, () => ({ t: 9, p: V(0, 0, 0), v: V(0, 0, 0), r: 0 }));
  let bitAt = 0; bits.frustumCulled = false; bits.visible = false; scene.add(bits);
  for (let i = 0; i < BITS; i += 1) bits.setColorAt(i, new Color(['#ffd23c', '#ff5d7a', '#4fc3ff', '#7ee081', '#c07bff', '#ffffff'][i % 6]));
  function sparkle(x, y, z, count = 20, spread = 1) { if (reduced) return; for (let i = 0; i < count; i += 1) { const b = bitState[bitAt = (bitAt + 1) % BITS], a = Math.random() * 7; b.t = 0; b.p.set(x, y, z); b.v.set(Math.cos(a) * (0.5 + Math.random()) * spread, 1.6 + Math.random() * 1.9 * spread, Math.sin(a) * 0.6 * spread); b.r = Math.random() * 6; } bits.visible = true; }
  const haloMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), fade = g.createRadialGradient(64, 64, 10, 64, 64, 64); fade.addColorStop(0, 'rgba(255,240,120,1)'); fade.addColorStop(0.55, 'rgba(255,214,60,.85)'); fade.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = fade; g.fillRect(0, 0, 128, 128); const map = own(new CanvasTexture(c)); map.colorSpace = SRGBColorSpace; return map; })();
  const halo = new Mesh(own(new CircleGeometry(0.72, 30)), own(new MeshBasicMaterial({ map: haloMap, transparent: true, depthWrite: false }))); halo.visible = false; scene.add(halo);
  const puffs = Array.from({ length: 8 }, () => { const mesh = new Mesh(puffShape(), own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }))); mesh.visible = false; mesh.userData.t = 9; scene.add(mesh); return mesh; });
  function puffShape() { return kit.shape('puff', () => new SphereGeometry(0.11, 10, 8)); }
  let puffAt = 0, puffed = 0;
  const puff = () => { const mesh = puffs[puffAt = (puffAt + 1) % puffs.length], c = engine.userData.chimney; mesh.position.set(engine.position.x + c.x * TRAIN, engine.position.y + c.y * TRAIN, engine.position.z); mesh.userData.t = 0; mesh.visible = true; };
  const openDoor = () => { if (parts.door) parts.door.userData.open = performance.now(); };

  // ---- the table where the other jobs are done -------------------------------------
  const view = { width: 1, height: 1 }, shopThings = () => [room, slab, front, outside, glass, engine, wagon, halo, ...puffs, guest?.sprite, ...[...leaving].map((who) => who.sprite), ...laid.map(({ mesh }) => mesh)].filter(Boolean);
  let away = null;
  const table = createJobRoom({ kit, scene, camera, toy, glow, own, reduced, sparkle, guest: (id) => makeGuest(living, id, null, toy, glow).all, size: view, on: (name, what) => onJob?.(name, what),
    hide(yes) { if (yes) { away = shopThings().map((thing) => [thing, thing.visible]); away.forEach(([thing]) => { thing.visible = false; }); } else { away?.forEach(([thing, was]) => { thing.visible = was; }); away = null; } } });

  // ---- the camera ----------------------------------------------------------------
  let width = 1, height = 1, inset = 0, crown = 0;
  const eye = V(0, 3, 12);
  function aim() {
    if (table.on()) { table.aim(); return; }
    const p = layout.pitch, ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect * 0.985, T = ty * (1 - 2 * crown / height), B = ty * (1 - 2 * inset / height);
    let U = -Infinity, D = Infinity, L = -Infinity, R = Infinity;
    for (const [x, y, z] of layout.see) { const f = -y * Math.sin(p) - z * Math.cos(p), up = y * Math.cos(p) - z * Math.sin(p); U = Math.max(U, up - T * f); D = Math.min(D, up + B * f); L = Math.max(L, x - tx * f); R = Math.min(R, x + tx * f); }
    const far = Math.min((D - U) / (T + B), (R - L) / (2 * tx)), up = lerp(D - B * far, U + T * far, 0.28), x = (L + R) / 2;
    eye.set(x, up * Math.cos(p) - far * Math.sin(p), -up * Math.sin(p) - far * Math.cos(p));
    camera.position.copy(eye); camera.rotation.set(-p, 0, 0); camera.updateMatrixWorld();
  }
  let ratio = calmSharpness();
  function resize() {
    const box = canvas.parentElement.getBoundingClientRect(); width = Math.max(1, box.width); height = Math.max(1, box.height);
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
    Object.assign(view, { width, height });
    camera.aspect = width / height; camera.updateProjectionMatrix();
    const shape = width / Math.max(1, height - inset), next = shape < 1.3 ? LAYOUTS.tall : shape < 2.7 ? LAYOUTS.wide : LAYOUTS.flat;
    if (next !== layout) { layout = next; arrange(); }
    aim();
  }
  const watcher = new ResizeObserver(resize); watcher.observe(canvas.parentElement);

  // ---- touch ---------------------------------------------------------------------
  const ray = new Raycaster(), spot = new Vector2(), hit = V(0, 0, 0), sheet = new Plane(V(0, 0, 1), 0);
  const cast = (x, y) => { const box = canvas.getBoundingClientRect(); spot.set((x - box.left) / box.width * 2 - 1, 1 - (y - box.top) / box.height * 2); ray.setFromCamera(spot, camera); };
  function under(x, y, z) { cast(x, y); sheet.constant = -z; return ray.ray.intersectPlane(sheet, hit)?.clone() ?? V(0, 1, z); }
  const pokes = () => [...(parts.show?.children ?? []).map((plate) => ['case', plate, 0.45, 0.5]), ...[...shutters.values()].map((group) => ['shutter', group, -0.5, 0.5]), ['till', parts.till, 0.6, 0.62], ['bag', bag, 0.4, 0.5], ['pet', guest?.sprite, 0, 0.75], ['train', engine, 0.3, 0.5], ...(parts.door?.visible ? [['door', parts.door, 1.5, 0.95]] : []), ...[...decor].map(([id, group]) => [id, group, { bunting: 0, lamps: 0, balloons: 1.1 }[id] ?? 0.5, { bunting: 1.5, lamps: 1.6 }[id] ?? 0.55])];
  const down = (event) => {
    if (table.on()) return;
    cast(event.clientX, event.clientY);
    // The thing whose middle is closest to the finger, for its size.
    let best = null, near = 1;
    for (const [id, thing, up, r] of pokes()) { if (!thing) continue; hit.copy(thing.position); hit.y += up * thing.scale.y * (id === 'pet' ? 0 : 1); const miss = ray.ray.distanceToPoint(hit) / r; if (miss < near) { near = miss; best = [id, thing]; } }
    if (!best) return;
    poke(...best); onPoke?.(best[0], best[1].userData.good);
  };
  function poke(id, thing) {
    if (id === 'till') openTill(); else if (id === 'train') { lap(); puff(); } else if (id === 'door') openDoor(); else if (id === 'pet') guest.joy = 1; else thing.userData.jolt = performance.now();
    const at = id === 'pet' ? guest.sprite.position : thing.position; if (!['door', 'case', 'shutter'].includes(id)) sparkle(at.x, at.y + 0.6, at.z + 0.3, 6, 0.6);
  }
  canvas.addEventListener('pointerdown', down);

  // ---- every frame ---------------------------------------------------------------
  let raf = 0, before = performance.now(), slow = 0, frames = 0, alive = true, told = -1;
  const m4 = new Matrix4(), q4 = new Quaternion(), axis = V(0.4, 1, 0.2).normalize(), size4 = V(0, 0, 0);
  function stand(who, now, dt) {
    const { sprite, moving } = who;
    if (moving) {
      moving.t = Math.min(1, moving.t + dt / moving.seconds); const to = moving.to(), t = smooth(moving.t);
      sprite.position.lerpVectors(moving.from, to, t); if (!reduced) sprite.position.y += Math.abs(Math.sin(moving.t * Math.PI * 4)) * 0.2 * (moving.t < 1 ? 1 : 0);
      if (moving.t >= 1) { who.moving = null; who.going = null; moving.done?.(); }
    } else { sprite.position.copy(petSpot()); if (!reduced) sprite.position.y += Math.sin(now / 480) * 0.025; }
    who.joy = Math.max(0, who.joy - dt * 0.85); who.no = Math.max(0, who.no - dt * 1.5);
    if (!reduced) { if (who.joy) sprite.position.y += Math.abs(Math.sin(who.joy * Math.PI * 3)) * 0.3; if (who.no) sprite.position.x += Math.sin(who.no * Math.PI * 6) * 0.07; }
    who.body.move(now, dt, { going: who.going, joy: who.joy, reduced });
    if (who.bag && !who.waits) who.bag.position.copy(sprite.position).add(V(0.42, -layout.size / 2 + 0.12, 0.35));
  }
  const jolt = (group, now, seconds = 700) => { const t = (now - (group.userData.jolt ?? -9999)) / seconds; return t < 1 && !reduced ? Math.sin(t * Math.PI * 5) * (1 - t) : 0; };
  function update(now, dt) {
    table.tick(dt, now / 1000);
    for (const job of [...later]) { job.left -= dt; if (job.left <= 0) { later.delete(job); job.run(); } }
    for (const f of [...flights]) {
      if (f.wait > 0) { f.wait -= dt; continue; }
      if (!f.from) { f.from = f.thing.position.clone(); f.was = f.thing.scale.x; }
      f.t = Math.min(1, f.t + dt / f.time); const t = smooth(f.t);
      f.thing.position.lerpVectors(f.from, f.to(), t); f.thing.position.y += Math.sin(f.t * Math.PI) * f.arc; f.thing.position.z += Math.sin(f.t * Math.PI) * f.arc * 0.5;
      if (f.size) f.thing.scale.setScalar(lerp(f.was, f.size, t)); if (f.spin && !reduced) f.thing.rotation.y = f.spin * f.t * Math.PI * 2;
      if (f.t >= 1) { f.thing.rotation.y = 0; flights.delete(f); f.done?.(); }
    }
    goods.forEach((good, i) => {
      const { group } = good; if (good.busy) return;
      const t = good.born ? Math.min(1, (now - good.born) / 380) : 1;
      group.scale.setScalar(goodSize * (reduced ? 1 : Math.max(0.01, springy(t))) * (good.shine && !reduced ? 1.06 + Math.sin(now / 170) * 0.07 : 1)); group.position.copy(good.home); group.rotation.set(0, reduced ? 0 : Math.sin(now / 1500 + i * 1.7) * 0.16, jolt(group, now, 600) * 0.2);
    });
    for (const [i, group] of shutters) { const { up } = group.userData; if (!up) { group.rotation.z = jolt(group, now, 500) * 0.04; continue; } const t = Math.min(1, (now - up) / (reduced ? 1 : 520)); group.scale.y = Math.max(0.01, 1 - smooth(t)); if (t >= 1) { drop(group); shutters.delete(i); } }
    parts.show?.children.forEach((plate) => { const t = (now - (plate.userData.jolt ?? -9999)) / 500; plate.position.y = plate.userData.home + (t < 1 && !reduced ? Math.sin(t * Math.PI) * 0.13 : 0); });
    if (halo.visible) { const good = halo.userData.good; halo.position.copy(good.home).add(V(0, 0.45, 0.02)).setZ(good.home.z - 0.34); halo.scale.setScalar(1 + (reduced ? 0 : Math.sin(now / 170) * 0.09)); }
    if (guest) stand(guest, now, dt); leaving.forEach((who) => stand(who, now, dt));
    if (bag && !bag.userData.away) { const t = Math.min(1, (now - bag.userData.born) / 420); bag.scale.setScalar(bagSize() * (reduced ? 1 : Math.max(0.01, springy(t)))); bag.rotation.z = jolt(bag, now, 420) * 0.09; }
    if (parts.till) { const { till } = parts, open = Math.min(1, Math.max(0, 1 - Math.abs((now - (till.userData.open ?? -9999)) / 850 - 0.55) * 1.6)); till.children.forEach((child) => { if (child.isGroup) child.position.z = lerp(child.position.z, open > 0 ? 0.34 : 0, Math.min(1, dt * 12)); }); till.rotation.z = jolt(till, now, 380) * 0.025; }
    if (parts.door) { const leaf = parts.door.children.find((child) => child.isGroup), age = (now - (parts.door.userData.open ?? -9999)) / 1000; if (leaf) leaf.rotation.y = lerp(leaf.rotation.y, age < 1 ? 1.25 : 0, Math.min(1, dt * 6)); }
    for (const [id, group] of decor) {
      const shake = jolt(group, now, 900), moving = group.children.filter((child) => child.isGroup);
      if (id === 'balloons') { group.rotation.z = (reduced ? 0 : Math.sin(now / 1300) * 0.035) + shake * 0.22; group.scale.setScalar(group.userData.size * (1 + Math.abs(shake) * 0.08)); } else if (id === 'bunting' || id === 'lamps') { group.position.y = group.userData.home.y + shake * 0.09; group.rotation.x = shake * 0.3; } else group.rotation.z = shake * 0.16;
      if (id === 'fish') moving.forEach((fish, i) => { const a = now / (1100 + i * 500) * (reduced ? 0 : 1) + i * 2 + (now - (group.userData.jolt ?? -9999) < 1500 ? now / 260 : 0); fish.position.x = Math.sin(a) * 0.3; fish.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; });
      if (id === 'clock' && moving.length === 2) { const time = new Date(), minutes = time.getMinutes(); moving[0].rotation.z = -((time.getHours() % 12) + minutes / 60) / 12 * Math.PI * 2; moving[1].rotation.z = -minutes / 60 * Math.PI * 2; }
    }
    if (train.going) { const go = train.going; go.t = Math.min(1, go.t + dt / go.seconds); const was = train.x; train.x = lerp(go.from, go.to, smooth(go.t)); engine.userData.wheels.forEach((axle) => { axle.rotation.z -= (train.x - was) / TRAIN / axle.userData.size; }); puffed += Math.abs(train.x - was); if (puffed > 0.55 && !reduced) { puffed = 0; puff(); } if (go.t >= 1) { train.going = null; go.done?.(); } }
    engine.position.set(train.x, train.y, -1.09); wagon.position.set(wagonAt(train.x), train.y, -1.09); if (train.cargo) train.cargo.position.set(wagonAt(train.x), train.y + 0.4 * TRAIN, -1.09);
    puffs.forEach((mesh) => { if (!mesh.visible) return; const k = (mesh.userData.t += dt) / 0.9; if (k >= 1) { mesh.visible = false; return; } mesh.position.y += dt * 0.7; mesh.scale.setScalar(0.6 + k * 1.3); mesh.material.opacity = 0.9 * (1 - k); });
    if (bits.visible) { let live = 0; bitState.forEach((b, i) => { b.t += dt; const on = b.t < 1.2; if (on) { live += 1; b.v.y -= 5.5 * dt; b.p.addScaledVector(b.v, dt); } m4.compose(b.p, q4.setFromAxisAngle(axis, b.r + b.t * 7), size4.setScalar(on ? Math.min(1, (1.2 - b.t) * 3) : 0)); bits.setMatrixAt(i, m4); }); bits.instanceMatrix.needsUpdate = true; bits.visible = live > 0; }
  }
  function tick(now) {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gap = now - before, dt = Math.min(0.05, gap / 1000); before = now;
    if (!shopId) return;
    update(now, dt);
    renderer.render(scene, camera);
    const shape = `${width},${height},${inset},${goods.length},${shopId},${table.on()}`; onFrame?.(shape !== told); told = shape;
    // An older tablet gets a lighter picture instead of a slow one.
    if (gap < 500) { frames += 1; slow += gap; }
    if (frames >= 50) { if (slow / frames > 40 && (ratio > 1 || renderer.shadowMap.enabled)) { if (ratio > 1) ratio = Math.max(1, ratio - 0.5); else { renderer.shadowMap.enabled = false; sun.castShadow = false; } resize(); } canvas.dataset.draws = `${renderer.info.render.calls} ${renderer.info.render.triangles} ${Math.round(slow / frames)}ms`; frames = 0; slow = 0; }
  }
  const at2d = V(0, 0, 0), project = ({ x, y, z }) => { at2d.set(x, y, z).project(camera); return { x: (at2d.x + 1) / 2 * width, y: (1 - at2d.y) / 2 * height }; };
  const lost = (event) => { event.preventDefault(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);

  // Small pictures of the real toys, for bubbles, coins and cards.
  function snap(kind, id) {
    const group = kind === 'coin' ? new Group() : kind === 'friend' ? buildGuest(living, id) : kind === 'good' ? buildGood(kit, id) : kind === 'decor' ? buildDecor(kit, id) : buildFront(kit, id);
    if (kind === 'coin') group.add(new Mesh(coinShapes[id], skin(id))); if (id === 'clock') { group.children.filter((c) => c.isGroup).forEach((hand, i) => { hand.rotation.z = i ? 0 : 2.1; }); }
    if (id === 'fish') group.children.filter((c) => c.isGroup).forEach((fish, i) => { fish.position.x = i ? 0.2 : -0.12; });
    group.rotation.set(kind === 'coin' ? -0.12 : 0.1, kind === 'coin' ? -0.2 : kind === 'friend' ? -1.3 : kind === 'shop' ? -0.32 : id === 'car' || id === 'duck' || id === 'dinosaur' ? -0.3 : -0.18, 0); group.updateMatrixWorld(true);
    const set = new Scene(); set.environment = scene.environment; set.environmentIntensity = 0.4; set.add(group, new HemisphereLight('#ffffff', '#e9dcc8', 1.35)); const lamp = new DirectionalLight('#fff4d8', 2.2); lamp.position.set(-3, 6, 7); set.add(lamp);
    const box = new Box3().setFromObject(group), mid = box.getCenter(V(0, 0, 0)), size = box.getSize(V(0, 0, 0)), cam = new PerspectiveCamera(20, 1, 0.1, 80), span = kind === 'coin' ? Math.max(size.x, size.y) * 1.03 : Math.min(Math.max(size.x, size.y), size.y * 3) * 1.07;
    cam.position.set(mid.x, mid.y, mid.z + span / 2 / Math.tan(Math.PI / 18) + size.z / 2); cam.lookAt(mid);
    const px = Math.floor(Math.min(kind === 'shop' ? 420 : 220, renderer.domElement.width, renderer.domElement.height)), out = document.createElement('canvas'), tall = kind === 'coin' && isNote(id) ? Math.round(px * 0.6) : px; out.width = px; out.height = tall;
    const shadows = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    renderer.setViewport(0, 0, px / ratio, px / ratio); renderer.setScissor(0, 0, px / ratio, px / ratio); renderer.setScissorTest(true); renderer.clear(); renderer.render(set, cam);
    out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - px + (px - tall) / 2, px, tall, 0, 0, px, tall);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, width, height); renderer.shadowMap.enabled = shadows;
    return out.toDataURL('image/webp', 0.92);
  }

  resize();
  raf = requestAnimationFrame(tick);
  const good = (id) => goods.find((one) => one?.id === id);
  return {
    setShop, bring, enter, leave, give, layCoin, refuseCoin, liftCoin, clearRack, openTill, write, shine, fade, snap, sparkle,
    // One of the other jobs, on the big table. `leave` brings the shop back.
    job: { begin: (kind, plan, pets) => table.begin(kind, plan, { shop: shopId, pets }), leave() { table.clear(); aim(); }, on: table.on, down: table.down, move: table.move, up: table.up, step: table.step, ask: table.ask, targets: table.targets, state: table.state },
    setInset: (bottom, top = 0) => { if (bottom === inset && top === crown) return; inset = bottom; crown = top; resize(); },
    // Dragging: the real toy follows the finger.
    hold(id, x, y) { const one = good(id); if (!one) return; one.busy = true; for (const f of flights) if (f.thing === one.group) flights.delete(f); one.group.position.lerp(under(x, y, 2.05).add(V(0, -0.36, 0)), 0.7); one.group.scale.setScalar(goodSize * 0.8); },
    putBack(id) { const one = good(id); if (!one) return; one.busy = true; fly(one.group, () => one.home, { time: 0.35, arc: 0.2, size: goodSize, done: () => { one.busy = false; } }); },
    toBag(id, done) {
      const one = good(id); if (!one || !bag) { done?.(); return; }
      const copy = passing(new Group()), mine = bag; copy.add(newGood(id)); copy.position.copy(one.group.position); copy.scale.copy(one.group.scale); room.add(copy);
      one.busy = false; one.born = performance.now() + 120; one.group.scale.setScalar(0.01);
      const n = inBag.length, [x, y, z] = inBagSpot(n); inBag.push(copy);
      fly(copy, () => mine.position.clone().add(V(x, y + 0.02, z).multiplyScalar(bagSize())), { time: 0.6, arc: 0.85, size: 0.52 * bagSize(), done: () => { mine.attach(copy); mine.userData.jolt = performance.now(); done?.(); } });
    },
    // The customer shakes their head and the thing goes home again.
    refuse(id, done) { const one = good(id); if (!one) return; one.busy = true; if (guest) guest.no = 1; fly(one.group, () => (guest?.sprite.position ?? layout.bag).clone().add(V(0.75, -0.55, 0.6)), { time: 0.5, arc: 0.4, done: () => fly(one.group, () => one.home, { time: 0.55, arc: 0.5, size: goodSize, wait: 0.2, done: () => { one.busy = false; done?.(); } }) }); },
    wiggle(id) { const one = good(id); if (one) { one.group.userData.jolt = performance.now(); sparkle(one.home.x, one.home.y + 0.6, one.home.z + 0.4, 5, 0.5); } },
    mood(kind) { if (guest) guest[kind === 'no' ? 'no' : 'joy'] = 1; },
    cheer() { const p = guest?.sprite.position ?? layout.pet; sparkle(p.x, p.y + 0.7, p.z + 0.4, 34, 1.2); },
    party() { for (const x of [-1.5, 0, 1.5]) sparkle(x, 3, 0.5, 30, 1.8); },
    spots() {
      const b = layout.bubble, unit = project(V(1, layout.shelf.y, layout.shelf.z)).x - project(V(0, layout.shelf.y, layout.shelf.z)).x;
      return { wide: besides(layout), unit, goods: goods.map(({ id, home }) => ({ id, ...project(V(home.x, home.y + 0.42, home.z)), foot: project(V(home.x, home.y - 0.1, layout.shelf.z + 0.12)).y })), bubble: project(b), bag: project(layout.bag.clone().add(V(0, 0.45, 0))), rack: project(layout.rack.clone().add(V(0, 0.4, 0.1))), till: project(layout.till.clone().add(V(0, 0.5, 0))), shelfTop: project(V(0, layout.shelf.y + PITCH * 2, layout.shelf.z)).y, shelfFoot: project(V(0, layout.shelf.y - 0.2, layout.shelf.z)).y };
    },
    state: () => ({ shop: shopId, wide: besides(layout), guest: guest?.pet ?? null, laid: laid.map(({ value }) => value), goods: goods.map(({ id }) => id), flights: flights.size, ratio, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() {
      alive = false; cancelAnimationFrame(raf); watcher.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('webglcontextlost', lost);
      wallPaint.map?.dispose(); frontPaint.map?.dispose(); scene.traverse((node) => { node.geometry?.dispose(); }); owned.forEach((thing) => thing.dispose()); kit.dispose(); living.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
