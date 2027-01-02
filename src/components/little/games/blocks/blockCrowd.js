// Draws any number of blocks as a few instanced meshes, one per simple shape.
import * as THREE from 'three';
import { colourOf, partsOf } from './blockParts.js';
import { BRIGHT, CLEAR, SHAPES } from './blockShapes.js';
import { kitPart } from './blockKitMoves.js';
import { PIN } from './blockMachine.js';

const X = new THREE.Vector3(1, 0, 0),
  Y = new THREE.Vector3(0, 1, 0),
  Z = new THREE.Vector3(0, 0, 1);
const LIVE = '#ffd83a';
const UNLIT = new THREE.Color('#5b5470'),
  PALE = new THREE.Color('#e8f7ff');
const HERE = [0, 0, 0, 1];
const PIVOT = 1.74; // the bar a swing hangs from
// On a bed that runs along x, with the pillow at -x: his head that way, and his face up.
const LYING = new THREE.Matrix4()
  .makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0))
  .setPosition(0.4, 0, 0);

// `plain`: so many blocks, seen from so far, that each of them is drawn with fewer corners.
export function createCrowd(parent, { ghost = false, shadows = false, plain = false } = {}) {
  const meshes = {};
  const geometries = [],
    materials = [];
  const look = (name) => {
    if (ghost) return { transparent: true, opacity: 0.78 };
    return CLEAR.has(name) ? { transparent: true, opacity: 0.42, depthWrite: false } : {};
  };
  const makeMesh = (geometry, material, name, size) => {
    const mesh = new THREE.InstancedMesh(geometry, material, size);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = shadows && !ghost && !BRIGHT.has(name) && !CLEAR.has(name);
    mesh.receiveShadow = shadows && !ghost;
    parent.add(mesh);
    return mesh;
  };
  for (const [name, make] of Object.entries(SHAPES)) {
    const geometry = make(plain);
    const vertexColors = Boolean(geometry.attributes.color);
    const material = BRIGHT.has(name)
      ? new THREE.MeshBasicMaterial(look(name))
      : new THREE.MeshPhongMaterial({ specular: '#3a3a3a', shininess: 38, vertexColors, ...look(name) }); // shiny, like a real brick
    geometries.push(geometry);
    materials.push(material);
    meshes[name] = makeMesh(geometry, material, name, 32);
  }
  // Room for more, when he builds more.
  const grow = (name, size) => {
    const old = meshes[name];
    meshes[name] = makeMesh(old.geometry, old.material, name, Math.ceil(size * 1.5));
    parent.remove(old);
    old.dispose();
  };

  const blockMatrix = new THREE.Matrix4(),
    partMatrix = new THREE.Matrix4(),
    groupMatrix = new THREE.Matrix4(),
    spare = new THREE.Matrix4();
  const position = new THREE.Vector3(),
    scale = new THREE.Vector3(),
    turn = new THREE.Quaternion(),
    spin = new THREE.Quaternion();
  const colour = new THREE.Color();

  // What hangs on a hinge, or goes round on a shaft.
  const hanging = new THREE.Matrix4();
  function armMatrix({ kind, x, y, z, r, angle }, half) {
    if (kind === 'lift') return hanging.makeTranslation(0, angle, 0);
    const hinge = kind === 'hinge',
      way = (-r * Math.PI) / 2,
      px = hinge ? PIN : 0;
    hanging.makeTranslation(x + 0.5 - half, y + 0.5, z + 0.5 - half);
    hanging.multiply(spare.makeRotationY(way)).multiply(spare.makeTranslation(px, 0, 0));
    hanging.multiply(hinge ? spare.makeRotationZ(angle) : spare.makeRotationX(angle));
    hanging.multiply(spare.makeTranslation(-px, 0, 0)).multiply(spare.makeRotationY(-way));
    return hanging.multiply(spare.makeTranslation(half - x - 0.5, -y - 0.5, half - z - 0.5));
  }

  // Where the whole block is: on its own square, or carried along by its group.
  function placeBlock(block, m, half) {
    if (m?.at) {
      // A friend goes wherever he likes. Lying down, he is on his back with his feet to the front.
      const { x, y, z, turn: way, size, lean, lie } = m.at;
      blockMatrix.makeTranslation(x - half, y, z - half).multiply(spare.makeRotationY(way));
      if (lie) blockMatrix.multiply(LYING);
      else if (lean) blockMatrix.multiply(spare.makeRotationX(lean));
      blockMatrix.multiply(spare.makeScale(size, size, size));
      return;
    }
    const quarter = m?.quarter ?? block.r,
      [sx, sy, sz, grown] = m?.shift ?? HERE;
    turn.setFromAxisAngle(Y, (-quarter * Math.PI) / 2);
    position.set(
      block.x + 0.5 - half + (block.ox ?? 0) + sx,
      block.y - (block.sink ?? 0) + (m?.drop ?? 0) + sy,
      block.z + 0.5 - half + (block.oz ?? 0) + sz,
    );
    blockMatrix.compose(position, turn, scale.setScalar((block.size ?? 1) * (m?.size ?? 1) * grown));
    if (block.tilt) blockMatrix.multiply(spare.makeRotationZ(block.tilt));
    for (const arm of m?.arms ?? []) blockMatrix.premultiply(armMatrix(arm, half));
    if (!m?.pose) return;
    const { cx, cz, y = 0 } = m.box;
    groupMatrix.makeTranslation(cx - half + m.pose.dx, y + m.pose.dy, cz - half + m.pose.dz);
    groupMatrix.multiply(spare.makeRotationY(m.pose.turn));
    if (m.pose.tilt) {
      const nose = ((m.box.r ?? 0) * Math.PI) / 2;
      groupMatrix
        .multiply(spare.makeRotationY(-nose))
        .multiply(spare.makeRotationZ(m.pose.tilt))
        .multiply(spare.makeRotationY(nose));
    }
    groupMatrix.multiply(spare.makeTranslation(half - cx, -y, half - cz));
    blockMatrix.premultiply(groupMatrix);
  }

  // How one part of it moves. Returns false when it cannot be seen just now.
  function placePart(part, m, i, block) {
    const [, px, py, pz, w, h, d, , how, quarter] = part;
    if ((how === 'flame' && !m?.flame) || (how === 'puff' && !m?.puff) || (how === 'fire' && m?.lit === false)) return false;
    position.set(px, py, pz);
    scale.set(w, h, d);
    turn.identity();
    if (how === 'wheel') {
      // Wheels lie on their side, so the axle runs across the car.
      spin.setFromAxisAngle(Z, m?.roll ?? 0);
      if (part[0] === 'drum') turn.setFromAxisAngle(X, Math.PI / 2);
      turn.premultiply(spin);
    } else if (how === 'lie') turn.setFromAxisAngle(Z, Math.PI / 2);
    else if (how === 'dial') turn.setFromAxisAngle(X, Math.PI / 2);
    else if (how === 'slope') turn.setFromAxisAngle(Z, Math.PI / 4);
    else if (how === 'door' && m?.door) {
      turn.setFromAxisAngle(Y, -m.door);
      position.x = -0.33 + (px + 0.33) * Math.cos(m.door) - (pz - 0.36) * Math.sin(m.door);
      position.z = 0.36 + (px + 0.33) * Math.sin(m.door) + (pz - 0.36) * Math.cos(m.door);
    } else if (how === 'spin' && m?.spin) turn.setFromAxisAngle(Y, m.spin);
    else if (how === 'swing' && m?.swing) {
      turn.setFromAxisAngle(X, -m.swing);
      const down = PIVOT - py;
      position.set(
        px,
        PIVOT - down * Math.cos(m.swing) - pz * Math.sin(-m.swing),
        pz * Math.cos(m.swing) + down * Math.sin(m.swing),
      );
    } else if (how === 'sway' && m?.sway) position.x += m.sway * (py - 0.4);
    else if (how === 'wave' && m?.wave) {
      turn.setFromAxisAngle(Z, m.wave);
      position.y += Math.abs(m.wave) * 0.1;
    } else if (how === 'cap' && m?.press) position.y -= 0.12 * m.press;
    else if (how === 'flame') scale.y *= 1 + 0.25 * Math.sin(m.flame * 40);
    else if (how === 'flicker' && m?.flicker) scale.y *= 1 + 0.18 * Math.sin(m.flicker * 17 + i + px);
    else if (how === 'puff') {
      const u = (m.puff * 1.3 + (py > 1.2 ? 0.5 : 0)) % 1;
      position.set(px - u * 0.5, 1 + u * 0.75, pz);
      scale.multiplyScalar(0.35 + u * 0.8);
    } else if (how && !kitPart(how, part, m, i, { position, turn, scale }, block)) return false;
    partMatrix.compose(position, turn, scale);
    if (quarter) partMatrix.premultiply(spare.makeRotationY((-quarter * Math.PI) / 2));
    partMatrix.premultiply(blockMatrix);
    return true;
  }

  function paint(part, block, m, night) {
    colour.set(colourOf(part, block));
    const how = part[8];
    if (how === 'lit') {
      if (m?.lit === false) colour.copy(UNLIT);
      else if (night || m?.lit) colour.set('#fff3a6');
    } else if (how === 'live') {
      if (m?.live) colour.set(LIVE);
      else if (m?.live === false) colour.multiplyScalar(0.62);
    } else if (how === 'eye') colour.set(m?.sees ? '#7bf08a' : '#ff6a5c');
    else if (how === 'shine') {
      if (m?.lit === false) colour.lerp(UNLIT, 0.6);
      else if (m?.lit || night) colour.lerp(PALE, 0.25).multiplyScalar(1.25);
    } else if (how?.startsWith('party')) {
      const n = Number(how.slice(5));
      if (m?.lit === false) colour.lerp(UNLIT, 0.5);
      else if (m?.lit && m.time) colour.setHSL((m.time * 0.35 + n * 0.17) % 1, 0.85, 0.66);
    } else if (how === 'pane') {
      if (night) colour.set('#ffd75e');
      else if (block.k === 'window') colour.lerp(PALE, 0.45);
    } else if (how === 'red' && m?.red !== true) colour.multiplyScalar(0.3);
    else if (how === 'green' && m?.red === true) colour.multiplyScalar(0.3);
    else if (how === 'screen' && m?.screen) colour.setHSL((m.screen * 0.15) % 1, 0.75, 0.62);
    else if (how?.startsWith('blink'))
      colour.multiplyScalar(m?.time && Math.floor(m.time * 4) % 2 !== Number(how.slice(5)) ? 0.4 : 1);
    else if (how === 'twinkle' && m?.time) colour.multiplyScalar(0.55 + 0.45 * Math.sin(m.time * 3 + part[2] * 9));
  }

  // `motion(i)` says how block i is moving; `only(i)` leaves some of them out.
  function fill(blocks, half, { motion, night = false, only } = {}) {
    const counts = {};
    blocks.forEach((block, i) => {
      if (only && !only(i)) return;
      for (const [shape] of partsOf(block.k)) counts[shape] = (counts[shape] ?? 0) + 1;
    });
    for (const name in counts) if (counts[name] > meshes[name].instanceMatrix.count) grow(name, counts[name]);
    for (const name in meshes) counts[name] = 0;
    blocks.forEach((block, i) => {
      if (only && !only(i)) return;
      const m = motion?.(i);
      if (m?.hidden) return;
      placeBlock(block, m, half);
      for (const part of partsOf(block.k)) {
        if (!placePart(part, m, i, block)) continue;
        const mesh = meshes[part[0]],
          n = counts[part[0]];
        mesh.setMatrixAt(n, partMatrix);
        paint(part, block, m, night);
        mesh.setColorAt(n, colour);
        counts[part[0]] = n + 1;
      }
    });
    for (const name in meshes) {
      const mesh = meshes[name];
      mesh.count = counts[name];
      mesh.visible = counts[name] > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  return {
    fill,
    dispose() {
      Object.values(meshes).forEach((mesh) => {
        parent.remove(mesh);
        mesh.dispose();
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
