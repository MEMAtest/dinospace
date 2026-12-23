import {
  AmbientLight, BackSide, BufferAttribute, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Fog, Group,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Plane,
  PlaneGeometry, Quaternion, Raycaster, Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CAR_GAP, CELL, COLS, ROWS, cellAt, centre, colOf, piece, railway, rowOf, stationsFor } from './track.js';
import { bake, buildCar, buildEngine, buildRails, buildTunnel, makeKit, RAIL_TOP, starShape, unbake } from './trainModels.js';
import { alight, board, canBoard, newTrip, PETS, refill } from './trips.js';
import { trainSpeed } from './trainStore.js';

export const STOP_COLOURS = ['#ff4f6d', '#2f9bff', '#ffc21c'];
const LOOKS = {
  meadow: { sky: ['#3fa9ff', '#d9f4ff'], ground: '#86cf5f', light: '#8fd766', dark: '#83cd5b', bank: '#e8d49a', water: '#45b9f2', far: '#7cc558' },
  dino: { sky: ['#ff9a5a', '#ffe7b0'], ground: '#a8c25a', light: '#b3cc62', dark: '#a6c057', bank: '#d8a869', water: '#ff7a2f', far: '#c98f4e' },
  snow: { sky: ['#6fb4ee', '#f2faff'], ground: '#d3e3f3', light: '#e3eefa', dark: '#d2e2f3', bank: '#f7fbff', water: '#6fc4f0', far: '#c9dcee', dot: '#3d8fe0' },
  beach: { sky: ['#28b0f5', '#c9f6ff'], ground: '#ffe2a3', light: '#ffe8b1', dark: '#fbdc98', bank: '#fff3d0', water: '#2cc3dd', far: '#35bfd8', dot: '#ff7a3d' },
};
const W = COLS * CELL, D = ROWS * CELL, SPEEDS = { slow: 1.75, fast: 3.3 };
const lerp = (a, b, t) => a + (b - a) * t;
const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export function createTrainWorld(canvas, { big, reduced = false, onCell, onRelease, onStop, onBoard, onAlight, onLeave, onChuff, onFrame, onLost }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const owned = [], own = (thing) => { owned.push(thing); return thing; };
  const kit = makeKit(), toy = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.04 }));
  const stone = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: 2 }));
  const camera = new PerspectiveCamera(38, 1, 0.1, 160), eye = new Vector3(0, 12, 12), look = new Vector3();
  const land3d = new Scene(), shop = new Scene();
  const petTexture = {};
  const loader = new TextureLoader();
  for (const pet of PETS) { petTexture[pet] = own(loader.load(`/art/rescue-animals-v2/animal-${pet}.webp`)); petTexture[pet].colorSpace = SRGBColorSpace; }

  const lights = (scene) => {
    scene.add(new HemisphereLight('#ffffff', '#b7cf9a', 1.7), new AmbientLight('#ffffff', 0.35));
    const sun = new DirectionalLight('#fff4d8', 2.5);
    sun.position.set(-7, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 34 });
    sun.shadow.normalBias = 0.03;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    return sun;
  };
  const suns = [lights(land3d), lights(shop)];

  // ---- the board -------------------------------------------------------
  let land = null, scenery = null, sceneryOwned = [], deco = new Map(), hills = new Map(), starMeshes = [], railsRoot = new Group(), rails = new Map();
  land3d.add(railsRoot);
  const stopsRoot = new Group();
  land3d.add(stopsRoot);
  const tooth = (list) => list.forEach((thing) => thing.dispose());

  function groundTexture(look3) {
    const c = document.createElement('canvas'), S = 128, g = c.getContext('2d');
    c.width = COLS * S; c.height = ROWS * S;
    for (let r = 0; r < ROWS; r += 1) for (let k = 0; k < COLS; k += 1) { g.fillStyle = (r + k) % 2 ? look3.light : look3.dark; g.fillRect(k * S, r * S, S, S); }
    const paint = (width, colour) => {
      g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const cell of land.water) {
        const x = (colOf(cell) + 0.5) * S, y = (rowOf(cell) + 0.5) * S;
        const ends = [[0, 0]];
        if (land.water.includes(cell + 1) && colOf(cell) < COLS - 1) ends.push([S, 0]);
        if (land.water.includes(cell + COLS)) ends.push([0, S]);
        if ([cell + 1, cell + COLS, cell + COLS + 1].every((other) => land.water.includes(other)) && colOf(cell) < COLS - 1) ends.push([S, S]);
        if (colOf(cell) === 0) ends.push([-S, 0]);
        if (colOf(cell) === COLS - 1) ends.push([S, 0]);
        if (rowOf(cell) === 0) ends.push([0, -S]);
        if (rowOf(cell) === ROWS - 1) ends.push([0, S]);
        for (const [dx, dy] of ends) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx + 0.01, y + dy); g.stroke(); }
      }
    };
    paint(S * 1.08, look3.bank); paint(S * 0.86, look3.water);
    g.strokeStyle = '#ffffff88'; g.lineWidth = 5; g.lineCap = 'round';
    for (const cell of land.water) for (const [ox, oy] of [[0.34, 0.3], [0.62, 0.68]]) { const x = (colOf(cell) + ox) * S, y = (rowOf(cell) + oy) * S; g.beginPath(); g.moveTo(x - 15, y); g.quadraticCurveTo(x - 7, y - 9, x, y); g.quadraticCurveTo(x + 7, y + 9, x + 15, y); g.stroke(); }
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  const seeded = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function plant(id, group, seed) {
    const { cone, ball, drum, box, rock } = kit;
    if (id === 'snow') { drum(group, 0.07, 0.09, 0.3, '#8a5a34', 0, 0.15, 0, 10); for (const [r, y] of [[0.42, 0.52], [0.34, 0.82], [0.23, 1.1]]) { cone(group, r, 0.46, '#4fa37c', 0, y, 0, 12); cone(group, r * 0.72, 0.3, '#ffffff', 0, y + 0.11, 0, 12); } return; }
    if (id === 'dino') { if (seed > 0.55) { for (let i = 0; i < 7; i += 1) { const leaf = cone(group, 0.09, 0.75, i % 2 ? '#4aa34a' : '#6cc04f', Math.cos(i * 0.9) * 0.22, 0.36, Math.sin(i * 0.9) * 0.22, 6); leaf.rotation.set(Math.sin(i * 0.9) * 0.75, 0, -Math.cos(i * 0.9) * 0.75); } } else { rock(group, 0.36, '#c98a5b', 0, 0.2, 0).scale.y = 0.75; rock(group, 0.2, '#dda376', 0.36, 0.12, 0.16); } return; }
    if (id === 'beach') { if (seed > 0.4) { for (let i = 0; i < 5; i += 1) drum(group, 0.075, 0.09, 0.27, i % 2 ? '#b97f45' : '#a86f38', i * i * 0.022, 0.13 + i * 0.25, 0, 10); for (let i = 0; i < 6; i += 1) { const leaf = ball(group, 0.3, i % 2 ? '#3fae5a' : '#56c46a', 0.35 + Math.cos(i * 1.05) * 0.3, 1.3, Math.sin(i * 1.05) * 0.3); leaf.scale.set(1.15, 0.2, 0.42); leaf.rotation.set(0, -i * 1.05, -0.35, 'YXZ'); } ball(group, 0.09, '#8a5426', 0.36, 1.18, 0.1); } else { cone(group, 0.6, 0.24, '#ff5d7a', 0, 0.95, 0, 8); cone(group, 0.36, 0.17, '#ffffff', 0, 1.0, 0, 8); drum(group, 0.03, 0.03, 0.95, '#ffffff', 0, 0.47, 0, 8); box(group, 0.4, 0.04, 0.7, '#4fc3ff', 0.32, 0.03, 0.1, 0.02); } return; }
    drum(group, 0.08, 0.1, 0.42, '#9a6233', 0, 0.2, 0, 10);
    const leaf = ['#55b04a', '#6cc255', '#48a353'][Math.floor(seed * 3)];
    ball(group, 0.4, leaf, 0, 0.72, 0); ball(group, 0.28, leaf, 0.24, 0.58, 0.12); ball(group, 0.26, leaf, -0.22, 0.6, -0.1);
    if (seed > 0.5) for (let i = 0; i < 5; i += 1) ball(group, 0.055, '#ff4f55', Math.cos(i * 1.3) * 0.36, 0.7 + Math.sin(i * 2) * 0.16, Math.sin(i * 1.3) * 0.36);
  }
  function mountain(id, group) {
    const { cone, rock } = kit;
    const body = { meadow: '#7f8bb0', dino: '#8a5a3c', snow: '#a9bfe0', beach: '#d9a767' }[id];
    cone(group, 0.95, 1.9, body, 0, 0.95, 0, 7); cone(group, 0.62, 1.2, body, 0.42, 0.6, 0.35, 6).rotation.y = 0.5;
    if (id === 'dino') { cone(group, 0.34, 0.5, '#ff7a2f', 0, 1.72, 0, 7); rock(group, 0.16, '#ffd23c', 0, 1.95, 0); } else if (id !== 'beach') { cone(group, 0.42, 0.84, '#ffffff', 0, 1.49, 0, 7); }
  }
  function landmark(id, group) {
    const { ball, box, cone, drum, rock } = kit;
    if (id === 'dino') { // a friendly long neck in the middle of the valley
      ball(group, 0.95, '#6bbf59', 0, 0.95, 0).scale.set(1.35, 0.85, 0.85);
      for (let i = 0; i < 7; i += 1) ball(group, 0.36 - i * 0.022, '#6bbf59', 1 + i * 0.12, 1.25 + i * 0.27, 0);
      const head = ball(group, 0.34, '#6bbf59', 2.05, 3.05, 0); head.scale.x = 1.35;
      for (const z of [-1, 1]) { ball(group, 0.09, '#ffffff', 2.24, 3.18, z * 0.22); ball(group, 0.05, '#24305c', 2.3, 3.19, z * 0.27); for (const x of [-0.7, 0.7]) drum(group, 0.2, 0.24, 0.7, '#5aac4b', x, 0.35, z * 0.42, 14); }
      for (let i = 0; i < 6; i += 1) ball(group, 0.34 - i * 0.045, '#6bbf59', -1.2 - i * 0.2, 0.85 - i * 0.1, 0);
      for (let i = 0; i < 5; i += 1) cone(group, 0.12, 0.26, '#ffb13d', -0.75 + i * 0.36, 1.78 - Math.abs(i - 2) * 0.07, 0, 4);
      return;
    }
    if (id === 'snow') { ball(group, 0.52, '#ffffff', 0, 0.45, 0); ball(group, 0.37, '#ffffff', 0, 1.13, 0); ball(group, 0.27, '#ffffff', 0, 1.6, 0); cone(group, 0.05, 0.26, '#ff8a3d', 0, 1.6, 0.34, 8).rotation.x = Math.PI / 2; for (const x of [-1, 1]) ball(group, 0.045, '#24305c', x * 0.1, 1.68, 0.24); drum(group, 0.27, 0.27, 0.05, '#e53935', 0, 1.36, 0); drum(group, 0.2, 0.2, 0.26, '#39425f', 0, 1.95, 0); drum(group, 0.32, 0.32, 0.04, '#39425f', 0, 1.83, 0); return; }
    box(group, 1.2, 0.5, 1.2, '#f0c878', 0, 0.25, 0, 0.05); box(group, 0.7, 0.5, 0.7, '#f5d38c', 0, 0.7, 0, 0.05);
    for (const x of [-0.55, 0.55]) for (const z of [-0.55, 0.55]) { drum(group, 0.2, 0.23, 0.9, '#f5d38c', x, 0.45, z, 12); cone(group, 0.24, 0.32, '#ff5d7a', x, 1.05, z, 12); }
    drum(group, 0.02, 0.02, 0.5, '#8a5426', 0, 1.15, 0, 6); rock(group, 0.1, '#4fc3ff', 0, 1.45, 0);
  }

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
    // Sky dome, far ground, island and the painted squares.
    const dome = keep(new SphereGeometry(120, 24, 16)), top = new Color(look3.sky[0]), low = new Color(look3.sky[1]), tint = new Color(), count = dome.attributes.position.count, colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) tint.copy(low).lerp(top, Math.min(1, Math.max(0, dome.attributes.position.getY(i) / 120) * 1.7)).toArray(colours, i * 3);
    dome.setAttribute('color', new BufferAttribute(colours, 3));
    scenery.add(new Mesh(dome, keep(new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false }))));
    const far = new Mesh(keep(new CircleGeometry(118, 40)), keep(new MeshStandardMaterial({ color: look3.far, roughness: 1 })));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.62; far.receiveShadow = true; scenery.add(far);
    const island = new Mesh(keep(new RoundedBoxGeometry(W + 1.1, 0.7, D + 1.1, 4, 0.3)), keep(new MeshStandardMaterial({ color: look3.ground, roughness: 0.95 })));
    island.position.y = -0.36; island.receiveShadow = true; scenery.add(island);
    const top3 = new Mesh(keep(new PlaneGeometry(W, D)), keep(new MeshStandardMaterial({ map: keep(groundTexture(look3)), roughness: 0.92 })));
    top3.rotation.x = -Math.PI / 2; top3.receiveShadow = true; scenery.add(top3);
    const place = (make, x, z, turn = 0, scale = 1, y = 0) => { const g = new Group(); make(g); bake(g, toy); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(scale); scenery.add(g); return g; };
    // Far away hills and clouds make the world feel wide from the cab.
    for (let i = 0; i < 16; i += 1) { const a = i / 16 * Math.PI * 2 + seeded(i), r = 24 + seeded(i + 40) * 16; place((g) => (i % 3 ? plant(land.id, g, seeded(i + 9)) : mountain(land.id, g)), Math.cos(a) * r, Math.sin(a) * r * 0.9, seeded(i) * 6, i % 3 ? 2.4 : 3.6 + seeded(i + 3) * 2, -0.62); }
    for (let i = 0; i < 7; i += 1) { const a = i / 7 * Math.PI * 2 + 0.3; place((g) => { for (const [x, s] of [[0, 1], [0.95, 0.72], [-0.9, 0.66]]) kit.ball(g, 1, '#ffffff', x, 0, 0).scale.setScalar(s); g.scale.y = 0.62; }, Math.cos(a) * 34, Math.sin(a) * 32, -a, 2.1 + seeded(i) * 1.4, 12 + seeded(i + 5) * 6); }
    for (const cell of land.hills) { const c = centre(cell); hills.set(cell, place((g) => mountain(land.id, g), c.x, c.z, seeded(cell) * 0.6)); }
    if (land.blocked.length) { const mid = land.blocked.map(centre).reduce((s, c) => ({ x: s.x + c.x / land.blocked.length, z: s.z + c.z / land.blocked.length }), { x: 0, z: 0 }); const mark = place((g) => landmark(land.id, g), mid.x, mid.z, land.id === 'dino' ? 0.25 : 0.5); mark.userData.tall = 2.2; deco.set('mark', mark); }
    for (let cell = 0; cell < COLS * ROWS; cell += 1) {
      if (land.water.includes(cell) || land.hills.includes(cell) || land.blocked.includes(cell) || land.stars.includes(cell) || cell === land.guide[0] || seeded(cell + land.id.length * 31) < 0.42) continue;
      const c = centre(cell), s = seeded(cell + 5);
      deco.set(cell, place((g) => plant(land.id, g, s), c.x + (seeded(cell + 1) - 0.5) * 0.7, c.z + (seeded(cell + 2) - 0.5) * 0.7, s * 6, 0.85 + s * 0.35));
    }
    // Woods outside the board, thicker where a tall phone screen shows them.
    for (let i = 0; i < 26; i += 1) { const end = i < 14, sideways = i % 2 ? 1 : -1, x = end ? sideways * (10 + seeded(i + 60) * 8) : (seeded(i + 60) - 0.5) * 22, z = end ? (seeded(i + 80) - 0.5) * 15 : sideways * (7.8 + seeded(i + 80) * 6); deco.set(`wood${i}`, place((g) => plant(land.id, g, seeded(i + 100)), x, z, i, 1.1 + seeded(i) * 0.7, -0.62)); }
    const starGeometry = keep(starShape()), gold = keep(new MeshStandardMaterial({ color: '#ffd23c', emissive: '#ff9d00', emissiveIntensity: 0.35, roughness: 0.3 }));
    starMeshes = land.stars.map((cell) => { const mesh = new Mesh(starGeometry, gold), c = centre(cell); mesh.position.set(c.x, 0.62, c.z); mesh.castShadow = true; mesh.userData.cell = cell; scenery.add(mesh); return mesh; });
  }

  // ---- rails -----------------------------------------------------------
  let path = [], closed = false, line = null, stops = [], showGuide = false;
  const drop = (entry) => { entry.group.traverse((n) => n.geometry?.dispose()); railsRoot.remove(entry.group); };
  const dotShape = own(new CircleGeometry(0.17, 18)), dotPaint = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false }));
  const dots = new InstancedMesh(dotShape, dotPaint, COLS * ROWS * 2);
  dots.count = 0; dots.frustumCulled = false; land3d.add(dots);
  const beacon = new Mesh(own(new TorusGeometry(0.62, 0.09, 10, 34)), own(new MeshBasicMaterial({ color: '#ff4f9a', transparent: true })));
  beacon.rotation.x = -Math.PI / 2; land3d.add(beacon);
  const goal = beacon.clone(); goal.material = own(new MeshBasicMaterial({ color: '#ffe14a', transparent: true })); land3d.add(goal);

  function setTrack(nextPath, nextClosed, { quiet = false } = {}) {
    path = nextPath; closed = nextClosed;
    const seen = new Map(), now = performance.now();
    let fresh = 0;
    path.forEach((_, i) => {
      const part = piece(path, i, closed, land), key = part.key, before = rails.get(key);
      if (before) { seen.set(key, before); rails.delete(key); return; }
      const group = new Group();
      group.add(buildRails(part, land, toy));
      if (part.hill) group.add(buildTunnel(part, land, stone));
      group.children.forEach((mesh) => { const c = centre(part.cell); mesh.position.set(-c.x, 0, -c.z); });
      if (part.hill) for (const k of [3, 7]) { const top = new Group(), c = centre(part.cell), p = part.points[k]; plant(land.id, top, seeded(part.cell + k)); bake(top, toy); top.scale.setScalar(k === 3 ? 0.5 : 0.7); top.position.set(p.x - c.x, 1.8, p.z - c.z); group.add(top); }
      const c = centre(part.cell); group.position.set(c.x, 0, c.z);
      // A piece that only changed shape does not need to drop in again.
      const known = [...rails.keys()].some((old) => old.startsWith(`${part.cell}:`));
      railsRoot.add(group);
      seen.set(key, { group, born: quiet || known || reduced ? 0 : now + fresh * 45 });
      if (!known) fresh += 1;
    });
    for (const [, entry] of rails) drop(entry);
    rails = seen;
    for (const [cell, mesh] of deco) if (cell !== 'mark') mesh.userData.off = path.includes(cell);
    for (const [cell, mesh] of hills) mesh.visible = !path.includes(cell);
    starMeshes.forEach((mesh) => { const got = path.includes(mesh.userData.cell); if (got && !mesh.userData.got && !quiet) sparkle(mesh.position.x, 0.8, mesh.position.z, 14); mesh.userData.got = got; });
    line = path.length ? railway(path, closed, land) : null;
    const m = new Matrix4(), flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2), one = new Vector3(1, 1, 1), at = new Vector3();
    let n = 0;
    if (showGuide && !closed) for (let i = 0; i < land.guide.length; i += 1) {
      if (path.includes(land.guide[i])) continue;
      const part = piece(land.guide, i, true, land);
      for (const k of [2, 7]) { const p = part.points[k]; m.compose(at.set(p.x, 0.05, p.z), flat, one); dots.setMatrixAt(n, m); n += 1; }
    }
    dots.count = n; dots.instanceMatrix.needsUpdate = true;
    makeStops();
  }

  const ticketPaint = STOP_COLOURS.map((colour, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 45, 0, 7); g.fill(); g.fillStyle = colour; g.beginPath(); g.arc(48, 48, 36, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '900 52px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 48, 52);
    const map = own(new CanvasTexture(c)); map.colorSpace = SRGBColorSpace;
    return own(new SpriteMaterial({ map, depthTest: true, fog: false }));
  });
  function makeStops() {
    stopsRoot.traverse((n) => { if (n.userData.baked) n.geometry.dispose(); });
    stopsRoot.clear();
    stops = closed ? stationsFor(path, land, big ? 3 : 2) : [];
    for (const stop of stops) {
      const group = new Group(), colour = STOP_COLOURS[stop.index];
      kit.box(group, 1.7, 0.2, 0.56, '#f4ecdd', 0, 0.1, 0, 0.05); kit.box(group, 1.72, 0.06, 0.1, colour, 0, 0.19, -0.23, 0.02);
      for (const x of [-0.62, 0.62]) kit.drum(group, 0.035, 0.035, 1.35, '#ffffff', x, 0.82, -0.1, 10);
      kit.box(group, 1.75, 0.09, 0.5, colour, 0, 1.5, -0.1, 0.045); kit.box(group, 1.3, 0.09, 0.28, '#ffffff', 0, 1.57, -0.1, 0.04);
      bake(group, toy);
      const sign = new Sprite(ticketPaint[stop.index]); sign.scale.setScalar(0.62); sign.position.set(0, 1.93, -0.1); group.add(sign);
      group.position.set(stop.x + stop.nx * 0.93, 0, stop.z + stop.nz * 0.93);
      group.rotation.y = Math.atan2(stop.nx, stop.nz);
      stopsRoot.add(group);
      for (const [cell, mesh] of deco) if (cell !== 'mark' && Math.hypot(mesh.position.x - group.position.x, mesh.position.z - group.position.z) < 1.15) mesh.userData.off = true;
      stop.group = group;
    }
  }

  // ---- the train -------------------------------------------------------
  const trainRoot = new Group();
  let engine = null, cars = [], engineLook = '';
  const shopTrack = { root: new Group() };
  shop.add(shopTrack.root);
  {
    const long = Array.from({ length: 11 }, (_, i) => i), fake = { id: 'meadow', water: [], hills: [] };
    // A straight row of sleepers, longer than any train.
    for (const i of long) { const part = piece([24, 25, 26], 1, false, fake), mesh = buildRails(part, fake, toy), c = centre(25); mesh.position.set(-c.x + (i - 7) * CELL, 0, -c.z); shopTrack.root.add(mesh); }
    const plate = new Mesh(own(new CylinderGeometry(30, 30, 0.1, 48)), own(new MeshStandardMaterial({ color: '#8fd6c0', roughness: 0.95 })));
    plate.position.y = -0.06; plate.receiveShadow = true; shop.add(plate);
    shop.fog = new Fog('#d9f6ff', 17, 30);
  }
  function setTrain(look3, list) {
    const id = JSON.stringify(look3);
    if (id !== engineLook) {
      if (engine) { unbake(engine); trainRoot.remove(engine); }
      engine = bake(buildEngine(kit, look3), toy);
      engine.userData.pop = engineLook && !reduced ? performance.now() : 0;
      engineLook = id;
      trainRoot.add(engine);
    }
    while (cars.length && (cars.length > list.length || cars[cars.length - 1].userData.id !== list[cars.length - 1])) { const gone = cars.pop(); unbake(gone); trainRoot.remove(gone); }
    list.forEach((car, i) => {
      if (cars[i]) return;
      const group = bake(buildCar(kit, car, i), toy);
      group.userData.id = car;
      group.userData.slide = reduced ? 0 : performance.now();
      cars.push(group);
      trainRoot.add(group);
    });
  }
  const turnWheels = (group, moved) => group.userData.wheels.forEach((axle) => { axle.rotation.z -= moved / axle.userData.size; });
  function seat(group, s) {
    const a = line.along(s + 0.36), b = line.along(s - 0.36), dx = a.x - b.x, dz = a.z - b.z, flat = Math.hypot(dx, dz) || 1;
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
  const parking = () => cars.length * CAR_GAP / 2;
  const toNext = () => { const goalAt = (stops[nextStop].distance + parking()) % line.total; return ((goalAt - s) % line.total + line.total) % line.total; };
  function startDriving() {
    petSprites.forEach((sprite) => land3d.remove(sprite)); petSprites.clear(); hops.clear();
    riders = cars.map(() => null); waiting = [];
    trip = newTrip(stops.length, cars.length, big);
    stops.forEach((_, k) => showWaiting(k));
    s = (stops[0].distance + parking() - Math.min(5.5, line.total * 0.35) + line.total) % line.total;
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
    resting = null; going = true; sinceView = 0; nextStop = (k + 1) % stops.length;
    onLeave?.();
    setTimeout(() => { if (mode === 'drive' && trip && stops[k] && !trip.waiting[k].some(Boolean)) { trip = refill(trip, k, big); showWaiting(k); } }, 2600);
  }

  // ---- steam and sparkles ---------------------------------------------
  const puffPaint = Array.from({ length: 14 }, () => own(new MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0, roughness: 1, depthWrite: false }))), puffShape = own(new SphereGeometry(0.2, 12, 9));
  const puffs = puffPaint.map((material) => { const mesh = new Mesh(puffShape, material); mesh.visible = false; mesh.userData.t = 9; trainRoot.add(mesh); return mesh; });
  let puffAt = 0;
  function puff(size = 1) {
    if (!engine) return;
    const mesh = puffs[puffAt = (puffAt + 1) % puffs.length], c = engine.userData.chimney;
    mesh.position.copy(engine.localToWorld(new Vector3(c.x, c.y, 0))); mesh.userData = { t: 0, size }; mesh.visible = true;
  }
  const BITS = 90, bitShape = own(new RoundedBoxGeometry(0.13, 0.13, 0.03, 1, 0.01)), bits = new InstancedMesh(bitShape, own(new MeshBasicMaterial({ color: '#ffffff' })), BITS);
  const bitState = Array.from({ length: BITS }, () => ({ t: 9, p: new Vector3(), v: new Vector3(), r: 0 }));
  let bitAt = 0;
  bits.frustumCulled = false; bits.visible = false;
  for (let i = 0; i < BITS; i += 1) bits.setColorAt(i, new Color(['#ffd23c', '#ff5d7a', '#4fc3ff', '#7ee081', '#c07bff', '#ffffff'][i % 6]));
  function sparkle(x, y, z, count = 20, spread = 1) {
    if (reduced) return;
    for (let i = 0; i < count; i += 1) { const b = bitState[bitAt = (bitAt + 1) % BITS], a = Math.random() * 7; b.t = 0; b.p.set(x, y, z); b.v.set(Math.cos(a) * (0.6 + Math.random()) * spread, 2 + Math.random() * 2 * spread, Math.sin(a) * (0.6 + Math.random()) * spread); b.r = Math.random() * 6; }
    bits.visible = true;
  }

  // ---- camera ----------------------------------------------------------
  let width = 1, height = 1, goalEye = new Vector3(0, 12, 12), goalLook = new Vector3(), jump = true;
  const forward = new Vector3(), side = new Vector3(), rise = new Vector3(), delta = new Vector3(), UP = new Vector3(0, 1, 0);
  // The nearest place, along one direction, from which every point is seen.
  function frame(points, yaw, pitch, fill = 0.94) {
    forward.set(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    side.crossVectors(forward, UP).normalize(); rise.crossVectors(side, forward);
    const ty = Math.tan(camera.fov * Math.PI / 360) * fill, tx = ty * camera.aspect;
    let l = -Infinity, r = -Infinity, u = -Infinity, d = -Infinity;
    for (const p of points) { const f = p.dot(forward), x = p.dot(side), y = p.dot(rise); r = Math.max(r, x / tx - f); l = Math.max(l, -x / tx - f); u = Math.max(u, y / ty - f); d = Math.max(d, -y / ty - f); }
    const across = (r - l) / 2 * tx, upward = (u - d) / 2 * ty, away = Math.max((r + l) / 2, (u + d) / 2);
    goalEye.set(0, 0, 0).addScaledVector(side, across).addScaledVector(rise, upward).addScaledVector(forward, -away);
    goalLook.copy(goalEye).addScaledVector(forward, 10);
  }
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
    if (mode === 'track' || view === 'board' || !line || !engine) { frame(boardPoints, tall() ? Math.PI / 2 : 0, tall() ? 1.06 : 0.92, 0.97); return; }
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
  let raf = 0, before = performance.now(), slow = 0, frames = 0, ratio = Math.min(2, window.devicePixelRatio || 1), alive = true, shopRoll = 0;
  const m4 = new Matrix4(), q4 = new Quaternion(), axis = new Vector3(0.4, 1, 0.2).normalize(), size4 = new Vector3();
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
    if (mode === 'drive' && line && stops.length) {
      if (!resting) {
        const left = toNext(), was = v;
        v = trainSpeed(v, going ? SPEEDS[pace] : 0, left, dt);
        const moved = Math.min(left, v * dt);
        s = (s + moved) % line.total; chuffed += moved;
        vehicles().forEach((group) => turnWheels(group, moved));
        if (chuffed > 0.95) { chuffed = 0; puff(); onChuff?.(); }
        if (going && (left - moved < 0.02 || (left < 0.08 && v < 0.05 && was <= v))) arrive();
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
      if (engine.userData.blink) engine.userData.blink.visible = Math.floor(now / 260) % 2 === 0;
    }
    puffs.forEach((mesh) => { const u = mesh.userData; if (!mesh.visible) return; u.t += dt; const k = u.t / 1.5; if (k >= 1) { mesh.visible = false; return; } mesh.position.y += dt * (1.1 - k * 0.6); mesh.scale.setScalar((0.6 + k * 1.05) * (u.size ?? 1)); mesh.material.opacity = 0.95 * (1 - k * k); });
    if (bits.visible) { let live = 0; bitState.forEach((b, i) => { b.t += dt; const on = b.t < 1.4; if (on) { live += 1; b.v.y -= 6.5 * dt; b.p.addScaledVector(b.v, dt); } m4.compose(b.p, q4.setFromAxisAngle(axis, b.r + b.t * 7), size4.setScalar(on ? Math.min(1, (1.4 - b.t) * 3) : 0)); bits.setMatrixAt(i, m4); }); bits.instanceMatrix.needsUpdate = true; bits.visible = live > 0; }
    aim();
    sinceView += dt;
    const ease = jump || reduced ? 1 : inCab() ? Math.min(1, dt * (sinceView < 0.9 ? 6 : 60)) : 1 - Math.exp(-dt * (mode === 'drive' && view !== 'board' ? 2.6 : 4.5));
    eye.lerp(goalEye, ease); look.lerp(goalLook, ease); jump = false;
    camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld();
    for (const [, mesh] of deco) mesh.visible = !mesh.userData.off && !inTheWay(mesh);
    for (const [cell, mesh] of hills) mesh.visible = !path.includes(cell) && !inTheWay(mesh);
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
    if (trainRoot.parent !== scene) { scene.add(trainRoot, bits); jump = true; }
    trainRoot.visible = next !== 'track';
    puffs.forEach((mesh) => { mesh.visible = false; });
    if (next !== 'drive') { petSprites.forEach((sprite) => { sprite.visible = false; }); trip = null; resting = null; going = false; v = 0; if (next !== 'track') view = 'board'; }
    vehicles().forEach((group) => { if (group) { group.userData.pop = 0; group.userData.slide = 0; } });
    if (next === 'drive') startDriving();
  }

  // Small pictures of the real toys for the buttons.
  function snap(kind, value) {
    const group = kind === 'car' ? buildCar(kit, value, 0) : buildEngine(kit, value.engine);
    const set = new Scene(); set.add(group, new HemisphereLight('#ffffff', '#c9d6f5', 2.3)); const sun = new DirectionalLight('#fff4d8', 2.4); sun.position.set(-3, 6, 5); set.add(sun);
    const cam = new PerspectiveCamera(26, 1, 0.1, 40), focus = { top: [0.12, 1.02, 1.75], wheels: [0.05, 0.28, 2.1] }[value.focus] ?? [0.03, 0.62, 3.75];
    cam.position.set(focus[0] + focus[2] * 0.42, focus[1] + focus[2] * 0.22, focus[2]); cam.lookAt(focus[0], focus[1], 0);
    const px = Math.min(240, renderer.domElement.width, renderer.domElement.height), out = document.createElement('canvas');
    out.width = out.height = px;
    const shadows = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    renderer.setViewport(0, 0, px / ratio, px / ratio); renderer.setScissor(0, 0, px / ratio, px / ratio); renderer.setScissorTest(true);
    renderer.clear(); renderer.render(set, cam);
    out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, px, px);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, width, height); renderer.shadowMap.enabled = shadows;
    return out.toDataURL('image/webp', 0.9);
  }

  resize();
  raf = requestAnimationFrame(tick);
  return {
    setLand, setTrack, setTrain, setMode, snap, boardPet, leave, sparkle, project,
    setGuide: (on) => { showGuide = on; },
    setMax: (n) => { maxCars = n; },
    setGoing: (on) => { going = on; if (on && resting) leave(); },
    setPace: (next) => { pace = next; },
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
