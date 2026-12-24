// Procedural Three.js 3D models for all 19 Build Lab modular pieces,
// including articulated LEGO Mini Figures and directional ghost indicators.
import * as THREE from 'three';
import { COLOUR_BY_ID, PIECE_BY_ID } from './blockCatalog.js';

const GAP = 0.04;
const STUD_R = 0.21;
const STUD_H = 0.13;

const studGeo = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 14);
const unitBoxGeo = new THREE.BoxGeometry(1 - GAP, 1 - GAP, 1 - GAP);
const plateBoxGeo = new THREE.BoxGeometry(2 - GAP, 0.34, 2 - GAP);
const brick2Geo = new THREE.BoxGeometry(2 - GAP, 1 - GAP, 1 - GAP);
const beam4Geo = new THREE.BoxGeometry(4 - GAP, 0.88, 1 - GAP);
const brick4Geo = new THREE.BoxGeometry(2 - GAP, 1 - GAP, 2 - GAP);
const holeGeo = new THREE.CylinderGeometry(0.15, 0.15, 1.0, 12);
holeGeo.rotateX(Math.PI / 2);

// Extruded wedge for a clean, unmistakable roof ramp.
const slopeShape = new THREE.Shape();
slopeShape.moveTo(-0.48, -0.48);
slopeShape.lineTo(0.48, -0.48);
slopeShape.lineTo(0.48, 0.48);
slopeShape.closePath();
const slopeGeo = new THREE.ExtrudeGeometry(slopeShape, { depth: 0.96, bevelEnabled: false });
slopeGeo.translate(0, 0, -0.48);

const makeMaterial = (hex, { ghost = false, blueprint = false, emissive = 0x000000, emissiveIntensity = 0, roughness = 0.36, metalness = 0.05 } = {}) => {
  if (blueprint) {
    return new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.46,
      roughness: 0.25,
      emissive: '#7dd3fc',
      emissiveIntensity: 0.45,
      depthWrite: false,
    });
  }
  if (ghost) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      transparent: true,
      opacity: 0.56,
      roughness: 0.35,
      emissive: hex,
      emissiveIntensity: 0.22,
      depthWrite: false,
    });
  }
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness, emissive, emissiveIntensity });
};

const addStuds = (group, wx, wz, topY, mat, cast) => {
  for (let ix = 0; ix < wx; ix += 1) {
    for (let iz = 0; iz < wz; iz += 1) {
      const stud = new THREE.Mesh(studGeo, mat);
      stud.position.set(ix - (wx - 1) / 2, topY + STUD_H / 2, iz - (wz - 1) / 2);
      if (cast) { stud.castShadow = true; stud.receiveShadow = true; }
      group.add(stud);
    }
  }
};

