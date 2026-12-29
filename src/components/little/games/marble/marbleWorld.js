import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator, Points, PointsMaterial, Quaternion, Raycaster, Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bake, makeKit, starShape } from '../train/trainModels.js';
import { carries, cellAt, colOf, laneAt, middle, xOf, yOf } from './board.js';
import { BARS, MARBLE_PAINTS, buildCup, buildPart, buildStarter, makePaints, marblePaint, marbleShape } from './marbleModels.js';
import { boardFace, buildLand } from './marbleLand.js';
import { PLACES, buildProp } from './marbleProps.js';
import { skinPicture } from './marbleSkins.js';
import { FRONT, RADIUS, cupRest, floorRest, footOf, placeAt, riseAt, slopeAt, startOf, topOf, trail } from './motion.js';

import { glossy, letGo } from '../../../shared/polish.js';
import { shadowSize, sharpness } from '../../../shared/graphics.js';
const lerp = (a, b, t) => a + (b - a) * t;
const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const seeded = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// What drifts through the air in each place.
const AIR = { ocean: ['#e8fdff', 0.42, 0.16], snow: ['#ffffff', -0.5, 0.13], space: ['#ffffff', 0, 0.09], garden: ['#fffbd0', 0.12, 0.09], sweets: ['#ffffff', -0.22, 0.1] };

