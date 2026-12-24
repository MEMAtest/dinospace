// What moves on "my own" railway besides the trains: the people and animals,
// their thought bubbles, the station signs and the level crossings. Each kind
// of figure is one shape drawn many times, so a full board stays quick.
import {
  CanvasTexture, Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, SphereGeometry,
  SRGBColorSpace, Vector3,
} from 'three';
import { bake, Painter } from './trainModels.js';
import { newCrossing, stepCrossing, trainNear } from './freeCross.js';
import { HOP, MAX_PEOPLE, SIGN_COLOURS } from './freeRiders.js';
import { CELL, centre, LIFT, riseAt, SIDES, SIZE } from './freeTrack.js';

const PEOPLE_SIZE = 1.35, RIDER_SIZE = 0.95, TILES = 8, TILE = 128;

// Deck, rails and posts for a line which has left the ground.
export function buildRaised(kit, part, material, deck) {
  const brush = new Painter(), { points } = part;
  brush.sweep(points, [[-0.66, -0.12], [-0.66, 0.015], [0.66, 0.015], [0.66, -0.12]], '#c98a4b', { caps: false });
  for (const side of [-1, 1]) brush.sweep(points, [[side * 0.66 - 0.05, 0], [side * 0.66 - 0.05, 0.14], [side * 0.66 + 0.05, 0.14], [side * 0.66 + 0.05, 0]], '#e5483f', { caps: false });
  const made = [brush.mesh(material).geometry], posts = new Group();
  // Trestle legs under a ramp; a bridge stands on four stout pillars.
  if (!deck) for (const i of [2, 7]) for (const side of [-1, 1]) {
    const p = points[i], size = Math.hypot(p.dx, p.dz), high = p.y - 0.08;
    if (high > 0.12) kit.pane(posts, 0.13, high, 0.13, '#9a6233', p.x + p.dz / size * side * 0.58, high / 2, p.z - p.dx / size * side * 0.58);
  }
  return { geometry: made, posts };
}
export function pillars(kit, group, cell) {
  const c = centre(cell);
  for (const x of [-0.76, 0.76]) for (const z of [-0.76, 0.76]) { kit.pane(group, 0.24, LIFT - 0.1, 0.24, '#b7b3c9', c.x + x, (LIFT - 0.1) / 2, c.z + z); kit.pane(group, 0.32, 0.1, 0.32, '#e5483f', c.x + x, LIFT - 0.05, c.z + z); }
}

// ---- figures -------------------------------------------------------------
const eyes = (k, g, y, z, gap = 0.04) => { for (const x of [-gap, gap]) k.ball(g, 0.018, '#24305c', x, y, z); };
export const FIGURES = [
  ...['#2f9bff', '#e53935'].map((shirt, i) => (k, g) => {
    for (const x of [-0.05, 0.05]) k.drum(g, 0.035, 0.035, 0.16, '#39425f', x, 0.08, 0, 6);
    k.drum(g, 0.08, 0.13, 0.26, shirt, 0, 0.29, 0, 8); k.ball(g, 0.13, i ? '#8d5a3a' : '#c68a5e', 0, 0.54, 0); k.ball(g, 0.12, '#3b2a1a', 0, 0.6, -0.04);
    for (const x of [-0.14, 0.14]) k.ball(g, 0.045, shirt, x, 0.32, 0.02);
    eyes(k, g, 0.56, 0.125);
  }),
  (k, g) => { // a bunny
    k.ball(g, 0.15, '#ffffff', 0, 0.17, 0); k.ball(g, 0.13, '#ffffff', 0, 0.4, 0.02); k.ball(g, 0.03, '#ff8fb8', 0, 0.38, 0.15);
    for (const x of [-0.06, 0.06]) { const ear = k.ball(g, 0.05, '#ffffff', x, 0.63, 0); ear.scale.y = 2.6; const in1 = k.ball(g, 0.025, '#ff8fb8', x, 0.63, 0.045); in1.scale.y = 3.2; k.ball(g, 0.055, '#ffffff', x * 1.4, 0.05, 0.09); }
    eyes(k, g, 0.44, 0.13, 0.05);
  },
  (k, g) => { // a bear
    k.ball(g, 0.17, '#d98a3d', 0, 0.18, 0); k.ball(g, 0.1, '#ffe1b8', 0, 0.16, 0.1); k.ball(g, 0.15, '#d98a3d', 0, 0.45, 0); k.ball(g, 0.065, '#ffe1b8', 0, 0.41, 0.12); k.ball(g, 0.025, '#3b2a1a', 0, 0.43, 0.185);
    for (const x of [-0.11, 0.11]) { k.ball(g, 0.06, '#d98a3d', x, 0.58, 0); k.ball(g, 0.065, '#d98a3d', x * 0.9, 0.05, 0.08); }
    eyes(k, g, 0.49, 0.14, 0.055);
  },
];

