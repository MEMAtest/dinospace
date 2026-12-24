// Interactive Three.js 3D Build Lab: transparent canvas over Nano Banana world
// backdrops, distinct 3D world props, in-place block editing, exploring LEGO
// Mini Figures, drivable wheeled creations, and launchable rockets!
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MAX_HEIGHT, PIECE_BY_ID, WORLD_BY_ID, pieceCells } from './blockCatalog.js';
import { createPieceMesh, pieceWorldCenter } from './blockModels.js';
import { canPlace, creationAbilities } from './blockStore.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createBlockWorld(canvas, { gridSize = 12, reduced = false, onPlace, onErase, onPaint, onSelectBlock, onTouch }) {
  // alpha: true so each world's lush Nano Banana backdrop shines behind the 3D board!
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);

  // Soft storybook lighting
  const hemi = new THREE.HemisphereLight('#ffffff', '#9bc963', 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fffbeb', 1.25);
  sun.position.set(11, 19, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 50;
  const d = gridSize * 0.9;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.001;
  scene.add(sun);

  const nightGlow = new THREE.PointLight('#fde047', 0, 18);
  nightGlow.position.set(0, 3.8, 0);
  scene.add(nightGlow);

  // Scene hierarchy
  const worldDecor = new THREE.Group();
  const baseGroup = new THREE.Group();
  const creationPivot = new THREE.Group();
  const blockGroup = new THREE.Group();
  creationPivot.add(blockGroup);
  const explorerGroup = new THREE.Group();
  const blueprintGroup = new THREE.Group();
  const arrowGroup = new THREE.Group();
  const particleGroup = new THREE.Group();
  scene.add(worldDecor, baseGroup, creationPivot, explorerGroup, blueprintGroup, arrowGroup, particleGroup);

  // Bouncing golden guide arrow for Build Challenges
  const arrowMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.35, roughness: 0.25 });
  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 10), arrowMat);
  arrowShaft.position.y = 0.55;
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 12), arrowMat);
  arrowHead.rotation.x = Math.PI;
  arrowHead.position.y = 0.22;
  arrowGroup.add(arrowShaft, arrowHead);
  arrowGroup.visible = false;

  // Floating 3D diorama baseplate with chunky soil/stone underside
  const plateGeo = new THREE.BoxGeometry(gridSize, 0.52, gridSize);
  const plateMat = new THREE.MeshStandardMaterial({ color: '#9bc963', roughness: 0.52 });
  const plateMesh = new THREE.Mesh(plateGeo, plateMat);
  plateMesh.position.y = -0.26;
  plateMesh.receiveShadow = true;
  plateMesh.userData.isBaseplate = true;
  baseGroup.add(plateMesh);

  const rimGeo = new THREE.BoxGeometry(gridSize + 0.56, 0.52, gridSize + 0.56);
  const rimMat = new THREE.MeshStandardMaterial({ color: '#8d6e4e', roughness: 0.68 });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = -0.52;
  rimMesh.receiveShadow = true;
  baseGroup.add(rimMesh);

  // Crisp studded grid across the baseplate
  const baseStudGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12);
  const baseStudMat = new THREE.MeshStandardMaterial({ color: '#9bc963', roughness: 0.44 });
  const baseStuds = new THREE.InstancedMesh(baseStudGeo, baseStudMat, gridSize * gridSize);
  baseStuds.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let gx = 0; gx < gridSize; gx += 1) {
    for (let gz = 0; gz < gridSize; gz += 1) {
      dummy.position.set(gx - gridSize / 2 + 0.5, 0.05, gz - gridSize / 2 + 0.5);
      dummy.updateMatrix();
      baseStuds.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
  }
  baseStuds.instanceMatrix.needsUpdate = true;
  baseGroup.add(baseStuds);

  // State
  let currentWorldId = 'river';
  let isNight = false;
  let playMode = false;
  let tool = 'build';
  let selectedKind = 'cube';
  let selectedColour = 'cream';
  let selectedRot = 0;
  let selectedBlockId = null;
  let blocksData = [];
  let abilities = creationAbilities([]);
  let arrowBaseY = 2;

  // Interactive Test mode state (driving & rocket launch + exploring LEGO people)
  const drive = { forward: 0, turn: 0, x: 0, z: 0, angle: 0, manualUsed: false };
  let launchActive = false;
  const explorers = [];

  // Real GLTF Planet loader for crisp photorealistic Earth & Saturn (zero lumpy bubbles!)
  const gltfLoader = new GLTFLoader();
  let earthCache = null;
  let saturnCache = null;
  const adventureGroup = new THREE.Group();
  scene.add(adventureGroup);
  let trainActive = false;
  let trainMesh = null;
  let trainZ = 0;
  const adventureEggs = [];
  const blockMeshes = new Map();
  const popAnims = new Map();
  const particles = [];

  let previewMesh = null;
  let previewTarget = null;

  // Selection highlight box for Edit / Erase / Paint
  const highlightBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 1.12, 1.12),
    new THREE.MeshBasicMaterial({ color: '#facc15', wireframe: true, transparent: true, opacity: 0.92 }),
  );
  highlightBox.visible = false;
  scene.add(highlightBox);

  const cam = {
    theta: Math.PI / 5.2,
    phi: 1.0,
    radius: gridSize * 1.56,
    targetTheta: Math.PI / 5.2,
    targetPhi: 1.0,
    targetRadius: gridSize * 1.56,
    lookY: 1.5,
  };

  const updateCamera = () => {
    const r = cam.radius;
    camera.position.set(
      Math.sin(cam.phi) * Math.sin(cam.theta) * r,
      Math.cos(cam.phi) * r + cam.lookY,
      Math.sin(cam.phi) * Math.cos(cam.theta) * r,
    );
    camera.lookAt(0, cam.lookY, 0);
  };
  updateCamera();

  // Compute surface height at any world (wx, wz) so LEGO explorers can climb onto the creation!
  const surfaceHeightAt = (wx, wz) => {
    const gx = Math.floor(wx + gridSize / 2);
    const gz = Math.floor(wz + gridSize / 2);
    let top = 0;
    for (const block of blocksData) {
      for (const [dx, dy, dz] of pieceCells(block.kind, block.rot)) {
        if (block.x + dx === gx && block.z + dz === gz) {
          top = Math.max(top, block.y + dy + 1);
        }
      }
    }
    return top;
  };

  // Spawn friendly little LEGO Explorer Mini Figures in Test mode!
  const clearExplorers = () => {
    while (explorerGroup.children.length) explorerGroup.remove(explorerGroup.children[0]);
    explorers.length = 0;
  };

  const spawnExplorers = () => {
    clearExplorers();
    const outfits = ['red', 'blue', 'purple'];
    const half = gridSize / 2 - 1;
    for (let i = 0; i < 3; i += 1) {
      const fig = createPieceMesh('person', outfits[i % outfits.length], { glowOn: isNight });
      const sx = (i - 1) * 2.4;
      const sz = half - 0.5;
      fig.position.set(sx, surfaceHeightAt(sx, sz), sz);
      explorerGroup.add(fig);
      explorers.push({
        mesh: fig,
        x: sx,
        z: sz,
        y: surfaceHeightAt(sx, sz),
        tx: (Math.random() * 2 - 1) * half,
        tz: (Math.random() * 2 - 1) * half,
        pause: i * 0.6,
        phase: i * 2.1,
      });
    }
  };

  // Distinct 3D foreground props tailored to each world!
  const rebuildDecor = (worldId) => {
    while (worldDecor.children.length) worldDecor.remove(worldDecor.children[0]);
    const w = WORLD_BY_ID[worldId] ?? WORLD_BY_ID.meadow;
    plateMat.color.set(w.plate);
    baseStudMat.color.set(w.plate);
    rimMat.color.set(w.rim);

    const edge = gridSize / 2;

    if (worldId === 'river') {
      // Sparkling blue river across the middle + animated flowing ripples + pebbles & bushes
      const river = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.14, gridSize + 0.12),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.16, metalness: 0.12, emissive: '#0284c7', emissiveIntensity: 0.18 }),
      );
      river.position.set(0, 0.04, 0);
      river.receiveShadow = true;
      worldDecor.add(river);
      const rippleMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.7 });
      for (let i = 0; i < 6; i += 1) {
        const rip = new THREE.Mesh(new THREE.BoxGeometry(0.7 + (i % 2) * 0.4, 0.03, 0.14), rippleMat);
        rip.position.set((i % 2 === 0 ? -0.45 : 0.45), 0.12, -edge + (i / 6) * gridSize);
        rip.userData.riverRipple = true;
        worldDecor.add(rip);
      }
      const rockMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
      const bushMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.7 });
      for (const [rx, rz, rr] of [[-0.5, 2.5, 0.26], [0.4, -2.8, 0.22], [-edge + 0.7, -edge + 0.7, 0.55], [edge - 0.7, -edge + 0.7, 0.62]]) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
        rock.position.set(rx, rr * 0.45, rz);
        worldDecor.add(rock);
      }
      for (const [bx, bz] of [[-edge + 0.7, edge - 0.8], [edge - 0.8, edge - 0.7]]) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), bushMat);
        bush.scale.set(1.1, 0.8, 1.1);
        bush.position.set(bx, 0.28, bz);
        worldDecor.add(bush);
      }
      // Drifting clouds
      const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
      for (const [cx, cy, cz] of [[-9, 8.5, -10], [8, 9.5, -11]]) {
        const cloud = new THREE.Group();
        cloud.position.set(cx, cy, cz);
        cloud.userData.driftCloud = true;
        for (const [ox, oy, r] of [[0, 0, 1.0], [-0.9, -0.15, 0.75], [0.9, -0.1, 0.8]]) {
          const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), cloudMat);
          p.position.set(ox, oy, 0);
          cloud.add(p);
        }
        worldDecor.add(cloud);
      }
    } else if (worldId === 'meadow') {
      // Rocket Meadow: colourful launchpad corner beacons + 2 animated 3D background rockets lifting off + drifting clouds!
      const beaconCols = ['#ef4444', '#facc15', '#3b82f6', '#f97316'];
      const padSpots = [[-edge + 0.5, -edge + 0.5], [edge - 0.5, -edge + 0.5], [-edge + 0.5, edge - 0.5], [edge - 0.5, edge - 0.5]];
      padSpots.forEach(([fx, fz], i) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.26, 10), new THREE.MeshStandardMaterial({ color: beaconCols[i], emissive: beaconCols[i], emissiveIntensity: 0.4 }));
        post.position.set(fx, 0.13, fz);
        worldDecor.add(post);
      });
      // Animated 3D toy rockets in the background sky!
      const makeMiniRocket = (x, z, phase, colourHex) => {
        const r = new THREE.Group();
        r.position.set(x, 0.5, z);
        r.userData.bgRocket = { baseX: x, baseZ: z, phase };
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.4, 12), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
        body.position.y = 0.7;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.7, 12), new THREE.MeshStandardMaterial({ color: colourHex, roughness: 0.3 }));
        nose.position.y = 1.75;
        const win = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 0.5 }));
        win.position.set(0, 0.9, 0.32);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 10), new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f97316', emissiveIntensity: 1.4 }));
        flame.rotation.x = Math.PI;
        flame.position.y = -0.35;
        r.add(body, nose, win, flame);
        return r;
      };
      worldDecor.add(makeMiniRocket(-edge - 3.6, -edge - 2.5, 0, '#ef4444'));
      worldDecor.add(makeMiniRocket(edge + 3.8, -edge - 3.5, 3.1, '#7c3aed'));
      const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
      for (const [cx, cy, cz] of [[-10, 8.2, -11], [9, 9.4, -12]]) {
        const cloud = new THREE.Group();
        cloud.position.set(cx, cy, cz);
        cloud.userData.driftCloud = true;
        for (const [ox, oy, r] of [[0, 0, 1.1], [-1.0, -0.15, 0.8], [1.0, -0.1, 0.85]]) {
          const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), cloudMat);
          p.position.set(ox, oy, 0);
          cloud.add(p);
        }
        worldDecor.add(cloud);
      }
    } else if (worldId === 'dino') {
      // Prehistoric basalt rocks, pulsing lava pool, palm tree + slowly meandering 3D dinosaurs & soaring pterodactyls!
      const basaltMat = new THREE.MeshStandardMaterial({ color: '#44403c', roughness: 0.9 });
      const lavaMat = new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#ea580c', emissiveIntensity: 1.1 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 });
      const palmMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.6 });
      const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.08, 14), lavaMat);
      lavaPool.position.set(-edge + 1.4, 0.05, -edge + 1.4);
      lavaPool.userData.pulseLava = true;
      worldDecor.add(lavaPool);
      for (const [rx, rz] of [[-edge + 0.6, -edge + 1.8], [-edge + 2.1, -edge + 0.6], [edge - 0.7, -edge + 0.7]]) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), basaltMat);
        rock.position.set(rx, 0.25, rz);
        worldDecor.add(rock);
      }
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.7, 8), trunkMat);
      trunk.position.set(edge - 0.7, 0.85, -edge + 0.7);
      worldDecor.add(trunk);
      for (let k = 0; k < 4; k += 1) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.34), palmMat);
        frond.position.set(edge - 0.7 + Math.cos((k * Math.PI) / 2) * 0.45, 1.72, -edge + 0.7 + Math.sin((k * Math.PI) / 2) * 0.45);
        frond.rotation.y = -(k * Math.PI) / 2;
        worldDecor.add(frond);
      }
      // Slowly meandering 3D background dinosaurs circling just beyond the island!
      const makeBgBronto = (radius, speed, phase, hex) => {
        const d = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.8), mat);
        body.position.y = 0.9;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.4, 0.35), mat);
        neck.position.set(0.55, 1.65, 0);
        neck.rotation.z = -0.25;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.38), mat);
        head.position.set(0.85, 2.35, 0);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 0.32), mat);
        tail.position.set(-0.95, 0.8, 0);
        tail.rotation.z = 0.2;
        for (const [lx, lz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.24), mat);
          leg.position.set(lx, 0.35, lz);
          d.add(leg);
        }
        d.add(body, neck, head, tail);
        d.userData.meanderDino = { radius, speed, phase };
        return d;
      };
      worldDecor.add(makeBgBronto(edge + 3.4, 0.14, 0.6, '#22c55e'));
      worldDecor.add(makeBgBronto(edge + 4.4, -0.11, 3.8, '#f97316'));
      // Gently soaring 3D pterodactyls overhead
      for (const [radius, height, phase] of [[edge + 2.5, 6.2, 0], [edge + 4.2, 7.6, 2.9]]) {
        const ptero = new THREE.Group();
        const pMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.45 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.9), pMat);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.4), pMat);
        wingL.position.x = -0.65;
        wingL.userData.flapL = true;
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.4), pMat);
        wingR.position.x = 0.65;
        wingR.userData.flapR = true;
        ptero.add(body, wingL, wingR);
        ptero.userData.soarPtero = { radius, height, phase };
        worldDecor.add(ptero);
      }
    } else if (worldId === 'moon') {
      // Moon Base: crater rings, cyan beacons, DinoSpace flag + rotating & slowly moving 3D Earth and Saturn!
      const craterMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9 });
      const beaconMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 1.2 });
      const poleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.5, roughness: 0.25 });
      const flagMat = new THREE.MeshStandardMaterial({ color: '#7c3aed', emissive: '#6d28d9', emissiveIntensity: 0.3 });
      for (const [cx, cz] of [[-edge + 0.6, -edge + 0.6], [edge - 0.6, -edge + 0.6], [-edge + 0.6, edge - 0.6], [edge - 0.6, edge - 0.6]]) {
        const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 10), beaconMat);
        beacon.position.set(cx, 0.12, cz);
        worldDecor.add(beacon);
      }
      const crater = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.14, 8, 16), craterMat);
      crater.rotation.x = Math.PI / 2;
      crater.position.set(-edge + 1.8, 0.08, -edge + 1.6);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 8), poleMat);
      pole.position.set(edge - 0.8, 0.75, -edge + 1.5);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 0.05), flagMat);
      flag.position.set(edge - 0.48, 1.25, -edge + 1.5);
      worldDecor.add(crater, pole, flag);

      // Real photorealistic 3D Planet Earth & Ringed Saturn normalized with Box3
      // and placed cleanly in the upper starry sky frustum!
      const normalizeGltf = (sceneObj, targetSize) => {
        const clone = sceneObj.clone(true);
        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const s = targetSize / maxDim;
        clone.scale.setScalar(s);
        clone.position.set(-center.x * s, -center.y * s, -center.z * s);
        return clone;
      };

      const earthHolder = new THREE.Group();
      earthHolder.position.set(1.2, 3.4, -13.0);
      earthHolder.userData.movingEarth = true;
      worldDecor.add(earthHolder);
      if (earthCache) earthHolder.add(normalizeGltf(earthCache, 4.0));
      else gltfLoader.load('/models/solar-v3/earth.glb', (gltf) => { earthCache = gltf.scene; earthHolder.add(normalizeGltf(earthCache, 4.0)); }, undefined, () => {});

      const saturnHolder = new THREE.Group();
      saturnHolder.position.set(-7.2, 3.6, -12.5);
      saturnHolder.userData.movingSaturn = true;
      worldDecor.add(saturnHolder);
      if (saturnCache) saturnHolder.add(normalizeGltf(saturnCache, 3.8));
      else gltfLoader.load('/models/solar-v1/saturn.glb', (gltf) => { saturnCache = gltf.scene; saturnHolder.add(normalizeGltf(saturnCache, 3.8)); }, undefined, () => {});
    }
  };

  const applyLighting = () => {
    hemi.intensity = isNight ? 0.38 : currentWorldId === 'moon' ? 0.72 : 1.02;
    sun.intensity = isNight ? 0.4 : 1.25;
    sun.color.set(isNight ? '#93c5fd' : '#fffbeb');
    const glowActive = isNight || playMode;
    nightGlow.intensity = glowActive ? 1.8 : 0;

    blockGroup.traverse((obj) => {
      if (obj.userData?.glowMesh && obj.material) {
        obj.material.emissiveIntensity = glowActive ? 1.25 : 0.2;
      }
      if (obj.userData?.jetFlame) {
        obj.visible = playMode && (launchActive || abilities.hasFly);
      }
    });
  };

  const spawnBurst = (cx, cy, cz, hex) => {
    if (reduced) return;
    const geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.3 });
    for (let i = 0; i < 8; i += 1) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(cx, cy + 0.5, cz);
      const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      particles.push({
        mesh: m,
        vx: Math.cos(a) * (1.8 + Math.random() * 1.6),
        vy: 3.2 + Math.random() * 2.2,
        vz: Math.sin(a) * (1.8 + Math.random() * 1.6),
        life: 0.55,
      });
      particleGroup.add(m);
    }
  };

  const rebuildPreview = () => {
    if (previewMesh) { scene.remove(previewMesh); previewMesh = null; }
    if (tool !== 'build' || playMode) return;
    previewMesh = createPieceMesh(selectedKind, selectedColour, { ghost: true });
    previewMesh.visible = false;
    scene.add(previewMesh);
  };

  const updateSelectedHighlight = () => {
    if (selectedBlockId && blockMeshes.has(selectedBlockId) && !playMode) {
      const mesh = blockMeshes.get(selectedBlockId);
      highlightBox.position.set(mesh.position.x, mesh.position.y + 0.5, mesh.position.z);
      highlightBox.material.color.set('#facc15');
      highlightBox.visible = true;
    } else if (tool !== 'erase' && tool !== 'paint') {
      highlightBox.visible = false;
    }
  };

  const syncBlocks = (nextBlocks) => {
    blocksData = nextBlocks;
    abilities = creationAbilities(nextBlocks);
    const nextIds = new Set(nextBlocks.map((b) => b.id));
    for (const [id, mesh] of blockMeshes.entries()) {
      if (!nextIds.has(id)) {
        const pos = mesh.position;
        spawnBurst(pos.x, pos.y, pos.z, mesh.userData.colourHex || '#facc15');
        blockGroup.remove(mesh);
        blockMeshes.delete(id);
        popAnims.delete(id);
      }
    }
    const glowOn = isNight || playMode;
    for (const item of nextBlocks) {
      const existing = blockMeshes.get(item.id);
      const { cx, cy, cz, rotY } = pieceWorldCenter(item.kind, item.x, item.y, item.z, item.rot, gridSize);
      if (existing && existing.userData.colour === item.colour && existing.userData.kind === item.kind) {
        // Smoothly update position & rotation in place!
        existing.position.set(cx, cy, cz);
        existing.rotation.y = rotY;
        continue;
      }
      if (existing) blockGroup.remove(existing);
      const mesh = createPieceMesh(item.kind, item.colour, { glowOn });
      mesh.position.set(cx, cy, cz);
      mesh.rotation.y = rotY;
      mesh.userData.blockId = item.id;
      mesh.userData.kind = item.kind;
      mesh.userData.colour = item.colour;
      mesh.userData.colourHex = mesh.children[0]?.material?.color?.getStyle?.() || '#facc15';
      mesh.traverse((child) => { child.userData.blockId = item.id; });
      blockGroup.add(mesh);
      blockMeshes.set(item.id, mesh);
      if (!reduced) {
        mesh.scale.setScalar(existing ? 0.82 : 0.15);
        popAnims.set(item.id, existing ? 0.5 : 0);
      }
    }
    updateSelectedHighlight();
  };

  const syncBlueprint = (remainingGhosts) => {
    while (blueprintGroup.children.length) blueprintGroup.remove(blueprintGroup.children[0]);
    if (!remainingGhosts.length) {
      arrowGroup.visible = false;
      return;
    }
    remainingGhosts.forEach((ghost, i) => {
      const mesh = createPieceMesh(ghost.kind, ghost.colour, { blueprint: true });
      const { cx, cy, cz, rotY } = pieceWorldCenter(ghost.kind, ghost.x, ghost.y, ghost.z, ghost.rot, gridSize);
      mesh.position.set(cx, cy, cz);
      mesh.rotation.y = rotY;
      blueprintGroup.add(mesh);
      if (i === 0) {
        arrowGroup.position.set(cx, cy + 1.5, cz);
        arrowBaseY = cy + 1.4;
        arrowGroup.visible = !playMode;
      }
    });
  };

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const ndcFromEvent = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const computeHit = (event) => {
    ndcFromEvent(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects([blockGroup, plateMesh], true);
    if (!hits.length) return null;
    const hit = hits[0];
    const blockId = hit.object.userData?.blockId ?? null;
    if (tool === 'erase' || tool === 'paint' || tool === 'edit') {
      return { mode: tool, blockId, hit };
    }
    const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).round() : new THREE.Vector3(0, 1, 0);
    const pt = hit.point.clone().addScaledVector(normal, 0.08);
    const piece = PIECE_BY_ID[selectedKind] ?? PIECE_BY_ID.cube;
    const quarter = ((selectedRot % 4) + 4) % 4;
    const swap = quarter % 2 === 1;
    const wx = swap ? piece.size[2] : piece.size[0];
    const wz = swap ? piece.size[0] : piece.size[2];
    const half = gridSize / 2;
    const gx = clamp(Math.floor(pt.x + half - (wx - 1) * 0.5), 0, gridSize - wx);
    const gz = clamp(Math.floor(pt.z + half - (wz - 1) * 0.5), 0, gridSize - wz);
    const gy = clamp(Math.max(0, Math.floor(pt.y)), 0, MAX_HEIGHT - piece.size[1]);
    return { mode: 'build', x: gx, y: gy, z: gz };
  };

  const updateHover = (event) => {
    if (playMode) {
      if (previewMesh) previewMesh.visible = false;
      highlightBox.visible = false;
      return;
    }
    const target = computeHit(event);
    if (tool === 'build') {
      if (!selectedBlockId) highlightBox.visible = false;
      if (!target || !previewMesh) {
        if (previewMesh) previewMesh.visible = false;
        previewTarget = null;
        return;
      }
      const candidate = { kind: selectedKind, x: target.x, y: target.y, z: target.z, colour: selectedColour, rot: selectedRot };
      previewTarget = candidate;
      const { cx, cy, cz, rotY } = pieceWorldCenter(selectedKind, target.x, target.y, target.z, selectedRot, gridSize);
      previewMesh.position.set(cx, cy, cz);
      previewMesh.rotation.y = rotY;
      previewMesh.visible = canPlace(blocksData, candidate, gridSize);
    } else {
      if (previewMesh) previewMesh.visible = false;
      if (target?.blockId && blockMeshes.has(target.blockId)) {
        const mesh = blockMeshes.get(target.blockId);
        highlightBox.position.set(mesh.position.x, mesh.position.y + 0.5, mesh.position.z);
        highlightBox.material.color.set(tool === 'erase' ? '#ef4444' : '#facc15');
        highlightBox.visible = true;
      } else if (!selectedBlockId) {
        highlightBox.visible = false;
      }
    }
  };

  // Multi-touch pinch-zoom + single-finger orbit & tap
  const activePointers = new Map();
  let pinchDist = null;
  let down = null;
  let dragging = false;

  const onPointerDown = (event) => {
    if (event.button > 0) return;
    canvas.setPointerCapture?.(event.pointerId);
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragging = true;
      return;
    }
    down = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY };
    dragging = false;
    onTouch?.();
  };

  const onPointerMove = (event) => {
    if (activePointers.has(event.pointerId)) {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (activePointers.size === 2 && pinchDist !== null) {
      const pts = [...activePointers.values()];
      const nextDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      cam.targetRadius = clamp(cam.targetRadius - (nextDist - pinchDist) * 0.035, gridSize * 0.82, gridSize * 2.4);
      pinchDist = nextDist;
      return;
    }
    if (down && event.pointerId === down.id) {
      const dx = event.clientX - down.lastX;
      const dy = event.clientY - down.lastY;
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 10) dragging = true;
      if (dragging) {
        cam.targetTheta -= dx * 0.0085;
        cam.targetPhi = clamp(cam.targetPhi - dy * 0.0065, 0.34, 1.38);
        if (previewMesh) previewMesh.visible = false;
      }
      down.lastX = event.clientX;
      down.lastY = event.clientY;
    } else if (event.pointerType !== 'touch') {
      updateHover(event);
    }
  };

  const onPointerUp = (event) => {
    activePointers.delete(event.pointerId);
    if (activePointers.size < 2) pinchDist = null;
    if (!down || event.pointerId !== down.id) return;
    const wasDrag = dragging;
    down = null;
    dragging = false;
    if (wasDrag || playMode) return;
    const hit = computeHit(event);
    if (!hit) {
      if (tool === 'edit') onSelectBlock?.(null);
      return;
    }
    if (hit.mode === 'build') {
      const candidate = { kind: selectedKind, x: hit.x, y: hit.y, z: hit.z, colour: selectedColour, rot: selectedRot };
      if (canPlace(blocksData, candidate, gridSize)) onPlace?.(candidate);
    } else if (hit.mode === 'edit') {
      onSelectBlock?.(hit.blockId || null);
    } else if (hit.mode === 'erase' && hit.blockId) {
      onErase?.(hit.blockId);
    } else if (hit.mode === 'paint' && hit.blockId) {
      onPaint?.(hit.blockId);
    }
  };

  const onWheel = (event) => {
    event.preventDefault();
    cam.targetRadius = clamp(cam.targetRadius + event.deltaY * 0.014, gridSize * 0.82, gridSize * 2.4);
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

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

  rebuildDecor(currentWorldId);
  applyLighting();
  rebuildPreview();

  let raf = 0;
  let last = performance.now();
  let clock = 0;

  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;

    if (playMode && !dragging && !reduced && !drive.manualUsed) {
      cam.targetTheta += dt * 0.24;
    }

    cam.theta += (cam.targetTheta - cam.theta) * Math.min(1, dt * 10);
    cam.phi += (cam.targetPhi - cam.phi) * Math.min(1, dt * 10);
    cam.radius += (cam.targetRadius - cam.radius) * Math.min(1, dt * 10);
    updateCamera();

    // Interactive Test physics: drive wheels with arrows, or fly rockets/propellers!
    if (playMode && !reduced) {
      if (abilities.hasFly && launchActive) {
        creationPivot.position.y += ((2.6 + Math.sin(clock * 3.2) * 0.4) - creationPivot.position.y) * Math.min(1, dt * 3.5);
      } else {
        creationPivot.position.y += (0 - creationPivot.position.y) * Math.min(1, dt * 6);
      }

      if (abilities.hasWheels && !launchActive) {
        if (drive.forward !== 0 || drive.turn !== 0) {
          drive.manualUsed = true;
          drive.angle += drive.turn * dt * 2.1;
          const speed = drive.forward * dt * 3.6;
          const limit = gridSize * 0.34;
          drive.x = clamp(drive.x + Math.sin(drive.angle) * speed, -limit, limit);
          drive.z = clamp(drive.z + Math.cos(drive.angle) * speed, -limit, limit);
          creationPivot.position.x = drive.x;
          creationPivot.position.z = drive.z;
          creationPivot.rotation.y = drive.angle;
        } else if (!drive.manualUsed) {
          // Gentle automatic cruise until the child takes the wheel!
          creationPivot.position.x = Math.sin(clock * 1.4) * 1.4;
          creationPivot.position.z = 0;
          creationPivot.rotation.y = 0;
        }
      } else {
        creationPivot.position.x += (0 - creationPivot.position.x) * Math.min(1, dt * 6);
        creationPivot.position.z += (0 - creationPivot.position.z) * Math.min(1, dt * 6);
        creationPivot.rotation.y += (0 - creationPivot.rotation.y) * Math.min(1, dt * 6);
      }
    } else {
      creationPivot.position.x += (0 - creationPivot.position.x) * Math.min(1, dt * 8);
      creationPivot.position.y += (0 - creationPivot.position.y) * Math.min(1, dt * 8);
      creationPivot.position.z += (0 - creationPivot.position.z) * Math.min(1, dt * 8);
      creationPivot.rotation.y += (0 - creationPivot.rotation.y) * Math.min(1, dt * 8);
    }

    // Animate exploring LEGO Mini Figures walking & climbing over the creation!
    if (playMode && !reduced) {
      const limit = gridSize / 2 - 0.8;
      for (const ex of explorers) {
        if (ex.pause > 0) {
          ex.pause -= dt;
          // Wave excitedly while pausing to admire the creation!
          ex.mesh.traverse((child) => {
            if (child.userData?.waveArmR) child.rotation.x = -2.2 + Math.sin(clock * 9 + ex.phase) * 0.4;
            if (child.userData?.walkLegL) child.rotation.x *= 0.85;
            if (child.userData?.walkLegR) child.rotation.x *= 0.85;
          });
          continue;
        }
        const dx = ex.tx - ex.x;
        const dz = ex.tz - ex.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          ex.tx = (Math.random() * 2 - 1) * limit;
          ex.tz = (Math.random() * 2 - 1) * limit;
          ex.pause = 1.1 + Math.random() * 1.2;
        } else {
          const step = Math.min(dist, dt * 1.55);
          ex.x += (dx / dist) * step;
          ex.z += (dz / dist) * step;
          const targetY = surfaceHeightAt(ex.x, ex.z);
          ex.y += (targetY - ex.y) * Math.min(1, dt * 9);
          ex.mesh.position.set(ex.x, ex.y + Math.abs(Math.sin(clock * 8 + ex.phase)) * 0.08, ex.z);
          ex.mesh.rotation.y = Math.atan2(dx, dz);
          const swing = Math.sin(clock * 9 + ex.phase) * 0.65;
          ex.mesh.traverse((child) => {
            if (child.userData?.walkLegL) child.rotation.x = swing;
            if (child.userData?.walkLegR) child.rotation.x = -swing;
            if (child.userData?.waveArmL) child.rotation.x = -swing * 0.7;
            if (child.userData?.waveArmR) child.rotation.x = swing * 0.7;
          });
        }
      }
    }

    if (arrowGroup.visible && !reduced) {
      arrowGroup.position.y = arrowBaseY + Math.sin(clock * 4.5) * 0.24;
    }

    for (const [id, progress] of popAnims.entries()) {
      const mesh = blockMeshes.get(id);
      if (!mesh) { popAnims.delete(id); continue; }
      const nextP = Math.min(1, progress + dt * 5.2);
      const overshoot = nextP < 0.7 ? (nextP / 0.7) * 1.1 : 1.1 - ((nextP - 0.7) / 0.3) * 0.1;
      mesh.scale.setScalar(Math.max(0.01, overshoot));
      if (nextP >= 1) { mesh.scale.setScalar(1); popAnims.delete(id); }
      else popAnims.set(id, nextP);
    }

    for (const mesh of blockMeshes.values()) {
      mesh.traverse((child) => {
        if (child.userData?.spinWheel && playMode && !reduced) {
          const wheelDir = drive.forward < 0 ? 1 : -1;
          child.rotation.z += wheelDir * dt * (drive.forward !== 0 ? 8.5 : 4.5);
        }
        if (child.userData?.spinProp && !reduced) child.rotation.y += dt * (playMode ? 15 : 1.4);
        if (child.userData?.swingDoor && !reduced) {
          const targetAngle = playMode ? Math.sin(clock * 2.2) * 0.7 + 0.7 : 0;
          child.rotation.y += (targetAngle - child.rotation.y) * Math.min(1, dt * 6);
        }
        if (child.userData?.swayTree && !reduced) {
          child.rotation.z = Math.sin(clock * (playMode ? 3.4 : 1.5) + mesh.position.x) * (playMode ? 0.11 : 0.03);
        }
        if (child.userData?.hopDino && !reduced) {
          child.position.y = playMode ? Math.abs(Math.sin(clock * 5.2 + mesh.position.x)) * 0.32 : 0;
          child.rotation.y = playMode ? Math.sin(clock * 2.1 + mesh.position.z) * 0.35 : 0;
        }
      });
    }

    // Living background world animations (moving Earth, meandering dinos, rising rockets, river ripples!)
    if (!reduced) {
      const half = gridSize / 2;
      for (const obj of worldDecor.children) {
        if (obj.userData?.movingEarth) {
          obj.rotation.y += dt * 0.25;
          obj.position.set(1.2 + Math.sin(clock * 0.14) * 3.0, 3.4 + Math.cos(clock * 0.18) * 0.4, -13.0);
        } else if (obj.userData?.movingSaturn) {
          obj.rotation.y -= dt * 0.16;
          obj.position.set(-7.2 + Math.cos(clock * 0.1) * 1.4, 3.6 + Math.sin(clock * 0.15) * 0.35, -12.5);
        } else if (obj.userData?.meanderDino) {
          const { radius, speed, phase } = obj.userData.meanderDino;
          const a = clock * speed + phase;
          obj.position.set(Math.cos(a) * radius, -0.35 + Math.abs(Math.sin(clock * 3.2 + phase)) * 0.12, Math.sin(a) * radius);
          obj.rotation.y = -a + (speed > 0 ? Math.PI / 2 : -Math.PI / 2);
        } else if (obj.userData?.soarPtero) {
          const { radius, height, phase } = obj.userData.soarPtero;
          const a = clock * 0.42 + phase;
          obj.position.set(Math.cos(a) * radius, height + Math.sin(clock * 1.8 + phase) * 0.45, Math.sin(a) * radius);
          obj.rotation.y = -a;
          const flap = Math.sin(clock * 6.5 + phase) * 0.4;
          obj.traverse((c) => {
            if (c.userData?.flapL) c.rotation.z = flap;
            if (c.userData?.flapR) c.rotation.z = -flap;
          });
        } else if (obj.userData?.bgRocket) {
          const { baseX, baseZ, phase } = obj.userData.bgRocket;
          const cycle = (clock * 0.35 + phase) % 6.28;
          const lift = cycle < 3.6 ? Math.sin((cycle / 3.6) * Math.PI) * 9.5 : 0;
          obj.position.set(baseX, -0.4 + lift, baseZ);
          obj.rotation.y += dt * 0.8;
        } else if (obj.userData?.riverRipple) {
          obj.position.z += dt * 1.45;
          if (obj.position.z > half) obj.position.z = -half;
        } else if (obj.userData?.driftCloud) {
          obj.position.x += dt * 0.35;
          if (obj.position.x > 16) obj.position.x = -16;
        } else if (obj.userData?.pulseLava && obj.material) {
          obj.material.emissiveIntensity = 0.85 + Math.sin(clock * 3.0) * 0.35;
        }
      }
    }

    // Animate LEGO Supply Train chuffing across the board during Bridge Adventure
    if (trainActive && trainMesh && !reduced) {
      trainZ += dt * 3.2;
      if (trainZ > gridSize / 2 + 2) trainZ = -gridSize / 2 - 2;
      trainMesh.position.set(trainZ, surfaceHeightAt(trainZ, 0) + 0.05, 0);
    }

    // Animate & detect Rover Egg Rescue pickups
    for (const egg of adventureEggs) {
      if (egg.taken) continue;
      egg.mesh.rotation.y += dt * 2.5;
      egg.mesh.position.y = 0.55 + Math.sin(clock * 4 + egg.x) * 0.14;
      if (playMode && Math.hypot(creationPivot.position.x - egg.x, creationPivot.position.z - egg.z) < 2.2) {
        egg.taken = true;
        egg.mesh.visible = false;
        spawnBurst(egg.x, 0.8, egg.z, '#f472b6');
        egg.onGrab?.();
      }
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particleGroup.remove(p.mesh);
        particles.splice(i, 1);
      } else {
        p.vy -= 11 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 4 * dt;
        p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.55));
      }
    }

    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(tick);

  return {
    setWorld(worldId) {
      if (currentWorldId === worldId) return;
      currentWorldId = worldId;
      rebuildDecor(worldId);
      applyLighting();
    },
    setNight(night) {
      if (isNight === night) return;
      isNight = night;
      applyLighting();
    },
    setPlayMode(on) {
      playMode = Boolean(on);
      drive.x = 0; drive.z = 0; drive.angle = 0; drive.forward = 0; drive.turn = 0; drive.manualUsed = false;
      launchActive = playMode && abilities.hasFly;
      if (playMode) {
        if (previewMesh) previewMesh.visible = false;
        highlightBox.visible = false;
        arrowGroup.visible = false;
        spawnExplorers();
      } else {
        clearExplorers();
        updateSelectedHighlight();
      }
      applyLighting();
    },
    setDriveInput(forward, turn) {
      drive.forward = forward;
      drive.turn = turn;
    },
    setLaunch(on) {
      launchActive = Boolean(on);
      applyLighting();
    },
    launchFirework() {
      const cols = ['#ef4444', '#facc15', '#38bdf8', '#a855f7', '#22c55e', '#f472b6'];
      for (let k = 0; k < 3; k += 1) {
        spawnBurst((Math.random() - 0.5) * 8, 4.5 + Math.random() * 2.5, (Math.random() - 0.5) * 6, cols[Math.floor(Math.random() * cols.length)]);
      }
    },
    setSupplyTrain(on) {
      trainActive = Boolean(on);
      while (adventureGroup.children.length) adventureGroup.remove(adventureGroup.children[0]);
      trainMesh = null;
      if (!trainActive) return;
      const t = new THREE.Group();
      const eng = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.85), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 }));
      eng.position.y = 0.55;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3 }));
      cab.position.set(-0.35, 1.2, 0);
      const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 10), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
      chim.position.set(0.45, 1.15, 0);
      const car = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 0.8), new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.3 }));
      car.position.set(-1.55, 0.45, 0);
      t.add(eng, cab, chim, car);
      trainZ = -gridSize / 2 - 1;
      t.position.set(trainZ, 0.1, 0);
      adventureGroup.add(t);
      trainMesh = t;
    },
    spawnRescueEggs(onGrab) {
      adventureEggs.length = 0;
      while (adventureGroup.children.length) adventureGroup.remove(adventureGroup.children[0]);
      const spots = [[-3.5, -3.2], [3.6, -2.5], [0.5, 3.4]];
      const cols = ['#f472b6', '#38bdf8', '#4ade80'];
      const geo = new THREE.SphereGeometry(0.42, 14, 12);
      geo.scale(0.84, 1.2, 0.84);
      spots.forEach(([ex, ez], i) => {
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.35, roughness: 0.25 }));
        m.position.set(ex, 0.55, ez);
        adventureGroup.add(m);
        adventureEggs.push({ x: ex, z: ez, mesh: m, taken: false, onGrab });
      });
    },
    clearAdventure() {
      trainActive = false;
      trainMesh = null;
      adventureEggs.length = 0;
      while (adventureGroup.children.length) adventureGroup.remove(adventureGroup.children[0]);
    },
    setSelectedBlock(id) {
      selectedBlockId = id;
      updateSelectedHighlight();
    },
    setTool(nextTool, kind, colour, rot) {
      const changed = tool !== nextTool || selectedKind !== kind || selectedColour !== colour;
      tool = nextTool;
      selectedKind = kind;
      selectedColour = colour;
      selectedRot = rot;
      if (changed) rebuildPreview();
      if (previewMesh && previewTarget && tool === 'build' && !playMode) {
        const { cx, cy, cz, rotY } = pieceWorldCenter(selectedKind, previewTarget.x, previewTarget.y, previewTarget.z, selectedRot, gridSize);
        previewMesh.position.set(cx, cy, cz);
        previewMesh.rotation.y = rotY;
      }
      updateSelectedHighlight();
    },
    setBlocks: syncBlocks,
    setBlueprint: syncBlueprint,
    spinCamera() { cam.targetTheta += Math.PI / 2; },
    resetCamera() {
      cam.targetTheta = Math.PI / 5.2;
      cam.targetPhi = 1.0;
      cam.targetRadius = gridSize * 1.56;
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      renderer.dispose();
    },
  };
}