export function createPieceMesh(kind, colourId, options = {}) {
  const { ghost = false, blueprint = false, glowOn = false } = options;
  const cast = !ghost && !blueprint;
  const colour = COLOUR_BY_ID[colourId] ?? COLOUR_BY_ID.cream;
  const piece = PIECE_BY_ID[kind] ?? PIECE_BY_ID.cube;
  const root = new THREE.Group();
  const mainMat = makeMaterial(colour.hex, {
    ghost,
    blueprint,
    roughness: colour.metallic ? 0.18 : 0.36,
    metalness: colour.metallic ? 0.72 : 0.05,
    emissive: colour.metallic ? '#ca8a04' : 0x000000,
    emissiveIntensity: colour.metallic ? 0.2 : 0,
  });
  const darkMat = makeMaterial('#1e293b', { ghost, blueprint, roughness: 0.58 });
  const holeMat = makeMaterial('#94a3b8', { ghost, blueprint, roughness: 0.7 });
  const woodMat = makeMaterial('#92400e', { ghost, blueprint, roughness: 0.72 });
  const goldMat = makeMaterial('#facc15', { ghost, blueprint, roughness: 0.25, metalness: 0.42 });
  const skinMat = makeMaterial('#fde047', { ghost, blueprint, roughness: 0.3 });
  const pantsMat = makeMaterial('#1d4ed8', { ghost, blueprint, roughness: 0.45 });
  const whiteMat = makeMaterial('#ffffff', { ghost, blueprint, roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: glowOn ? '#fef08a' : '#bae6fd',
    emissive: glowOn ? '#fbbf24' : '#38bdf8',
    emissiveIntensity: glowOn ? 0.95 : 0.16,
    transparent: true,
    opacity: blueprint ? 0.35 : ghost ? 0.5 : 0.82,
    roughness: 0.12,
    metalness: 0.1,
    depthWrite: cast,
  });

  const addBox = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (cast) { m.castShadow = true; m.receiveShadow = true; }
    root.add(m);
    return m;
  };

  if (kind === 'cube') {
    addBox(unitBoxGeo, mainMat, 0, 0.5, 0);
    addStuds(root, 1, 1, 1 - GAP / 2, mainMat, cast);
  } else if (kind === 'brick2') {
    addBox(brick2Geo, mainMat, 0, 0.5, 0);
    addStuds(root, 2, 1, 1 - GAP / 2, mainMat, cast);
  } else if (kind === 'beam4') {
    addBox(beam4Geo, mainMat, 0, 0.46, 0);
    for (let i = 0; i < 4; i += 1) {
      const h = new THREE.Mesh(holeGeo, holeMat);
      h.position.set(i - 1.5, 0.46, 0);
      root.add(h);
    }
    addStuds(root, 4, 1, 0.9, mainMat, cast);
  } else if (kind === 'brick4') {
    addBox(brick4Geo, mainMat, 0, 0.5, 0);
    addStuds(root, 2, 2, 1 - GAP / 2, mainMat, cast);
  } else if (kind === 'plate') {
    addBox(plateBoxGeo, mainMat, 0, 0.17, 0);
    addStuds(root, 2, 2, 0.34, mainMat, cast);
  } else if (kind === 'slope') {
    addBox(slopeGeo, mainMat, 0, 0.5, 0);
  } else if (kind === 'arch') {
    addBox(new THREE.BoxGeometry(0.46, 0.96, 0.96), mainMat, -0.75, 0.48, 0);
    addBox(new THREE.BoxGeometry(0.46, 0.96, 0.96), mainMat, 0.75, 0.48, 0);
    addBox(new THREE.BoxGeometry(1.96, 0.34, 0.96), mainMat, 0, 0.81, 0);
    addStuds(root, 2, 1, 0.98, mainMat, cast);
  } else if (kind === 'dome') {
    addBox(new THREE.CylinderGeometry(0.48, 0.48, 0.2, 18), mainMat, 0, 0.1, 0);
    const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mainMat);
    hemi.position.y = 0.2;
    if (cast) { hemi.castShadow = true; hemi.receiveShadow = true; }
    root.add(hemi);
    addBox(new THREE.CylinderGeometry(0.06, 0.08, 0.26, 8), goldMat, 0, 0.78, 0);
  } else if (kind === 'wheel') {
    const spinner = new THREE.Group();
    spinner.position.set(0, 0.48, 0);
    const tyre = new THREE.CylinderGeometry(0.46, 0.46, 0.56, 18);
    tyre.rotateX(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(0.23, 0.23, 0.62, 12);
    hub.rotateX(Math.PI / 2);
    const spoke = new THREE.BoxGeometry(0.38, 0.08, 0.64);
    const tMesh = new THREE.Mesh(tyre, darkMat);
    const hMesh = new THREE.Mesh(hub, mainMat);
    const sMesh = new THREE.Mesh(spoke, goldMat);
    if (cast) { tMesh.castShadow = true; hMesh.castShadow = true; }
    spinner.add(tMesh, hMesh, sMesh);
    spinner.userData.spinWheel = true;
    root.add(spinner);
  } else if (kind === 'bumper') {
    addBox(new THREE.BoxGeometry(1.96, 0.64, 0.96), mainMat, 0, 0.32, 0);
    addBox(new THREE.BoxGeometry(0.24, 0.22, 0.2), goldMat, 0.92, 0.34, -0.26);
    addBox(new THREE.BoxGeometry(0.24, 0.22, 0.2), goldMat, 0.92, 0.34, 0.26);
    addStuds(root, 2, 1, 0.64, mainMat, cast);
  } else if (kind === 'door') {
    addBox(new THREE.BoxGeometry(0.96, 0.18, 0.96), mainMat, 0, 1.89, 0);
    addBox(new THREE.BoxGeometry(0.14, 1.96, 0.96), mainMat, -0.41, 0.98, 0);
    addBox(new THREE.BoxGeometry(0.14, 1.96, 0.96), mainMat, 0.41, 0.98, 0);
    const hinge = new THREE.Group();
    hinge.position.set(-0.34, 0.9, 0);
    hinge.userData.swingDoor = true;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.78, 0.22), woodMat);
    panel.position.set(0.34, 0, 0);
    const knob1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), goldMat);
    knob1.position.set(0.56, 0, 0.15);
    const knob2 = knob1.clone();
    knob2.position.z = -0.15;
    if (cast) panel.castShadow = true;
    hinge.add(panel, knob1, knob2);
    root.add(hinge);
  } else if (kind === 'propeller') {
    addBox(new THREE.CylinderGeometry(0.24, 0.32, 0.45, 12), darkMat, 0, 0.22, 0);
    const rotor = new THREE.Group();
    rotor.position.set(0, 0.56, 0);
    rotor.userData.spinProp = true;
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.24), mainMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 1.5), mainMat);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), goldMat);
    if (cast) { b1.castShadow = true; b2.castShadow = true; }
    rotor.add(b1, b2, cap);
    root.add(rotor);
  } else if (kind === 'booster') {
    addBox(new THREE.CylinderGeometry(0.34, 0.48, 0.72, 16), mainMat, 0, 0.52, 0);
    addBox(new THREE.CylinderGeometry(0.4, 0.34, 0.22, 16), darkMat, 0, 0.92, 0);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f97316', emissiveIntensity: glowOn ? 1.5 : 0.35 }),
    );
    flame.rotation.x = Math.PI;
    flame.position.y = 0.02;
    flame.userData.jetFlame = true;
    flame.visible = glowOn;
    root.add(flame);
  } else if (kind === 'person') {
    // Classic articulated LEGO-style Mini Figure!
    const fig = new THREE.Group();
    fig.userData.hopDino = true;
    const legGeo = new THREE.BoxGeometry(0.16, 0.34, 0.2);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(-0.1, 0.17, 0);
    legL.userData.walkLegL = true;
    const legR = new THREE.Mesh(legGeo, pantsMat);
    legR.position.set(0.1, 0.17, 0);
    legR.userData.walkLegR = true;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.22), mainMat);
    torso.position.set(0, 0.52, 0);
    const armGeo = new THREE.BoxGeometry(0.12, 0.3, 0.14);
    const armL = new THREE.Mesh(armGeo, mainMat);
    armL.position.set(-0.26, 0.52, 0);
    armL.userData.waveArmL = true;
    const armR = new THREE.Mesh(armGeo, mainMat);
    armR.position.set(0.26, 0.52, 0);
    armR.userData.waveArmR = true;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 16), skinMat);
    head.position.set(0, 0.85, 0);
    const topStud = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), skinMat);
    topStud.position.set(0, 1.01, 0);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
    eyeL.position.set(-0.07, 0.88, 0.165);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.028, 0.03), darkMat);
    smile.position.set(0, 0.8, 0.165);
    if (cast) {
      [legL, legR, torso, armL, armR, head].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    }
    fig.add(legL, legR, torso, armL, armR, head, topStud, eyeL, eyeR, smile);
    root.add(fig);
  } else if (kind === 'window') {
    addBox(new THREE.BoxGeometry(0.96, 0.14, 0.96), mainMat, 0, 0.07, 0);
    addBox(new THREE.BoxGeometry(0.96, 0.14, 0.96), mainMat, 0, 0.91, 0);
    addBox(new THREE.BoxGeometry(0.14, 0.96, 0.96), mainMat, -0.41, 0.49, 0);
    addBox(new THREE.BoxGeometry(0.14, 0.96, 0.96), mainMat, 0.41, 0.49, 0);
    const paneMesh = addBox(new THREE.BoxGeometry(0.76, 0.76, 0.28), glassMat, 0, 0.49, 0);
    paneMesh.userData.glowMesh = true;
    addStuds(root, 1, 1, 0.98, mainMat, cast);
  } else if (kind === 'lamp') {
    const lampMat = new THREE.MeshStandardMaterial({
      color: glowOn ? '#fef9c3' : colour.hex,
      emissive: glowOn ? '#facc15' : colour.hex,
      emissiveIntensity: glowOn ? 1.35 : 0.35,
      roughness: 0.2,
      transparent: !cast,
      opacity: blueprint ? 0.4 : ghost ? 0.55 : 1,
    });
    addBox(new THREE.CylinderGeometry(0.32, 0.4, 0.26, 12), darkMat, 0, 0.13, 0);
    const coreMesh = addBox(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 12), lampMat, 0, 0.52, 0);
    coreMesh.userData.glowMesh = true;
    addBox(new THREE.CylinderGeometry(0.24, 0.34, 0.18, 12), darkMat, 0, 0.89, 0);
  } else if (kind === 'tree') {
    addBox(new THREE.BoxGeometry(0.34, 0.74, 0.34), woodMat, 0, 0.37, 0);
    const canopy = new THREE.Group();
    canopy.position.set(0, 0.72, 0);
    canopy.userData.swayTree = true;
    const leafMat = makeMaterial(colour.id === 'wood' ? '#22c55e' : colour.hex, { ghost, blueprint, roughness: 0.55 });
    for (const [w, h, y] of [[0.92, 0.48, 0.24], [0.68, 0.42, 0.66], [0.4, 0.34, 1.02]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), leafMat);
      m.position.y = y;
      if (cast) m.castShadow = true;
      canopy.add(m);
    }
    root.add(canopy);
  } else if (kind === 'dino') {
    const dino = new THREE.Group();
    dino.userData.hopDino = true;
    const bellyMat = makeMaterial('#fef08a', { ghost, blueprint });
    const addPart = (w, h, d, mat, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (cast) { m.castShadow = true; m.receiveShadow = true; }
      dino.add(m);
    };
    addPart(0.18, 0.26, 0.18, mainMat, -0.15, 0.13, 0.1);
    addPart(0.18, 0.26, 0.18, mainMat, 0.15, 0.13, 0.1);
    addPart(0.46, 0.34, 0.48, mainMat, 0, 0.42, 0);
    addPart(0.32, 0.24, 0.08, bellyMat, 0, 0.4, 0.24);
    addPart(0.22, 0.18, 0.34, mainMat, 0, 0.38, -0.34);
    addPart(0.36, 0.32, 0.38, mainMat, 0, 0.72, 0.2);
    addPart(0.08, 0.1, 0.06, whiteMat, -0.14, 0.77, 0.38);
    addPart(0.08, 0.1, 0.06, whiteMat, 0.14, 0.77, 0.38);
    addPart(0.04, 0.05, 0.04, darkMat, -0.14, 0.77, 0.41);
    addPart(0.04, 0.05, 0.04, darkMat, 0.14, 0.77, 0.41);
    addPart(0.1, 0.1, 0.1, goldMat, 0, 0.62, -0.08);
    root.add(dino);
  } else if (kind === 'astro') {
    const bot = new THREE.Group();
    bot.userData.hopDino = true;
    const visorMat = makeMaterial('#1e1b4b', { ghost, blueprint, roughness: 0.2 });
    const addPart = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (cast) { m.castShadow = true; m.receiveShadow = true; }
      bot.add(m);
    };
    addPart(new THREE.BoxGeometry(0.16, 0.22, 0.18), mainMat, -0.13, 0.11, 0);
    addPart(new THREE.BoxGeometry(0.16, 0.22, 0.18), mainMat, 0.13, 0.11, 0);
    addPart(new THREE.BoxGeometry(0.42, 0.34, 0.3), whiteMat, 0, 0.38, 0);
    addPart(new THREE.BoxGeometry(0.14, 0.14, 0.06), goldMat, 0, 0.39, 0.16);
    addPart(new THREE.BoxGeometry(0.48, 0.38, 0.38), whiteMat, 0, 0.74, 0);
    addPart(new THREE.BoxGeometry(0.38, 0.24, 0.08), visorMat, 0, 0.75, 0.18);
    addPart(new THREE.SphereGeometry(0.08, 10, 10), mainMat, -0.26, 0.74, 0);
    addPart(new THREE.SphereGeometry(0.08, 10, 10), mainMat, 0.26, 0.74, 0);
    addPart(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8), darkMat, 0, 0.98, 0);
    addPart(new THREE.SphereGeometry(0.07, 10, 10), goldMat, 0, 1.09, 0);
    root.add(bot);
  }

  // Add a clear golden direction arrow on hover ghosts for directional pieces
  if (ghost && (piece.directional || piece.rotatable)) {
    const dirCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.34, 8),
      new THREE.MeshBasicMaterial({ color: '#facc15' }),
    );
    dirCone.rotation.x = Math.PI / 2;
    dirCone.position.set(0, 0.15, 0.65);
    root.add(dirCone);
  }

  root.userData.piece = piece;
  return root;
}

export function pieceWorldCenter(kind, x, y, z, rot, gridSize) {
  const piece = PIECE_BY_ID[kind] ?? PIECE_BY_ID.cube;
  const [sx, , sz] = piece.size;
  const quarter = ((rot % 4) + 4) % 4;
  const swap = quarter % 2 === 1;
  const wx = swap ? sz : sx;
  const wz = swap ? sx : sz;
  const half = gridSize / 2;
  return {
    cx: x - half + wx / 2,
    cy: y,
    cz: z - half + wz / 2,
    rotY: -quarter * (Math.PI / 2),
  };
}