function drawn(size, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function createMarbleWorld(canvas, { reduced = false, onPress, onDrag, onDrop, onCancel, onEvent, onDone, onFrame, onLost }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const owned = [], own = (thing) => { owned.push(thing); return thing; };
  const kit = makeKit(), paints = makePaints(kit);
  const camera = new PerspectiveCamera(30, 1, 0.5, 90), eye = new Vector3(0, 1, 16), look = new Vector3(), scene = new Scene();
  { // One soft room to reflect, so plastic looks like plastic and glass like glass.
    const maker = new PMREMGenerator(renderer), room = new RoomEnvironment();
    const made = own(maker.fromScene(room, 0.04)); scene.environment = made.texture; letGo(renderer, room, made);
    room.dispose(); maker.dispose();
  }
  const sky = new HemisphereLight('#ffffff', '#d8c8b8', 0.62), all = new AmbientLight('#ffffff', 0.12), sun = new DirectionalLight('#fff3da', 2.1);
  sun.position.set(-4.5, 8, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(shadowSize(2048));
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 26 });
  sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0008; sun.shadow.radius = 3;
  scene.add(sky, all, sun);

  // ---- the wall and the place it stands in ------------------------------
  let wall = null, size = null, theme = '', place = null, placeOwned = [], fittings = null, starter = null, cups = [], cushions = [], stars = [], eyes = [], air = null;
  const wallKey = (next) => `${next.number}:${next.size.cols}`;
  // On his own wall the machine on top can be moved along.
  const standStarter = () => { starter.position.set(xOf(size, wall.start), startOf(size) - 0.02, 0); if (!play) rest(); };
  const keepIn = (thing) => { placeOwned.push(thing); return thing; };
  const starGeometry = own(starShape()), gold = own(new MeshStandardMaterial({ color: '#ffcf2e', emissive: '#ff9d00', emissiveIntensity: 0.3, roughness: 0.25, metalness: 0.2 }));
  const cushionShape = own(new SphereGeometry(0.5, 20, 12));
  const puffMap = own(drawn(64, (g) => { const fade = g.createRadialGradient(32, 32, 2, 32, 32, 31); fade.addColorStop(0, 'rgba(255,255,255,1)'); fade.addColorStop(0.55, 'rgba(255,255,255,.85)'); fade.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fade; g.fillRect(0, 0, 64, 64); }));

  function setPlace(name) {
    if (place) { scene.remove(place); place.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); }); placeOwned.forEach((thing) => thing.dispose()); }
    const at = PLACES[name], { cols, rows } = size, foot = footOf(size), high = topOf(size) + 0.12;
    placeOwned = []; place = new Group(); theme = name; scene.add(place);
    scene.fog = new Fog(at.sky[1], 24, 62);
    const plain = (colour, roughness = 0.6) => keepIn(new MeshStandardMaterial({ color: colour, roughness }));
    const ground = new Mesh(keepIn(new CircleGeometry(60, 40)), plain(at.floor, 1));
    ground.rotation.x = -Math.PI / 2; ground.position.y = foot - 0.02; ground.receiveShadow = true; place.add(ground);
    const pictures = boardFace(cols, rows, at).map((c, i) => { const map = keepIn(new CanvasTexture(c)); if (!i) map.colorSpace = SRGBColorSpace; map.anisotropy = 4; return map; });
    const face = new Mesh(keepIn(new PlaneGeometry(cols, rows)), keepIn(new MeshStandardMaterial({ map: pictures[0], bumpMap: pictures[1], bumpScale: 2.2, roughness: 0.5 })));
    face.position.z = 0.002; face.receiveShadow = true; place.add(face);
    const land = buildLand(kit, name); land.position.y = foot; bake(land, paints.toy); for (const mesh of land.children) mesh.castShadow = false; place.add(land);
    const shell = new Group(), tall = high - foot;
    kit.box(shell, cols + 0.34, tall, 0.34, at.frame, 0, foot + tall / 2, -0.19, 0.16);
    for (const side of [-1, 1]) { kit.pill(shell, 0.15, tall - 0.2, at.frame, side * (cols / 2 + 0.13), foot + tall / 2, 0.08); for (const y of [foot + 0.42, topOf(size) - 0.35]) kit.hoop(shell, 0.155, 0.035, at.edge, side * (cols / 2 + 0.13), y, 0.08).rotation.x = Math.PI / 2; }
    const beam = kit.pill(shell, 0.13, cols + 0.1, at.frame, 0, topOf(size) + 0.1, 0.06); beam.rotation.z = Math.PI / 2;
    kit.box(shell, cols + 0.7, 0.16, 1.5, at.edge, 0, foot + 0.05, 0.25, 0.07);
    for (const side of [-1, 1]) { kit.ball(shell, 0.23, at.edge, side * (cols / 2 + 0.13), high + 0.1, 0.08); }
    bake(shell, paints.toy); place.add(shell);
    for (const mesh of shell.children) mesh.receiveShadow = true;
    // Friendly things stand either side, and further away.
    const kinds = Math.floor(seeded(wall.number + 3) * 4), spots = [[-cols / 2 - 1.25, 0.1, 1], [cols / 2 + 1.25, 0.1, 1], [-cols / 2 - 2.7, -1.7, 1.15], [cols / 2 + 2.7, -1.7, 1.15], [-cols / 2 - 4.6, -3.6, 1.35], [cols / 2 + 4.6, -3.6, 1.35], [-cols / 2 - 0.4, 2.1, 0.55], [cols / 2 + 0.3, 2.2, 0.5]];
    const props = new Group();
    spots.forEach(([x, z, grow], i) => { const one = buildProp(kit, name, i < 6 ? kinds + i : kinds + i + 1); one.position.set(x, foot, z); one.rotation.y = -Math.sign(x) * 0.3; one.scale.setScalar(grow); props.add(one); });
    bake(props, paints.toy); place.add(props);
    cushions = Array.from({ length: cols }, (_, i) => { const one = new Mesh(cushionShape, plain(at.soft[i % at.soft.length], 0.95)); one.position.set(xOf(size, i), foot + 0.14, FRONT + 0.02); one.scale.set(0.98, 0.36, 0.86); one.castShadow = true; one.receiveShadow = true; one.visible = !wall.cups.some((cup) => cup.col === i); place.add(one); return one; });
    air = null;
    if (AIR[name]) {
      const [colour, drift, dot] = AIR[name], n = 70, spotsAt = new Float32Array(n * 3), shape = keepIn(new BufferGeometry());
      for (let i = 0; i < n; i += 1) spotsAt.set([(seeded(i) - 0.5) * 17, (seeded(i + 90) - 0.5) * 11, drift ? (seeded(i + 180) > 0.4 ? -1.5 - seeded(i + 180) * 5 : 1.4 + seeded(i + 200) * 2) : -4 - seeded(i) * 5], i * 3);
      shape.setAttribute('position', new BufferAttribute(spotsAt, 3));
      const points = new Points(shape, keepIn(new PointsMaterial({ map: puffMap, color: colour, size: dot * 1.7, transparent: true, opacity: 0.85, depthWrite: false, fog: false })));
      points.frustumCulled = false; place.add(points); air = { points, drift };
    }
    const night = Boolean(at.night);
    sky.intensity = night ? 0.7 : 0.62; sky.color.set(night ? '#cdd4ff' : '#ffffff'); sun.intensity = night ? 2 : 1.95; scene.environmentIntensity = night ? 0.42 : 0.3;
    trailPaint.color.set(night ? '#ffe14a' : name === 'snow' ? '#e5414d' : '#ff4f9a');
  }

  function setWall(next, name) {
    const other = !wall || wallKey(next) !== wallKey(wall), moved = wall && wall.start !== next.start;
    wall = next; size = next.size;
    if (other) {
      if (fittings) { scene.remove(fittings); fittings.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); }); }
      fittings = new Group(); scene.add(fittings);
      starter = buildStarter(kit, paints); starter.scale.setScalar(0.82); starter.position.set(xOf(size, wall.start), startOf(size) - 0.02, 0);
      eyes = []; starter.traverse((n) => { if (n.name === 'eye') { n.userData.home = n.position.clone(); eyes.push(n); } });
      fittings.add(starter);
      cups = wall.cups.map((cup) => { const one = buildCup(kit, paints, cup.colour); one.position.set(xOf(size, cup.col), cupRest(size) - 0.12, FRONT); one.userData.act = -9; fittings.add(one); return one; });
      stars = wall.stars.map((cell) => { const one = new Mesh(starGeometry, gold), at = middle(size, cell); one.position.set(at.x, at.y, 0.72); one.scale.setScalar(0.62); one.castShadow = true; one.userData = { cell, got: 0 }; fittings.add(one); return one; });
      for (const [, one] of laid) scene.remove(one.group);
      laid.clear(); hintKey = ''; dragKey = ''; jump = true; opening = reduced ? 0 : 1;
    }
    if (!other && moved) standStarter();
    if (other || name !== theme) setPlace(name);
    resize();
  }

  // ---- parts -----------------------------------------------------------
  const shapes = new Map(), laid = new Map();
  const shapeOf = (kind, tile) => {
    const key = tile ? `${kind}${tile.first}${tile.last}${tile.tilt.toFixed(3)}${tile.lift.toFixed(3)}` : kind;
    if (!shapes.has(key)) shapes.set(key, buildPart(kit, paints, kind, tile ?? {}));
    return { key, model: shapes.get(key) };
  };
  function tileFor(parts, cell) {
    if (!carries(parts[cell])) return null;
    const lane = laneAt(size, parts, cell), k = Math.abs(colOf(size, cell) - lane.first);
    return { first: k === 0, last: k === lane.n - 1, tilt: slopeAt(lane, 1) - slopeAt(lane, 0), lift: slopeAt(lane, k) };
  }
  function standing(one, cell) { const at = middle(size, cell); one.position.set(at.x, at.y, 0); }
  function setParts(parts, { quiet = false, order = [], gap = 110 } = {}) {
    const now = performance.now();
    parts.forEach((part, cell) => {
      const old = laid.get(cell);
      if (!part) { if (old) { scene.remove(old.group); laid.delete(cell); if (!quiet) puff(old.group.position.x, old.group.position.y, 0.5, 4, '#ffffff'); } return; }
      const { key, model } = shapeOf(part.kind, tileFor(parts, cell));
      if (old && old.key === key && old.dir === part.dir) return;
      if (old) scene.remove(old.group);
      const group = model.clone(true), kept = old && old.kind === part.kind, late = Math.max(0, order.indexOf(cell)) * gap;
      standing(group, cell);
      const one = { group, key, kind: part.kind, dir: part.dir, spin: group.getObjectByName('spin'), born: quiet || reduced || (kept && old.dir === part.dir) ? 0 : now + late, turned: Boolean(kept), act: null };
      if (kept && old.dir === part.dir && old.born > now) one.born = old.born;
      group.scale.set(part.dir * (one.born ? 0.001 : 1), one.born ? 0.001 : 1, one.born ? 0.001 : 1);
      scene.add(group); laid.set(cell, one);
    });
  }
  // A part under a finger, and the glowing place where the next one could go.
  const ghostPaint = own(new MeshStandardMaterial({ vertexColors: true, emissive: '#ffb300', emissiveIntensity: 0.12, transparent: true, opacity: 0.85, roughness: 0.4 }));
  const squareMap = own(drawn(128, (g) => { g.lineJoin = 'round'; for (const [w, a] of [[22, 0.22], [14, 0.4], [8, 1]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); g.roundRect(13, 13, 102, 102, 22); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(13, 13, 102, 102, 22); g.fill(); }));
  const squareShape = own(new PlaneGeometry(1.06, 1.06)), square = (colour) => { const one = new Mesh(squareShape, own(new MeshBasicMaterial({ map: squareMap, color: colour, transparent: true, depthTest: false, fog: false }))); one.renderOrder = 2; one.visible = false; scene.add(one); return one; };
  const hintSquare = square('#ffc400'), dragSquare = square('#27c96a'), cursorSquare = square('#0ea5e9');
  cursorSquare.renderOrder = 7;
  let hint = null, hintKey = '', hintGhost = null, drag = null, dragKey = '', dragGhost = null, lifted = -1;
  function ghostOf(old, one) {
    if (old) scene.remove(old);
    if (!one?.part) return null;
    const group = shapeOf(one.part.kind, carries(one.part) ? { first: true, last: true, tilt: slopeAt({ n: 1 }, 1) - slopeAt({ n: 1 }, 0), lift: slopeAt({ n: 1 }, 0) } : null).model.clone(true);
    group.traverse((n) => { if (n.isMesh) { if (n.geometry.attributes.color) n.material = ghostPaint; n.castShadow = false; n.renderOrder = 3; } });
    standing(group, one.cell); group.position.z = 0.02; group.scale.x = one.part.dir; scene.add(group);
    return group;
  }
  const keyOf = (one) => (one ? `${one.cell}${one.part?.kind}${one.part?.dir}` : '');
  function setHint(next) { if (keyOf(next) === hintKey) return; hintKey = keyOf(next); hint = next; hintGhost = ghostOf(hintGhost, next); hintSquare.visible = Boolean(next); if (next) { const at = middle(size, next.cell); hintSquare.position.set(at.x, at.y, 0.03); } }
  function setDrag(next, from = -1) {
    if (lifted !== from) { const old = laid.get(lifted), one = laid.get(from); if (old) old.group.visible = true; if (one) one.group.visible = false; lifted = from; }
    if (keyOf(next) === dragKey) return;
    dragKey = keyOf(next); drag = next; dragGhost = ghostOf(dragGhost, next); dragSquare.visible = Boolean(next);
    if (next) { const at = middle(size, next.cell); dragSquare.position.set(at.x, at.y, 0.04); }
  }
  function setCursor(cell) { cursorSquare.visible = cell >= 0; if (cell >= 0) { const at = middle(size, cell); cursorSquare.position.set(at.x, at.y, 0.8); } }

  // ---- the dotted line: where the marble will go -----------------------
  const DOTS = 320, trailPaint = own(new MeshBasicMaterial({ color: '#ff4f9a', transparent: true, opacity: 0.8, depthTest: false, fog: false }));
  const dots = new InstancedMesh(own(new CircleGeometry(0.043, 12)), trailPaint, DOTS);
  dots.count = 0; dots.frustumCulled = false; dots.renderOrder = 4; scene.add(dots);
  let way = [];
  function setTrail(runs) { way = runs.flatMap((run) => trail(size, run)).slice(0, DOTS); dots.count = way.length; }

  // ---- marbles ---------------------------------------------------------
  const glass = own(glossy({ roughness: 0.05, metalness: 0.1, envMapIntensity: 1.9 })), ballShape = own(marbleShape());
  const skins = new Map(), skinShape = own(new SphereGeometry(RADIUS, 36, 24));
  const skinPaint = (id) => { if (!skins.has(id)) skins.set(id, own(glossy({ vertexColors: false, map: own(skinPicture(id)), roughness: id === 'gold' ? 0.16 : 0.12, metalness: id === 'gold' ? 0.7 : 0.05, envMapIntensity: 1.5 }))); return skins.get(id); };
  const marbles = MARBLE_PAINTS.map((pair) => { const one = new Mesh(own(marblePaint(ballShape, pair, Color)), glass); one.castShadow = true; one.visible = false; one.userData = { was: new Vector3(), pop: 0 }; scene.add(one); return one; });
  function setSkin(id) { marbles[0].geometry = skinShape; marbles[0].material = skinPaint(id); marbles[0].userData.pop = performance.now(); }
  let play = null, view = 'wall', clock = 0;
  const axis = new Vector3(), turn = new Quaternion(), moved = new Vector3();
  // Everything back in its place, as if no marble had been there.
  function calm(one) {
    one.act = null; one.group.rotation.z = 0;
    one.flights?.forEach(({ up }) => one.group.remove(up)); one.flights = null;
    if (one.spin) { one.spin.rotation.set(0, 0, 0); one.spin.scale.set(1, 1, 1); if (one.kind === 'balloon') one.spin.position.set(0, 0, 0); if (one.kind === 'cannon') one.spin.position.set(0, 0, FRONT); }
  }
  // Every marble goes up with a balloon of its own; a new one is blown up for the next marble.
  function takeOff(one, event) {
    const up = one.spin.clone(true);
    up.scale.setScalar(1); up.position.set(0, 0, 0); one.group.add(up);
    (one.flights ??= []).push({ up, at: performance.now(), dur: event.dur, rows: event.rows });
  }
  function fly(one, now) {
    one.flights = one.flights.filter(({ up, at, dur, rows }) => {
      const s = (now - at) / 1000, u = Math.min(1, s / dur), after = Math.max(0, s - dur);
      if (after > 0.7) { one.group.remove(up); return false; }
      up.position.set(one.dir * 0.05 * Math.sin(u * 2 * Math.PI), (rows + 0.55) * riseAt(u) + after * 0.9, 0.45 * riseAt(Math.min(1, u * 4)));
      up.scale.setScalar(Math.max(0.01, 1 - (after / 0.7) ** 2));
      return true;
    });
    const last = one.flights[one.flights.length - 1], since = last ? (now - last.at) / 1000 : 9;
    one.spin.scale.setScalar(since < 0.35 ? 0.001 : Math.min(1, Math.max(0.001, back(Math.min(1, (since - 0.35) / 0.35)))));
    if (!one.flights.length) { one.flights = null; one.spin.scale.setScalar(1); }
  }
  function start(runs) {
    play = { runs, next: runs.map(() => 0), over: runs.map(() => false), done: false }; clock = 0;
    marbles.forEach((one, i) => { one.visible = i === 0; one.scale.setScalar(1); one.userData.away = false; });
    stars.forEach((one) => { one.userData.got = 0; });
    for (const [, one] of laid) calm(one);
  }
  function rest() {
    play = null; clock = 0;
    marbles.forEach((one, i) => { one.visible = i === 0; one.userData.pop = performance.now(); });
    stars.forEach((one) => { one.userData.got = 0; });
    for (const [, one] of laid) calm(one);
    if (size) marbles[0].position.set(xOf(size, wall.start), startOf(size), FRONT);
  }
  function happen(event, i) {
    const now = performance.now(), one = event.cell === undefined ? null : laid.get(event.cell);
    if (event.type === 'bar') { const at = middle(size, event.cell); note(at.x + (event.bar - 1) * 0.3, at.y + 0.1, BARS[(event.bar + colOf(size, event.cell) * 3) % 6]); }
    else if (event.type === 'cup') { cups[event.cup].userData.act = now; sparkle(xOf(size, event.col), cupRest(size) + 0.3, 0.6, 16, 0.8); }
    else if (event.type === 'plop') { cushions[event.col].userData.act = now; for (let n = 0; n < 5; n += 1) puff(xOf(size, event.col) + (n - 2) * 0.17, floorRest(size), 0.6, 1, '#ffffff'); }
    else if (event.type === 'star') { const got = stars.find((star) => star.userData.cell === event.cell); if (got && !got.userData.got) { got.userData.got = now; sparkle(got.position.x, got.position.y, 0.9, 14, 0.8); } }
    else if (one && event.type === 'balloon' && event.rows && !reduced) takeOff(one, event);
    else if (one) { one.act = { ...event, at: now }; if (event.type === 'bell') sparkle(one.group.position.x, one.group.position.y + 0.1, 0.75, 7, 0.5); if (event.type === 'loop') sparkle(one.group.position.x, one.group.position.y + 0.3, 0.7, 6, 0.5); if (event.type === 'bounce' && !event.tired) for (let n = 0; n < 3; n += 1) puff(one.group.position.x + (n - 1) * 0.2, one.group.position.y - 0.25, 0.5, 1, '#ffffff'); }
    if (event.type === 'boom') { const { x, y } = one.group.position; for (let n = 0; n < 7; n += 1) puff(x + event.dir * (0.12 + n * 0.06), y + 0.2 + n * 0.05, 0.6, 1, n % 2 ? '#ffe9b0' : '#ffffff'); sparkle(x + event.dir * 0.2, y + 0.3, 0.7, 12, 1); }
    if (event.type === 'boost') sparkle(one.group.position.x, one.group.position.y - 0.05, 0.7, 14, 0.9);
    if (event.type === 'balloon' && event.rows) sparkle(one.group.position.x, one.group.position.y, 0.8, 6, 0.4);
    onEvent?.(event, i);
  }
  function poke(cell) { const one = laid.get(cell); if (!one) return; one.act = { type: { bell: 'bell', funnel: 'wiggle', bouncer: 'bounce', wheel: 'wheel', music: 'wiggle', balloon: 'balloon', cannon: 'boom' }[one.kind] ?? 'wiggle', side: 1, dur: 0.8, rows: 0.2, at: performance.now() }; }

  // ---- little bits in the air ------------------------------------------
  const BITS = 110, bits = new InstancedMesh(own(new RoundedBoxGeometry(0.09, 0.09, 0.02, 1, 0.008)), own(new MeshBasicMaterial({ color: '#ffffff', fog: false })), BITS), bitState = Array.from({ length: BITS }, () => ({ t: 9, p: new Vector3(), v: new Vector3(), r: 0 }));
  let bitAt = 0;
  bits.frustumCulled = false; bits.visible = false; scene.add(bits);
  for (let i = 0; i < BITS; i += 1) bits.setColorAt(i, new Color(['#ffd23c', '#ff5d7a', '#4fc3ff', '#7ee081', '#c07bff', '#ffffff'][i % 6]));
  function sparkle(x, y, z, n = 16, spread = 1) {
    if (reduced) return;
    for (let i = 0; i < n; i += 1) { const b = bitState[bitAt = (bitAt + 1) % BITS], a = Math.random() * 7; b.t = 0; b.p.set(x, y, z); b.v.set(Math.cos(a) * (0.5 + Math.random()) * spread, 1 + Math.random() * 1.6 * spread, Math.random() * 1.1 * spread); b.r = Math.random() * 6; }
    bits.visible = true;
  }
  const puffs = Array.from({ length: 14 }, () => { const one = new Sprite(own(new SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false, fog: false }))); one.visible = false; scene.add(one); return one; });
  let puffAt = 0;
  function puff(x, y, z, n, colour) { if (reduced) return; for (let i = 0; i < n; i += 1) { const one = puffs[puffAt = (puffAt + 1) % puffs.length]; one.position.set(x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.3, z); one.material.color.set(colour); one.userData.t = 0; one.visible = true; } }
  const noteMap = own(drawn(64, (g) => { g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(20, 48, 11, 8, -0.3, 0, 7); g.ellipse(48, 42, 11, 8, -0.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(29, 46); g.lineTo(29, 14); g.lineTo(56, 8); g.lineTo(56, 40); g.stroke(); g.lineWidth = 11; g.beginPath(); g.moveTo(29, 17); g.lineTo(56, 11); g.stroke(); }));
  const notes = Array.from({ length: 12 }, () => { const one = new Sprite(own(new SpriteMaterial({ map: noteMap, transparent: true, depthWrite: false, fog: false }))); one.visible = false; one.renderOrder = 6; scene.add(one); return one; });
  let noteAt = 0;
  function note(x, y, colour) { const one = notes[noteAt = (noteAt + 1) % notes.length]; one.position.set(x, y + 0.2, 0.75); one.material.color.set(colour); one.userData.t = 0; one.visible = true; }

  // ---- camera ----------------------------------------------------------
  let strip = 0; // how much of the top is kept free for buttons
  let width = 1, height = 1, jump = true, opening = 0;
  const goalEye = new Vector3(0, 1, 16), goalLook = new Vector3(), forward = new Vector3(), side = new Vector3(), rise = new Vector3(), UP = new Vector3(0, 1, 0), corner = new Vector3();
  function wholeWall(yaw, pitch, fill = 0.98) {
    forward.set(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    side.crossVectors(forward, UP).normalize(); rise.crossVectors(side, forward);
    const ty = Math.tan(camera.fov * Math.PI / 360) * fill, tx = ty * camera.aspect, high = ty * (1 - 2 * strip / height), wide = size.cols / 2 + 0.26;
    let l = -Infinity, r = -Infinity, u = -Infinity, d = -Infinity;
    const see = (x, y, z) => { corner.set(x, y, z); const f = corner.dot(forward), a = corner.dot(side), b = corner.dot(rise); r = Math.max(r, a / tx - f); l = Math.max(l, -a / tx - f); u = Math.max(u, b / high - f); d = Math.max(d, -b / ty - f); };
    for (const x of [-wide, wide]) { see(x, topOf(size) + 0.2, 0.2); see(x, footOf(size), 0.6); }
    see(xOf(size, wall.start), startOf(size) + 0.57, 0.2);
    const across = (r - l) / 2 * tx, upward = (u - d) / (1 / high + 1 / ty), away = Math.max((r + l) / 2, u - upward / high);
    goalEye.set(0, 0, 0).addScaledVector(side, across).addScaledVector(rise, upward).addScaledVector(forward, -away);
    goalLook.copy(goalEye).addScaledVector(forward, 10);
  }
  function aim(now) {
    const sway = reduced ? 0 : Math.sin(now / 3100) * 0.035;
    wholeWall(-0.09 + sway, 0.1);
    if (view !== 'follow' || !play) return;
    const lead = play.runs.findIndex((run, i) => !play.over[i] && clock >= run.wait);
    if (lead < 0) return;
    const p = marbles[lead].position, near = goalEye.distanceTo(goalLook) && Math.max(4.4, Math.min(7.4, Math.abs(goalEye.z) * 0.46));
    // Close enough to feel the ride, and always a little way above it.
    goalLook.set(p.x * 0.86, Math.min(p.y - 0.25, topOf(size) - 0.6), 0.2); goalEye.set(p.x * 0.7 - 0.7, p.y + 1.1, near);
  }

  // ---- touch -----------------------------------------------------------
  const ray = new Raycaster(), sheet = new Plane(new Vector3(0, 0, 1), -0.22), spot = new Vector2(), hit = new Vector3();
  let finger = null;
  // Where on the wall a finger points, also when it has left the picture.
  function onWall(clientX, clientY, box = canvas.getBoundingClientRect()) {
    spot.set((clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2);
    ray.setFromCamera(spot, camera);
    return ray.ray.intersectPlane(sheet, hit);
  }
  function cellUnder(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    if (!size || clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom) return -1;
    return onWall(clientX, clientY, box) ? cellAt(size, hit.x, hit.y) : -1;
  }
  // Taps while a marble is rolling make sparkles, and never spoil the ride.
  const tickle = (clientX, clientY) => { cellUnder(clientX, clientY); sparkle(hit.x, hit.y, 0.7, 9, 0.6); };
  const down = (event) => { if (finger !== null || event.button > 0) return; finger = event.pointerId; try { canvas.setPointerCapture(event.pointerId); } catch { /* the pointer already left */ } onPress?.(cellUnder(event.clientX, event.clientY), event); };
  const move = (event) => { if (finger !== event.pointerId) return; const list = event.getCoalescedEvents?.() ?? []; for (const e of list.length ? list : [event]) onDrag?.(cellUnder(e.clientX, e.clientY), e); };
  const up = (event) => { if (finger !== event.pointerId) return; finger = null; onDrop?.(cellUnder(event.clientX, event.clientY), event); };
  const stopped = (event) => { if (finger !== event.pointerId) return; finger = null; onCancel?.(); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', stopped);

  // ---- every frame -----------------------------------------------------
  let raf = 0, before = performance.now(), slow = 0, frames = 0, ratio = sharpness(2), alive = true;
  const m4 = new Matrix4(), q4 = new Quaternion(), flat = new Quaternion(), tumble = new Vector3(0.4, 1, 0.2).normalize(), size4 = new Vector3(), dot = new Vector3();
  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    width = Math.max(1, box.width); height = Math.max(1, box.height);
    // In a tall picture the buttons have the top for themselves.
    strip = width < height * 1.1 ? Math.min(92, Math.max(62, Math.min(innerWidth, innerHeight) * 0.09 + 16)) : 0;
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.updateProjectionMatrix(); jump = true;
  }
  const watcher = new ResizeObserver(resize); watcher.observe(canvas.parentElement);

  function animate(one, now) {
    const t = one.born ? (now - one.born) / 330 : 1, { group, spin, act } = one;
    if (one.born) {
      const k = t <= 0 ? 0.001 : t >= 1 ? 1 : Math.max(0.001, one.turned ? 0.86 + 0.14 * back(t) : back(t));
      group.scale.set(one.dir * k, k, k); group.position.z = t >= 1 || one.turned ? 0 : (1 - Math.max(0, t)) * 0.9;
      if (t >= 1) one.born = 0;
    }
    if (one.flights) fly(one, now);
    if (!act) return;
    const s = (now - act.at) / 1000;
    if (act.type === 'bell') spin.rotation.z = -act.side * one.dir * 0.55 * Math.exp(-2.1 * s) * Math.sin(10 * s);
    else if (act.type === 'bounce') { const dip = s < 0.17 ? Math.sin(Math.PI * s / 0.17) * 0.09 : -0.05 * Math.exp(-7 * (s - 0.17)) * Math.sin(34 * (s - 0.17)); spin.position.y = -0.195 - dip; }
    else if (act.type === 'wheel') { const u = Math.min(1, s / act.dur), end = 2.0944, a = u < 1 ? 1.92 * u ** 1.5 : 1.92 + (end - 1.92) * Math.min(1, (s - act.dur) / 0.25); spin.rotation.z = -a; if (s > act.dur + 0.4) { spin.rotation.z = 0; one.act = null; return; } }
    else if (act.type === 'split') { const next = act.side === one.dir ? -1 : 1; spin.scale.x = lerp(spin.scale.x, next, 0.25) || 0.01; if (s > 1) spin.scale.x = next; }
    else if (act.type === 'balloon') {
      // Up with the marble, by the same rule as the marble itself, and then slowly down again.
      const u = Math.min(1, s / act.dur), down = Math.max(0, 1 - Math.max(0, s - act.dur) / 1.1), high = act.rows ? (act.rows + (act.rows < 1 ? 0 : 0.55)) * riseAt(u) * riseAt(down) : 0;
      spin.position.set(one.dir * 0.05 * Math.sin(u * 2 * Math.PI), high, act.rows ? 0.45 * riseAt(Math.min(1, u * 4)) * down : 0);
      if (!act.rows) spin.rotation.z = 0.12 * Math.exp(-3 * s) * Math.sin(16 * s);
      if (s < act.dur + 1.1 || !act.rows) return;
      spin.position.set(0, 0, 0);
    } else if (act.type === 'cannon') { spin.position.x = Math.sin(s * 70) * 0.008; spin.scale.setScalar(1 - Math.min(1, s / 0.6) * 0.07); }
    else if (act.type === 'boom') { const k = Math.exp(-6 * s); spin.scale.setScalar(1 + 0.16 * k * Math.cos(20 * s)); spin.position.x = -0.12 * k; spin.position.y = -0.08 * k; }
    else if (act.type === 'wiggle' || act.type === 'land') { const k = act.type === 'land' ? 0.025 : 0.12; group.rotation.z = k * Math.exp(-6 * s) * Math.sin(26 * s); }
    if (s > 3 && act.type !== 'split') { one.act = null; group.rotation.z = 0; if (spin && act.type === 'bell') spin.rotation.z = 0; }
  }

  function update(now, dt) {
    for (const [, one] of laid) animate(one, now);
    const wave = reduced ? 0 : Math.sin(now / 240);
    hintSquare.visible = Boolean(hint) && !play; if (hintGhost) hintGhost.visible = !play && !(drag && drag.cell === hint.cell);
    hintSquare.scale.setScalar(1 + wave * 0.05); ghostPaint.opacity = 0.8 + wave * 0.16;
    if (cursorSquare.visible) cursorSquare.scale.setScalar(1.02);
    if (dots.count) { const live = !play; dots.visible = live; if (live) { way.forEach(([x, y, z], i) => { const k = reduced ? 1 : 0.8 + 0.75 * Math.max(0, Math.sin(i * 0.42 - now / 210)) ** 3; m4.compose(dot.set(x, y, z + 0.12), flat, size4.setScalar(k)); dots.setMatrixAt(i, m4); }); dots.instanceMatrix.needsUpdate = true; } }
    stars.forEach((one, i) => { const u = one.userData, gone = u.got ? (now - u.got) / 420 : 0; one.rotation.y = reduced ? 0 : Math.sin(now / 700 + i) * 0.5; one.scale.setScalar(Math.max(0.001, u.got ? 0.62 * (1 + gone * 1.5) * Math.max(0, 1 - gone) : lerp(one.scale.x, 0.62, Math.min(1, dt * 8)))); one.visible = one.scale.x > 0.01; });
    cups.forEach((one) => { const s = (now - one.userData.act) / 1000, k = s >= 0 && s < 0.9 ? Math.exp(-4 * s) * Math.sin(17 * s) : 0; one.scale.set(1 + k * 0.14, 1 - k * 0.2, 1 + k * 0.14); });
    cushions.forEach((one) => { const s = (now - (one.userData.act ?? -9999)) / 1000, k = s >= 0 && s < 1.2 ? Math.exp(-3.4 * s) * Math.sin(12 * s + 0.3) : 0; one.scale.set(0.98 + k * 0.14, 0.36 - k * 0.24, 0.86); });

    if (play) {
      clock += dt;
      play.runs.forEach((run, i) => {
        const t = clock - run.wait, one = marbles[i];
        if (t < 0) { one.visible = false; return; }
        one.visible = true;
        const [x, y, z] = placeAt(run, t);
        one.scale.setScalar(Math.min(1, 0.4 + t * 5));
        while (play.next[i] < run.events.length && run.events[play.next[i]].t <= t) { happen(run.events[play.next[i]], i); play.next[i] += 1; if (!play) return; }
        moved.set(x, y, z).sub(one.position);
        // It rolls as far as it travels.
        if (t > 0.3 && moved.length() < 1) { axis.set(-moved.y * 0.4, 0, -moved.x || 0.0001).normalize(); turn.setFromAxisAngle(axis, moved.length() / RADIUS); one.quaternion.premultiply(turn); }
        one.position.set(x, y, z);
        if (t >= run.dur) play.over[i] = true;
      });
      if (play && !play.done && play.over.every(Boolean)) { play.done = true; onDone?.(); }
    } else if (size) {
      const [one] = marbles, s = (now - one.userData.pop) / 260;
      one.position.set(xOf(size, wall.start), startOf(size) + (reduced ? 0 : Math.abs(Math.sin(now / 420)) * 0.025), FRONT);
      one.scale.setScalar(s < 1 && !reduced ? Math.max(0.01, back(Math.max(0, s))) : 1);
    }
    const lead = play ? marbles[Math.max(0, play.over.findIndex((over, i) => !over && marbles[i].visible))] : marbles[0];
    eyes.forEach((one) => { corner.copy(lead.position).sub(starter.position); const far = Math.hypot(corner.x, corner.y) || 1; one.position.set(one.userData.home.x + corner.x / far * 0.045, one.userData.home.y + corner.y / far * 0.045, one.userData.home.z); });
    if (air && air.drift && !reduced) { const at = air.points.geometry.attributes.position; for (let i = 0; i < at.count; i += 1) { let y = at.getY(i) + air.drift * dt * (0.6 + seeded(i + 7)); if (y > 5.6) y = -5.6; if (y < -5.6) y = 5.6; at.setXY(i, at.getX(i) + Math.sin(now / 900 + i) * dt * 0.12, y); } at.needsUpdate = true; }
    if (bits.visible) { let live = 0; bitState.forEach((b, i) => { b.t += dt; const on = b.t < 1.2; if (on) { live += 1; b.v.y -= 4.5 * dt; b.p.addScaledVector(b.v, dt); } m4.compose(b.p, q4.setFromAxisAngle(tumble, b.r + b.t * 7), size4.setScalar(on ? Math.min(1, (1.2 - b.t) * 3) : 0)); bits.setMatrixAt(i, m4); }); bits.instanceMatrix.needsUpdate = true; bits.visible = live > 0; }
    puffs.forEach((one) => { if (!one.visible) return; one.userData.t += dt; const k = one.userData.t / 0.6; if (k >= 1) { one.visible = false; return; } one.position.y += dt * 0.35; one.scale.setScalar(0.22 + k * 0.4); one.material.opacity = 0.9 * (1 - k); });
    notes.forEach((one) => { if (!one.visible) return; one.userData.t += dt; const k = one.userData.t / 1.1; if (k >= 1) { one.visible = false; return; } one.position.y += dt * 0.75; one.position.x += Math.sin(k * 9) * dt * 0.25; one.scale.setScalar(0.34 * Math.min(1, k * 7)); one.material.opacity = 1 - k * k; });

    aim(now);
    const near = view === 'follow' && play, ease = jump || (reduced && !near) ? 1 : 1 - Math.exp(-dt * (near ? 3.4 : 3));
    eye.lerp(goalEye, ease); look.lerp(goalLook, ease); jump = false;
    if (opening > 0) { opening = Math.max(0, opening - dt * 1.1); }
    camera.position.copy(eye); camera.position.z += opening * opening * 5; camera.lookAt(look); camera.updateMatrixWorld();
  }
  function tick(now) {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gap = now - before, dt = Math.min(0.05, Math.max(0, gap / 1000)); before = now;
    if (!wall) return;
    update(now, dt);
    renderer.render(scene, camera);
    onFrame?.();
    // An older tablet gets a lighter picture instead of a slow one.
    if (gap < 500) { frames += 1; slow += gap; }
    if (frames >= 50) { if (slow / frames > 34 && (ratio > 1 || renderer.shadowMap.enabled)) { if (ratio > 1) ratio = Math.max(1, ratio - 0.5); else { renderer.shadowMap.enabled = false; sun.castShadow = false; } const was = jump; resize(); jump = was; } canvas.dataset.draws = `${renderer.info.render.calls} ${renderer.info.render.triangles} ${Math.round(slow / frames)}ms`; frames = 0; slow = 0; }
  }
  const project = (x, y, z = 0.3) => { hit.set(x, y, z).project(camera); return { x: (hit.x + 1) / 2 * width, y: (1 - hit.y) / 2 * height }; };
  const lost = (event) => { event.preventDefault(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);

  // Small pictures of the real toys for the buttons.
  function snap(kind, skin = false) {
    const wide = skin ? 1 : 1.4;
    const model = skin ? new Group().add(new Mesh(skinShape, skinPaint(kind))) : buildPart(kit, paints, kind, { first: true, last: false, tilt: -0.3, lift: -0.16 }), set = new Scene(), light = new DirectionalLight('#fff4d8', 2.4);
    set.environment = scene.environment; set.environmentIntensity = 0.55; light.position.set(-3, 5, 6);
    set.add(model, light, new HemisphereLight('#ffffff', '#d5dcf5', 1.2));
    const [y, up, tall] = { ramp: [-0.13, 0.6, 0.74], loop: [0.1, 0.4, 0.98], music: [-0.16, 1.7, 0.76], bell: [-0.08, 0.4, 0.8], funnel: [-0.03, 0.62, 0.98], bouncer: [-0.24, 1, 0.66], wheel: [0, 0.3, 0.86], splitter: [-0.03, 0.4, 0.68], tunnel: [-0.05, 0.6, 0.78], boost: [-0.13, 0.55, 0.86], balloon: [0.03, 0.35, 1.02], cannon: [-0.04, 0.4, 0.92], marble: [0, 0.08, 0.31] }[skin ? 'marble' : kind];
    const cam = new PerspectiveCamera(2 * Math.atan(tall / 2 / 3) * 180 / Math.PI, wide, 0.1, 20);
    cam.position.set(-0.5, y + up, 3.3); if (skin) { cam.position.set(0, 0.6, 2.95); model.rotation.set(0.35, 0.5, -0.25); } cam.lookAt(0, y, skin ? 0 : 0.3);
    const px = Math.min(260, renderer.domElement.width), py = Math.round(px / wide), out = document.createElement('canvas');
    if (renderer.domElement.height < py) { renderer.setSize(Math.max(width, px / ratio), Math.max(height, py / ratio), false); jump = true; }
    out.width = px; out.height = py;
    const shadows = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    renderer.setViewport(0, 0, px / ratio, py / ratio); renderer.setScissor(0, 0, px / ratio, py / ratio); renderer.setScissorTest(true);
    renderer.clear(); renderer.render(set, cam);
    out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - py, px, py, 0, 0, px, py);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, width, height); renderer.shadowMap.enabled = shadows;
    model.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); });
    return out.toDataURL('image/webp', 0.9);
  }

  resize();
  raf = requestAnimationFrame(tick);
  return {
    setWall, setParts, setHint, setDrag, setCursor, setTrail, start, rest, poke, sparkle, snap, tickle, cellUnder,
    setSkin, setView: (next) => { view = next; },
    // The machine on top: is it under the finger, and which column is the finger over?
    overStarter: (clientX, clientY) => Boolean(size && onWall(clientX, clientY)) && Math.abs(hit.x - xOf(size, wall.start)) < 0.62 && hit.y > topOf(size) - 0.12 && hit.y < topOf(size) + 1.15,
    colUnder: (clientX, clientY) => (onWall(clientX, clientY) ? Math.max(1, Math.min(size.cols - 2, Math.round(hit.x + (size.cols - 1) / 2))) : 0),
    cellSpot: (cell) => { const at = middle(size, cell); return project(at.x, at.y); },
    cheer: () => { for (let i = 0; i < 5; i += 1) setTimeout(() => alive && sparkle((i - 2) * size.cols / 6, yOf(size, 1), 0.9, 20, 1.6), i * 130); },
    state: () => ({ playing: Boolean(play), clock, view, ratio, theme, laid: laid.size, marbles: marbles.filter((one) => one.visible).map((one) => one.position.toArray()), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() {
      alive = false; cancelAnimationFrame(raf); watcher.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', stopped); canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse((n) => { n.geometry?.dispose(); if (n.isInstancedMesh) n.dispose(); });
      for (const [, model] of shapes) model.traverse((n) => n.geometry?.dispose());
      placeOwned.forEach((thing) => thing.dispose()); owned.forEach((thing) => thing.dispose()); kit.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