// Who crosses the road in each land. Each faces +z, the way it walks.
function crosser(k, g, land) {
  const legs = (colour, wide = 0.1, long = 0.12) => { for (const x of [-wide, wide]) for (const z of [-long, long]) k.drum(g, 0.035, 0.035, 0.16, colour, x, 0.08, z, 6); };
  if (land === 'city') { k.box(g, 0.4, 0.2, 0.66, '#ffc928', 0, 0.21, 0); k.box(g, 0.36, 0.18, 0.34, '#ffc928', 0, 0.39, -0.03); k.pane(g, 0.37, 0.11, 0.3, '#bfeaff', 0, 0.4, -0.03); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) k.ball(g, 0.09, '#2d3450', x, 0.1, z); }
  else if (land === 'meadow') { legs('#3b3346'); k.ball(g, 0.2, '#ffffff', 0, 0.3, -0.05); k.ball(g, 0.14, '#ffffff', 0, 0.36, 0.08); k.ball(g, 0.11, '#3b3346', 0, 0.44, 0.24); }
  else if (land === 'dino') { legs('#4f9a3f'); k.ball(g, 0.19, '#6bbf59', 0, 0.3, -0.05); k.ball(g, 0.1, '#6bbf59', 0, 0.48, 0.17); k.ball(g, 0.12, '#6bbf59', 0, 0.62, 0.24); for (let i = 0; i < 3; i += 1) k.cone(g, 0.05, 0.13, '#ffb13d', 0, 0.52 - i * 0.04, -0.05 - i * 0.1, 4); k.ball(g, 0.1, '#6bbf59', 0, 0.26, -0.25); }
  else if (land === 'snow') { const body = k.ball(g, 0.17, '#2d3450', 0, 0.29, 0); body.scale.y = 1.35; k.ball(g, 0.13, '#ffffff', 0, 0.26, 0.08); k.ball(g, 0.13, '#2d3450', 0, 0.57, 0); k.cone(g, 0.04, 0.11, '#ff9f3d', 0, 0.54, 0.16, 6).rotation.x = Math.PI / 2; for (const x of [-0.08, 0.08]) k.ball(g, 0.06, '#ff9f3d', x, 0.04, 0.07); }
  else if (land === 'beach') { k.ball(g, 0.2, '#ff5d4f', 0, 0.17, 0).scale.y = 0.6; for (const x of [-1, 1]) { k.ball(g, 0.08, '#ff5d4f', x * 0.27, 0.23, 0.16); for (const z of [-0.09, 0.04]) k.pane(g, 0.18, 0.035, 0.035, '#d9443c', x * 0.24, 0.08, z); k.ball(g, 0.045, '#ffffff', x * 0.08, 0.35, 0.1); k.ball(g, 0.025, '#24305c', x * 0.08, 0.35, 0.14); } }
  else if (land === 'jungle') { legs('#ff9a2e'); k.ball(g, 0.18, '#ff9a2e', 0, 0.28, -0.04); for (const z of [-0.1, 0.02]) k.hoop(g, 0.17, 0.018, '#3b2a1a', 0, 0.28, z); k.ball(g, 0.15, '#ff9a2e', 0, 0.43, 0.18); k.ball(g, 0.07, '#fff3df', 0, 0.39, 0.3); for (const x of [-0.1, 0.1]) k.ball(g, 0.05, '#ff9a2e', x, 0.57, 0.16); }
  else if (land === 'moon') { k.box(g, 0.4, 0.14, 0.52, '#f2f4fb', 0, 0.22, 0); for (const x of [-0.22, 0.22]) for (const z of [-0.19, 0, 0.19]) k.ball(g, 0.085, '#39425f', x, 0.1, z); k.ball(g, 0.15, '#7ee081', 0, 0.42, 0); k.ball(g, 0.06, '#ffffff', 0, 0.45, 0.13); k.ball(g, 0.03, '#24305c', 0, 0.45, 0.18); }
  else { k.drum(g, 0.11, 0.16, 0.28, '#c47a3d', 0, 0.28, 0, 8); k.ball(g, 0.15, '#c47a3d', 0, 0.56, 0); for (const x of [-0.08, 0.08]) { k.drum(g, 0.05, 0.05, 0.16, '#c47a3d', x, 0.08, 0, 6); k.ball(g, 0.055, '#c47a3d', x * 2.3, 0.33, 0); } k.ball(g, 0.035, '#ffffff', 0, 0.32, 0.13); k.ball(g, 0.035, '#ff5d8f', 0, 0.22, 0.15); eyes(k, g, 0.59, 0.14, 0.055); }
}

