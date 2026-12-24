// Refined 3D Three.js engine for Code Cadets: Astro Sprint (Astro Bot × Mario Kart!).
// Features REAL hard-stop hazard brick walls (you must steer around or jump over!),
// directional Code Signposts (◀ / ▶ / ⬆), glowing chevron boost strips, glossy Astro-Pip,
// floating sky islands, 3D 5-point stars, speckled Dino Eggs, and checkered Finish Arch.
import * as THREE from 'three';

export const SPRINT_TRACKS = Object.freeze([
  { id: 'meadow', name: 'Rocket Skyway', backdrop: '/art/blocks/world-meadow.webp', length: 145, road: '#334155', kerbA: '#ef4444', kerbB: '#ffffff', rail: '#38bdf8', island: '#4ade80' },
  { id: 'dino', name: 'Dino Canyon', backdrop: '/art/blocks/world-dino.webp', length: 160, road: '#574238', kerbA: '#f97316', kerbB: '#fef08a', rail: '#facc15', island: '#22c55e' },
  { id: 'rainbow', name: 'Cosmic Rainbow', backdrop: '/art/blocks/world-moon.webp', length: 175, road: '#312e81', kerbA: '#38bdf8', kerbB: '#f472b6', rail: '#fde047', island: '#818cf8' },
]);

export const BOT_CHIPS = Object.freeze([
  { id: 'magnet', name: 'Star Magnet', icon: '🧲', desc: 'Pulls eggs, stars and gems right to Pip!' },
  { id: 'turbo', name: 'Turbo Boost', icon: '⚡', desc: 'Zooms super fast down the track!' },
  { id: 'jump', name: 'Super Hover', icon: '🦘', desc: 'Higher Astro jump with extra hover!' },
]);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const makeRng = (seed) => {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};

function makeStarGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 0.52 : 0.24;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
  geo.center();
  return geo;
}

// Crisp canvas texture for yellow-and-black hazard-striped LEGO brick barriers!
function makeHazardBrickTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f97316';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#1e293b';
  for (let x = -64; x < 192; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 14, 0); ctx.lineTo(x - 10, 64); ctx.lineTo(x - 24, 64);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Crisp canvas texture for glowing directional Code Signposts (◀, ▶, ⬆)!
