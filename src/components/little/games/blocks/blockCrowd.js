// Draws any number of blocks as a few instanced meshes, one per simple shape.
import * as THREE from 'three';
import { colourOf, partsOf, SHAPES } from './blockParts.js';

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

export function createCrowd(parent, { ghost = false, shadows = false, capacity = 1 } = {}) {
  const limits = { box: 4200, glow: 420, flame: 420, drum: 1800, cone: 900, ball: 3600, wedge: 420, bridge: 420, dome: 420 };
  const meshes = {};
  const geometries = [], materials = [];
  for (const [name, make] of Object.entries(SHAPES)) {
    const geometry = make();
    const see = ghost ? { transparent: true, opacity: 0.55, depthWrite: false } : {};
    const material = name === 'glow' || name === 'flame' ? new THREE.MeshBasicMaterial(see) : new THREE.MeshLambertMaterial(see);
    const mesh = new THREE.InstancedMesh(geometry, material, Math.max(4, Math.ceil(limits[name] * capacity)));
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = shadows && !ghost && name !== 'flame';
    mesh.receiveShadow = shadows && !ghost;
    geometries.push(geometry);
    materials.push(material);
    meshes[name] = mesh;
    parent.add(mesh);
  }

  const blockMatrix = new THREE.Matrix4(), partMatrix = new THREE.Matrix4(), groupMatrix = new THREE.Matrix4(), back = new THREE.Matrix4();
  const position = new THREE.Vector3(), scale = new THREE.Vector3(), turn = new THREE.Quaternion(), spin = new THREE.Quaternion();
  const colour = new THREE.Color();
  const ONE = new THREE.Vector3(1, 1, 1);

  // `motion(i)` says how block i is moving: { pose, box, scale, drop, door, roll, sway, wave, flame, quarter }.
  function fill(blocks, half, { motion, night = false, recolour = true } = {}) {
    const counts = {};
    for (const name in meshes) counts[name] = 0;
    blocks.forEach((block, i) => {
      const m = motion?.(i);
      if (m?.hidden) return;
      const quarter = m?.quarter ?? block.r;
      turn.setFromAxisAngle(Y, -quarter * Math.PI / 2);
      position.set(block.x + 0.5 - half, block.y + (m?.drop ?? 0), block.z + 0.5 - half);
      blockMatrix.compose(position, turn, ONE);
      if (m?.pose) {
        const { cx, cz } = m.box;
        groupMatrix.makeTranslation(cx - half + m.pose.dx, m.pose.dy, cz - half + m.pose.dz);
        groupMatrix.multiply(partMatrix.makeRotationY(m.pose.turn));
        groupMatrix.multiply(back.makeTranslation(half - cx, 0, half - cz));
        blockMatrix.premultiply(groupMatrix);
      }
      for (const part of partsOf(block.k)) {
        const [shape, px, py, pz, w, h, d, , extra] = part;
        if (extra === 'flame' && !m?.flame) continue;
        const mesh = meshes[shape];
        const n = counts[shape];
        if (n >= mesh.instanceMatrix.count) continue;
        position.set(px, py, pz);
        scale.set(w, h, d);
        if (shape === 'drum' && extra === 'wheel') {
          // Wheels lie on their side, so the axle runs across the car.
          spin.setFromAxisAngle(Z, m?.roll ?? 0);
          turn.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
          turn.premultiply(spin);
        } else turn.identity();
        if (extra === 'wheel' && shape === 'box') turn.setFromAxisAngle(Z, m?.roll ?? 0);
        if (extra === 'door' && m?.door) {
          turn.setFromAxisAngle(Y, -m.door);
          position.x = -0.33 + (px + 0.33) * Math.cos(m.door) - (pz - 0.36) * Math.sin(m.door);
          position.z = 0.36 + (px + 0.33) * Math.sin(m.door) + (pz - 0.36) * Math.cos(m.door);
        }
        if (extra === 'spin' && m?.spin) turn.setFromAxisAngle(Y, m.spin);
        if (extra === 'sway' && m?.sway) position.x += m.sway * (py - 0.8);
        if (extra === 'wave' && m?.wave) { turn.setFromAxisAngle(Z, m.wave); position.y += Math.abs(m.wave) * 0.12; }
        if (extra === 'flame') scale.y *= 1 + 0.25 * Math.sin(m.flame * 40);
        partMatrix.compose(position, turn, scale);
        partMatrix.premultiply(blockMatrix);
        mesh.setMatrixAt(n, partMatrix);
        if (recolour) {
          colour.set(colourOf(part, block));
          if (shape === 'glow') {
            if (night) colour.set(block.k === 'lamp' ? '#fff3a6' : '#ffd75e');
            else if (block.k === 'window') colour.lerp(new THREE.Color('#e8f7ff'), 0.45);
          }
          mesh.setColorAt(n, colour);
        }
        counts[shape] = n + 1;
      }
    });
    for (const name in meshes) {
      const mesh = meshes[name];
      mesh.count = counts[name];
      mesh.visible = counts[name] > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (recolour && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  return {
    fill,
    dispose() {
      Object.values(meshes).forEach((mesh) => { parent.remove(mesh); mesh.dispose(); });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