export function makeLife({ kit, own, toy, scene, picture }) {
  const one = (make) => { const g = new Group(); make(g); bake(g, toy); const { geometry } = g.children[0]; return own(geometry); };
  const instanced = (geometry, material, many) => { const mesh = new InstancedMesh(geometry, material, many); mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const figures = FIGURES.map((make) => instanced(one((g) => make(kit, g)), toy, MAX_PEOPLE));
  const hands = instanced(one((g) => { kit.drum(g, 0.03, 0.03, 0.24, '#ffd2a8', 0, 0.12, 0, 6); kit.ball(g, 0.07, '#ffd2a8', 0, 0.27, 0); }), toy, MAX_PEOPLE);
  const m4 = new Matrix4(), q4 = new Quaternion(), turn = new Quaternion(), up = new Vector3(0, 1, 0), forth = new Vector3(0, 0, 1), spot = new Vector3(), size = new Vector3();
  const place = (mesh, i, x, y, z, yaw = 0, s = 1, lean = 0) => {
    q4.setFromAxisAngle(up, yaw);
    if (lean) q4.multiply(turn.setFromAxisAngle(forth, lean));
    mesh.setMatrixAt(i, m4.compose(spot.set(x, y, z), q4, size.setScalar(s)));
  };

  // ---- bubbles and signs: little pictures which always face the camera ----
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = TILES * TILE;
  const atlas = own(new CanvasTexture(sheet));
  atlas.colorSpace = SRGBColorSpace; atlas.generateMipmaps = true;
  const paper = own(new MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  paper.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute vec2 tile;\n${shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = uv / ${TILES}.0 + tile;`)}`;
  };
  const cardShape = own(new PlaneGeometry(1, 1)), tiles = new InstancedBufferAttribute(new Float32Array((MAX_PEOPLE * 2) * 2), 2);
  cardShape.setAttribute('tile', tiles);
  const cards = instanced(cardShape, paper, MAX_PEOPLE * 2);
  cards.renderOrder = 10;
  const drawn = new Map(), photos = new Map();
  let nextTile = 0, land = null;
  function tileFor(id, paint) {
    if (drawn.has(id)) return drawn.get(id);
    const at = nextTile++ % (TILES * TILES), col = at % TILES, row = Math.floor(at / TILES), g = sheet.getContext('2d');
    g.save(); g.translate(col * TILE, row * TILE); g.clearRect(0, 0, TILE, TILE); paint(g); g.restore();
    atlas.needsUpdate = true;
    const uv = [col / TILES, 1 - (row + 1) / TILES];
    drawn.set(id, uv);
    return uv;
  }
  const photo = (kind) => { if (!photos.has(kind)) photos.set(kind, picture(kind)); return photos.get(kind); };
  const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // A station's sign is a square board on a post.
  const board3 = (g, x, y, w, h, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, 20); g.fill(); };
  const signTile = ({ kind, colour }) => tileFor(`sign ${kind} ${colour}`, (g) => {
    g.fillStyle = '#39425f'; g.fillRect(57, 96, 14, 32);
    board3(g, 10, 2, 108, 106, '#ffffff'); board3(g, 15, 7, 98, 96, SIGN_COLOURS[colour]); board3(g, 26, 18, 76, 74, '#f4fbff');
    g.beginPath(); g.roundRect(26, 18, 76, 74, 16); g.clip(); g.drawImage(photo(kind), 16, 7, 96, 96);
  });
  // A wish is a cloud with little puffs under it, coming from somebody's head.
  const bubbleTile = (sign) => tileFor(sign ? `wish ${sign.kind} ${sign.colour}` : 'wish ride', (g) => {
    const puffs = [[64, 52, 46], [34, 58, 27], [94, 58, 27], [46, 32, 27], [84, 32, 27], [64, 76, 27]];
    for (const [x, y, r] of [[28, 116, 8], [40, 100, 12]]) { disc(g, x, y, r + 4, '#24305c'); disc(g, x, y, r, '#ffffff'); }
    for (const [x, y, r] of puffs) disc(g, x, y, r + 4, '#24305c');
    for (const [x, y, r] of puffs) disc(g, x, y, r, '#ffffff');
    if (sign) {
      board3(g, 28, 17, 72, 72, SIGN_COLOURS[sign.colour]); board3(g, 36, 25, 56, 56, '#f4fbff');
      g.save(); g.beginPath(); g.roundRect(36, 25, 56, 56, 12); g.clip(); g.drawImage(photo(sign.kind), 28, 17, 72, 72); g.restore();
      return;
    }
    // Round and round: just going for a ride.
    g.strokeStyle = '#2f9bff'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.arc(64, 52, 28, 0.5, 5.6); g.stroke();
    g.fillStyle = '#2f9bff'; g.beginPath(); g.moveTo(100, 38); g.lineTo(94, 64); g.lineTo(76, 44); g.fill();
  });

  // ---- level crossings -----------------------------------------------------
  const armShape = one((g) => { for (let i = 0; i < 6; i += 1) kit.pane(g, 0.22, 0.14, 0.11, i % 2 ? '#ffffff' : '#e5483f', 0.11 + i * 0.22, 0, 0); });
  const arms = instanced(armShape, toy, SIZE), lamps = instanced(own(new SphereGeometry(0.14, 8, 6)), own(new MeshBasicMaterial({ color: '#ffffff' })), SIZE);
  let walkers = null;
  const crossings = new Map(), red = new Color('#ff2f45'), off = new Color('#5b2730');

  // ---- where everybody is ----------------------------------------------------
  const seen = new Map(); // id -> { at, from, state }
  let clock = 0;
  const platform = (cell, side, x, z = 0) => {
    const c = centre(cell), way = SIDES[side], yaw = Math.atan2(way.x, way.z), out = 0.9 + z;
    return { x: c.x + way.x * out + Math.cos(yaw) * x, y: 0.2, z: c.z + way.z * out - Math.sin(yaw) * x, yaw };
  };

  return {
    setLand(next) {
      land = next; drawn.clear(); photos.clear(); nextTile = 0; crossings.clear(); seen.clear();
      if (walkers) { scene.remove(walkers); walkers.geometry.dispose(); walkers.dispose(); }
      const g = new Group(); crosser(kit, g, land); bake(g, toy);
      walkers = instanced(g.children[0].geometry, toy, SIZE);
    },
    // From above, a bubble is never hidden; from the driver's seat it can be.
    hideBehind: (yes) => { paper.depthTest = yes; },
    // `seatOf(person)` says where on a train somebody sits, or null if hidden.
    step(dt, { board, sim, signs, crowd, beside, seatOf, camera, reduced, cards: closer = 1 }) {
      // A board full of stations gets smaller pictures, so the people still show.
      const shrink = closer * (Object.keys(signs).length > 6 ? 0.72 : 1);
      clock += dt;
      const counts = figures.map(() => 0), waiting = {}, cheering = {}, spots = [];
      let hand = 0, card = 0;
      const billboard = (x, y, z, s, uv) => { cards.setMatrixAt(card, m4.compose(spot.set(x, y, z), camera.quaternion, size.setScalar(s * shrink))); tiles.setXY(card, uv[0], uv[1]); card += 1; };
      const asked = new Set();
      // Signs go to the left and wishes to the right, however the board is turned.
      const aside = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.72 * shrink);
      for (const person of crowd?.people ?? []) {
        let at, s = PEOPLE_SIZE, lift = 0, lean = 0;
        const last = seen.get(person.id) ?? { state: '' };
        if (person.state !== last.state) last.from = last.at ?? null;
        last.state = person.state;
        seen.set(person.id, last);
        if (person.state === 'ride' || person.state === 'on') {
          const seat = seatOf(person);
          if (!seat) { last.at = null; continue; }
          at = seat; s = RIDER_SIZE;
          if (!reduced) lift = Math.abs(Math.sin(clock * 3 + person.id)) * 0.04;
        } else if (person.state === 'cheer' || person.state === 'off') {
          const n = cheering[person.at] = (cheering[person.at] ?? -1) + 1;
          at = platform(person.at, beside(person.at), -0.55 + (n % 4) * 0.42, 0.34);
          if (person.state === 'cheer' && !reduced) lift = Math.abs(Math.sin(person.t * 8)) * 0.35;
        } else {
          const n = waiting[person.at] = (waiting[person.at] ?? -1) + 1;
          at = platform(person.at, beside(person.at), 0.02 + n * 0.5);
          if (person.state === 'wave' && !reduced) lift = Math.abs(Math.sin(person.t * 7)) * 0.18;
          else if (!reduced) lift = Math.max(0, Math.sin(clock * 2 + person.id * 1.7)) * 0.04;
        }
        if ((person.state === 'on' || person.state === 'off') && last.from && !reduced) {
          const k = Math.min(1, person.t / HOP);
          at = { x: last.from.x + (at.x - last.from.x) * k, y: last.from.y + (at.y - last.from.y) * k + Math.sin(k * Math.PI) * 0.9, z: last.from.z + (at.z - last.from.z) * k, yaw: at.yaw };
        }
        last.at = { x: at.x, y: at.y, z: at.z };
        const kind = person.look % figures.length;
        // Riders turn to look out of the side the camera is on.
        const yaw = person.state === 'ride' ? Math.atan2(camera.position.x - at.x, camera.position.z - at.z) : at.yaw;
        if (person.state === 'wave') lean = Math.sin(person.t * 7) * 0.12;
        place(figures[kind], counts[kind]++, at.x, at.y + lift, at.z, yaw, s, lean);
        if (person.state === 'wave' || person.state === 'cheer') for (const way of person.state === 'cheer' ? [-1, 1] : [1]) if (hand < MAX_PEOPLE) place(hands, hand++, at.x + Math.cos(yaw) * way * 0.22, at.y + lift + 0.36, at.z - Math.sin(yaw) * way * 0.22, yaw, PEOPLE_SIZE, -way * (0.5 + Math.sin(person.t * 11) * 0.4));
        spots.push({ id: person.id, state: person.state, x: at.x, y: at.y + 0.45, z: at.z });
        if ((person.state === 'wait' || person.state === 'wave') && !asked.has(person.at) && card < MAX_PEOPLE) {
          if (person.state === 'wait' && crowd.people.some((other) => other.at === person.at && other.state === 'wave')) continue;
          asked.add(person.at);
          const big = person.state === 'wave' ? 2.8 : 1.9;
          const middle = platform(person.at, beside(person.at), 0);
          billboard(middle.x + aside.x, 1.5 + big / 2, middle.z + aside.z, big, bubbleTile(person.to === null ? null : signs[person.to]));
        }
      }
      for (const id of seen.keys()) if (!crowd?.people.some((person) => person.id === id)) seen.delete(id);
      for (const [cell, sign] of Object.entries(signs)) {
        if (board.things[cell] !== 'station' || card >= MAX_PEOPLE * 2) continue;
        const at = platform(Number(cell), beside(Number(cell)), 0);
        billboard(at.x - aside.x, 2.15, at.z - aside.z, 1.6, signTile(sign));
      }
      figures.forEach((mesh, i) => { mesh.count = counts[i]; mesh.instanceMatrix.needsUpdate = true; });
      hands.count = hand; hands.instanceMatrix.needsUpdate = true;
      cards.count = card; cards.instanceMatrix.needsUpdate = true; tiles.needsUpdate = true;

      let n = 0;
      for (const key of crossings.keys()) if (board.things[key] !== 'crossing') crossings.delete(key);
      for (const [key, thing] of Object.entries(board.things)) {
        if (thing !== 'crossing') continue;
        const cell = Number(key), c = centre(cell);
        if (!crossings.has(key)) crossings.set(key, newCrossing());
        const state = stepCrossing(crossings.get(key), trainNear(board, sim, cell), dt);
        // The road runs across the rails.
        const yaw = board.mask[cell] & 2 ? 0 : Math.PI / 2, cos = Math.cos(yaw), sin = Math.sin(yaw);
        const world = (x, z) => [c.x + x * cos + z * sin, c.z - x * sin + z * cos];
        const rise = riseAt(board, cell, null, null, 0.5, CELL);
        for (const [i, end] of [-1, 1].entries()) {
          const [x, z] = world(-end * 0.68, end * 0.72);
          place(arms, n * 2 + i, x, rise + 0.56, z, yaw + (end > 0 ? 0 : Math.PI), 1, (1 - state.arm) * 1.45);
          lamps.setMatrixAt(n * 2 + i, m4.compose(spot.set(x, rise + 1.14, z), q4.identity(), size.setScalar(1)));
          lamps.setColorAt(n * 2 + i, state.shut && Math.floor(clock * 3 + i) % 2 ? red : off);
        }
        const [x, z] = world(0.22, state.p);
        place(walkers, n, x, 0.08 + (reduced ? 0 : Math.abs(Math.sin(state.p * 16)) * 0.05), z, yaw + (state.way > 0 ? 0 : Math.PI), 1.15);
        n += 1;
      }
      arms.count = lamps.count = n * 2;
      if (walkers) { walkers.count = n; walkers.instanceMatrix.needsUpdate = true; }
      arms.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
      if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
      return spots;
    },
    crossings,
    dispose() { [...figures, hands, cards, arms, lamps, walkers].forEach((mesh) => mesh?.dispose()); walkers?.geometry.dispose(); },
  };
}