function makeSignTexture(symbol, bgHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(8, 8, 112, 112, 24);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAstroSprintWorld(canvas, { trackId = 'meadow', chip = 'magnet', reduced = false, onPickup, onBoost, onBump, onProgress, onFinish }) {
  const track = SPRINT_TRACKS.find((t) => t.id === trackId) ?? SPRINT_TRACKS[0];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 150);

  const hemi = new THREE.HemisphereLight('#ffffff', '#38bdf8', 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fffbeb', 1.4);
  sun.position.set(12, 24, 14);
  sun.castShadow = true;
  scene.add(sun);

  const worldGroup = new THREE.Group();
  const particleGroup = new THREE.Group();
  scene.add(worldGroup, particleGroup);

  const ROAD_W = 8.6;
  const HALF_W = ROAD_W / 2 - 0.85;
  const LEN = track.length;

  const roadMat = new THREE.MeshStandardMaterial({ color: track.road, roughness: 0.36, metalness: 0.16 });
  const road = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W, 0.55, LEN + 26), roadMat);
  road.position.set(0, -0.28, -LEN / 2);
  road.receiveShadow = true;
  worldGroup.add(road);

  const underDeck = new THREE.Mesh(
    new THREE.BoxGeometry(ROAD_W - 0.6, 0.45, LEN + 26),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 }),
  );
  underDeck.position.set(0, -0.75, -LEN / 2);
  worldGroup.add(underDeck);

  // Glowing neon energy rails
  const railMat = new THREE.MeshStandardMaterial({ color: track.rail, emissive: track.rail, emissiveIntensity: 0.9, roughness: 0.18 });
  for (const sx of [-ROAD_W / 2 - 0.62, ROAD_W / 2 + 0.62]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, LEN + 24), railMat);
    rail.position.set(sx, 0.34, -LEN / 2);
    worldGroup.add(rail);
  }

  // Glowing lane dashes
  const rainbowCols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
  for (let i = 0; i < Math.floor(LEN / 4); i += 1) {
    const z = -4 - i * 4;
    const col = track.id === 'rainbow' ? rainbowCols[i % rainbowCols.length] : '#fef08a';
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 1.9), new THREE.MeshBasicMaterial({ color: col }));
    dash.position.set(0, 0.02, z);
    worldGroup.add(dash);
  }

  // Kerbs + floating scenic sky islands
  const kerbMatA = new THREE.MeshStandardMaterial({ color: track.kerbA, roughness: 0.32 });
  const kerbMatB = new THREE.MeshStandardMaterial({ color: track.kerbB, roughness: 0.32 });
  const islandTopMat = new THREE.MeshStandardMaterial({ color: track.island, roughness: 0.55 });
  const islandBaseMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 });
  const floaters = [];

  for (let i = 0; i < Math.ceil(LEN / 3) + 4; i += 1) {
    const z = 4 - i * 3;
    const mat = i % 2 === 0 ? kerbMatA : kerbMatB;
    for (const sx of [-ROAD_W / 2 - 0.3, ROAD_W / 2 + 0.3]) {
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 2.95), mat);
      kerb.position.set(sx, -0.22, z);
      worldGroup.add(kerb);
    }
    if (i % 5 === 0) {
      const sideSign = i % 10 === 0 ? -1 : 1;
      const island = new THREE.Group();
      island.position.set(sideSign * (ROAD_W / 2 + 4.8), -0.6 + (i % 3) * 0.8, z);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.8, 0.7, 14), islandTopMat);
      const rock = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.2, 10), islandBaseMat);
      rock.rotation.x = Math.PI; rock.position.y = -1.4;
      island.add(top, rock);
      if (track.id === 'rainbow') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 10, 22), railMat);
        ring.position.y = 1.4;
        island.add(ring);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.3, 8), islandBaseMat);
        trunk.position.y = 0.9;
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), islandTopMat);
        crown.position.y = 1.85;
        island.add(trunk, crown);
      }
      island.userData.baseY = island.position.y;
      island.userData.phase = i * 0.7;
      floaters.push(island);
      worldGroup.add(island);
    }
  }

  // Checkered Finish Arch
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -LEN);
  const postMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.35 });
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 5.4, 14), postMat); pL.position.set(-ROAD_W / 2, 2.7, 0);
  const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 5.4, 14), postMat); pR.position.set(ROAD_W / 2, 2.7, 0);
  gateGroup.add(pL, pR);
  const blackMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 });
  for (let cx = 0; cx < 10; cx += 1) {
    for (let cy = 0; cy < 2; cy += 1) {
      const sq = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.65, 0.4), (cx + cy) % 2 === 0 ? whiteMat : blackMat);
      sq.position.set(-4.14 + cx * 0.92, 4.6 + cy * 0.65, 0);
      gateGroup.add(sq);
    }
  }
  worldGroup.add(gateGroup);

  // Glossy Astro-Bot Pip + Turbo Kart
  const pip = new THREE.Group();
  const pearlWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.14, metalness: 0.15 });
  const astroBlue = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.18, metalness: 0.25 });
  const visorMat = new THREE.MeshStandardMaterial({ color: '#090d1e', roughness: 0.06, metalness: 0.45 });
  const cyanGlow = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#00e5ff', emissiveIntensity: 1.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.55, roughness: 0.18 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 1.55), astroBlue);
  chassis.position.set(0, 0.42, 0.05);
  chassis.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), pearlWhite);
  nose.scale.set(1.05, 0.42, 1.1);
  nose.position.set(0, 0.44, -0.58);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.34), astroBlue);
  wing.position.set(0, 0.92, 0.72);
  const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.08), cyanGlow);
  neonStrip.position.set(0, 0.92, 0.89);
  pip.add(chassis, nose, wing, neonStrip);

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.26, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.29, 12);
  rimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.72, -0.45], [0.72, -0.45], [-0.72, 0.48], [0.72, 0.48]]) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.32, wz);
    wGroup.add(new THREE.Mesh(wheelGeo, tyreMat), new THREE.Mesh(rimGeo, cyanGlow));
    wheels.push(wGroup);
    pip.add(wGroup);
  }

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.26, 8, 16), pearlWhite);
  torso.position.set(0, 0.88, 0.04);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), pearlWhite);
  head.scale.set(1.08, 0.92, 0.96);
  head.position.set(0, 1.46, 0.04);
  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14), astroBlue);
  earL.rotation.z = Math.PI / 2; earL.position.set(-0.5, 1.46, 0.04);
  const earR = earL.clone(); earR.position.x = 0.5;
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), visorMat);
  visor.scale.set(1.05, 0.65, 0.6);
  visor.position.set(0, 1.46, -0.22);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), cyanGlow);
  eyeL.position.set(-0.14, 1.48, -0.42);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.14;
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), astroBlue);
  antenna.position.set(0, 1.94, 0.04);
  const bobble = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), goldMat);
  bobble.position.set(0, 2.12, 0.04);

  const jetL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.8, 12), cyanGlow);
  jetL.rotation.x = Math.PI; jetL.position.set(-0.34, 0.0, 0.18);
  const jetR = jetL.clone(); jetR.position.x = 0.34;
  const turboFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 1.2, 12),
    new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f97316', emissiveIntensity: 1.6 }),
  );
  turboFlame.rotation.x = Math.PI / 2;
  turboFlame.position.set(0, 0.44, 1.35);
  jetL.visible = false; jetR.visible = false; turboFlame.visible = false;
  pip.add(torso, head, earL, earR, visor, eyeL, eyeR, antenna, bobble, jetL, jetR, turboFlame);
  scene.add(pip);

  // Obstacles (hazard brick walls that HARD-STOP Pip!), Code Signposts, Boost Pads, Ramps, Pickups
  const rng = makeRng(trackId === 'meadow' ? 101 : trackId === 'dino' ? 202 : 303);
  const items = [];
  const pads = [];
  const ramps = [];
  const obstacles = [];
  const particles = [];

  const hazardMat = new THREE.MeshStandardMaterial({ map: makeHazardBrickTexture(), roughness: 0.38 });
  const signLeftMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('◀', '#7c3aed') });
  const signRightMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('▶', '#7c3aed') });
  const signJumpMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('⬆', '#eab308') });

  const starGeo = makeStarGeometry();
  const starMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.75, roughness: 0.18, metalness: 0.3 });
  const eggGeo = new THREE.SphereGeometry(0.42, 16, 14);
  eggGeo.scale(0.84, 1.22, 0.84);
  const eggCols = ['#f472b6', '#38bdf8', '#4ade80', '#c084fc'];
  const gemGeo = new THREE.OctahedronGeometry(0.46, 0);
  const gemMat = new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.8, roughness: 0.12, metalness: 0.25 });

  const spawnBurst = (x, y, z, hex) => {
    if (reduced) return;
    const g = new THREE.OctahedronGeometry(0.16, 0);
    const m = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < 10; i += 1) {
      const p = new THREE.Mesh(g, m);
      p.position.set(x, y, z);
      const a = (i / 10) * Math.PI * 2;
      particles.push({ mesh: p, vx: Math.cos(a) * 3.2, vy: 2.8 + Math.random() * 2.5, vz: Math.sin(a) * 3.2, life: 0.5 });
      particleGroup.add(p);
    }
  };

  const addPickup = (kind, x, y, z) => {
    let mesh;
    let hex = '#fde047';
    if (kind === 'egg') {
      hex = eggCols[Math.floor(rng() * eggCols.length)];
      mesh = new THREE.Group();
      const shell = new THREE.Mesh(eggGeo, new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.28, roughness: 0.25 }));
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), whiteMat);
      spot.position.set(0.22, 0.12, 0.2);
      mesh.add(shell, spot);
    } else if (kind === 'gem') {
      hex = '#22d3ee';
      mesh = new THREE.Mesh(gemGeo, gemMat);
    } else {
      mesh = new THREE.Mesh(starGeo, starMat);
    }
    mesh.position.set(x, y, z);
    worldGroup.add(mesh);
    items.push({ kind, x, y, z, hex, mesh, taken: false });
  };

  for (let z = -12; z > -LEN + 10; z -= 9.5) {
    const lane = (Math.floor(rng() * 3) - 1) * 2.45;
    const roll = rng();
    if (roll < 0.22) {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.08, 3.2),
        new THREE.MeshStandardMaterial({ color: '#06b6d4', emissive: '#22d3ee', emissiveIntensity: 1.2 }),
      );
      pad.position.set(lane, 0.04, z);
      worldGroup.add(pad);
      pads.push({ x: lane, z, used: false });
      addPickup('star', lane, 0.95, z - 2.6);
      addPickup('star', lane, 0.95, z - 5.0);
    } else if (roll < 0.44) {
      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.34, 2.6),
        new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.55 }),
      );
      ramp.position.set(lane, 0.36, z);
      ramp.rotation.x = 0.25;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1, 10, 22), goldMat);
      ring.position.set(lane, 2.5, z - 3.6);
      worldGroup.add(ramp, ring);
      ramps.push({ x: lane, z });
      addPickup('egg', lane, 2.5, z - 3.6);
      addPickup('star', lane, 1.85, z - 6.0);
    } else if (roll < 0.78) {
      // SOLID Hazard Brick Wall with glowing directional Code Signpost right in front!
      const wall = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 0.95), hazardMat);
      box.position.y = 0.52;
      box.castShadow = true;
      wall.add(box);
      // LEGO studs along top of brick wall
      for (const sx of [-0.75, 0, 0.75]) {
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), goldMat);
        stud.position.set(sx, 1.1, 0);
        wall.add(stud);
      }
      wall.position.set(lane, 0, z);
      worldGroup.add(wall);
      obstacles.push({ x: lane, z, w: 2.35, h: 1.05 });

      // Glowing Code Signpost hinting Jump or Steer Left/Right!
      const signMat = lane === 0 ? signJumpMat : (lane > 0 ? signLeftMat : signRightMat);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.12), signMat);
      sign.position.set(lane, 1.75, z + 0.55);
      worldGroup.add(sign);

      addPickup('gem', lane, 2.45, z);
      const safeLane = lane === 0 ? 2.45 : 0;
      addPickup('star', safeLane, 0.95, z);
    } else {
      addPickup('egg', lane, 0.95, z);
      addPickup('gem', lane === 0 ? -2.45 : 0, 0.95, z - 2.2);
    }
  }

  const input = { left: false, right: false, forward: false, jump: false, autoGo: true };
  const state = {
    x: 0, y: 0, z: 0, vy: 0, speed: 0,
    boostTimer: 0, bounceBackTimer: 0, hoverFuel: 0.45,
    finished: false, running: true,
  };

  const baseSpeed = chip === 'turbo' ? 14.5 : 11.8;
  const jumpPower = chip === 'jump' ? 11.4 : 9.8;
  const magnetRadius = chip === 'magnet' ? 3.8 : 1.65;

  const resize = () => {
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 420;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let raf = 0;
  let last = performance.now();
  let clock = 0;

  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;

    if (state.running && !state.finished) {
      if (state.boostTimer > 0) state.boostTimer -= dt;
      if (state.bounceBackTimer > 0) state.bounceBackTimer -= dt;

      // Side steering (always responsive so you can dodge around a wall you bumped into!)
      const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      state.x = clamp(state.x + steer * dt * 8.8, -HALF_W, HALF_W);
      pip.rotation.z += (-steer * 0.28 - pip.rotation.z) * Math.min(1, dt * 10);
      pip.rotation.y += (-steer * 0.18 - pip.rotation.y) * Math.min(1, dt * 10);

      // Jump + Astro hover jets
      if (input.jump && state.y <= 0.02) {
        state.vy = jumpPower;
        state.hoverFuel = chip === 'jump' ? 0.68 : 0.48;
      }
      const hovering = input.jump && state.y > 0.15 && state.vy < 1.2 && state.hoverFuel > 0;
      if (hovering) {
        state.hoverFuel -= dt;
        state.vy = Math.max(state.vy, -0.75);
      } else {
        state.vy -= 24 * dt;
      }
      state.y = Math.max(0, state.y + state.vy * dt);
      if (state.y === 0) state.vy = 0;

      // Forward movement + HARD-STOP brick wall collision!
      const pushing = input.autoGo || input.forward;
      const targetSpeed = state.bounceBackTimer > 0
        ? -4.5
        : (pushing ? (baseSpeed + (input.forward ? 2.8 : 0) + (state.boostTimer > 0 ? 8.0 : 0)) : 0);
      state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 8);

      const nextZ = state.z - state.speed * dt;
      let blocked = false;
      for (const obs of obstacles) {
        const hitX = Math.abs(state.x - obs.x) < (obs.w / 2 + 0.52);
        const hitZ = nextZ < obs.z + 1.05 && state.z >= obs.z + 0.2;
        if (hitX && hitZ && state.y < obs.h - 0.1) {
          // REAL STOP + BOUNCE BACK! You MUST steer Left/Right or Jump over!
          blocked = true;
          state.z = obs.z + 1.35;
          state.speed = -4.2;
          state.bounceBackTimer = 0.36;
          spawnBurst(state.x, 0.9, obs.z + 0.6, '#f97316');
          onBump?.();
          break;
        }
      }
      if (!blocked) state.z = nextZ;

      jetL.visible = hovering;
      jetR.visible = hovering;
      turboFlame.visible = state.boostTimer > 0 || input.forward;
      if (turboFlame.visible) turboFlame.scale.set(1, 0.85 + Math.sin(clock * 30) * 0.35, 1);

      wheels.forEach((w) => { w.rotation.x -= state.speed * dt * 1.4; });

      for (const pad of pads) {
        if (!pad.used && state.y < 0.6 && Math.abs(state.x - pad.x) < 1.45 && Math.abs(state.z - pad.z) < 1.8) {
          pad.used = true;
          state.boostTimer = 1.5;
          spawnBurst(state.x, 0.6, state.z, '#22d3ee');
          onBoost?.();
        }
      }

      for (const ramp of ramps) {
        if (state.y < 0.8 && Math.abs(state.x - ramp.x) < 1.4 && Math.abs(state.z - ramp.z) < 1.5) {
          state.vy = jumpPower * 1.2;
          spawnBurst(state.x, 0.8, state.z, '#facc15');
          onBoost?.();
        }
      }

      for (const item of items) {
        if (item.taken) continue;
        const dist = Math.hypot(item.x - state.x, item.y - (state.y + 0.9), item.z - state.z);
        if (dist < magnetRadius) {
          item.taken = true;
          item.mesh.visible = false;
          spawnBurst(item.x, item.y, item.z, item.hex);
          onPickup?.(item.kind);
        }
      }

      onProgress?.(clamp(-state.z / LEN, 0, 1));
      if (-state.z >= LEN) {
        state.finished = true;
        spawnBurst(state.x, 2.2, state.z, '#facc15');
        spawnBurst(state.x - 1.5, 2.5, state.z, '#38bdf8');
        spawnBurst(state.x + 1.5, 2.5, state.z, '#f472b6');
        onFinish?.();
      }
    }

    if (!reduced) {
      for (const item of items) {
        if (item.taken) continue;
        item.mesh.rotation.y += dt * 2.8;
        item.mesh.position.y = item.y + Math.sin(clock * 3.8 + item.z) * 0.18;
      }
      for (const isl of floaters) {
        isl.position.y = isl.userData.baseY + Math.sin(clock * 1.4 + isl.userData.phase) * 0.35;
      }
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particleGroup.remove(p.mesh);
        particles.splice(i, 1);
      } else {
        p.vy -= 12 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 6 * dt;
        p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.5));
      }
    }

    pip.position.set(state.x, state.y, state.z);
    const targetFov = state.boostTimer > 0 || input.forward ? 66 : 58;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    }
    camera.position.set(state.x * 0.62, 4.1 + state.y * 0.45, state.z + 7.1);
    camera.lookAt(state.x * 0.4, 1.35 + state.y * 0.35, state.z - 9.0);

    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(tick);

  return {
    setInput(patch) { Object.assign(input, patch); },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.dispose();
    },
  };
}
