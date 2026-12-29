// Glowing boxes round blocks, and soft light round lamps.
import * as THREE from 'three';
import { PIECE } from './blockCatalog.js';
import { tall } from './blockLogic.js';

// `through`: seen even when something stands in front of it.
export function createGlow(parent, half, colour, opacity, through = false) {
  const geometry = new THREE.BoxGeometry(1.1, 1, 1.1);
  const material = new THREE.MeshBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: !through,
  });
  let mesh = null,
    room = 0;
  const spot = new THREE.Matrix4();
  return {
    fill(blocks) {
      if (blocks.length > room) {
        if (mesh) {
          parent.remove(mesh);
          mesh.dispose();
        }
        room = Math.max(16, Math.ceil(blocks.length * 1.5));
        mesh = new THREE.InstancedMesh(geometry, material, room);
        mesh.frustumCulled = false;
        mesh.renderOrder = 2;
        parent.add(mesh);
      }
      if (!mesh) return;
      blocks.forEach((b, i) => {
        const high = PIECE[b.k].flat ? 0.24 : tall(b.k) + 0.06;
        spot.makeScale(1, high, 1).setPosition(b.x + 0.5 - half, b.y + high / 2 - 0.03, b.z + 0.5 - half);
        mesh.setMatrixAt(i, spot);
      });
      mesh.count = blocks.length;
      mesh.visible = blocks.length > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
    show(on) {
      if (mesh) mesh.visible = on && mesh.count > 0;
    },
    dispose() {
      mesh?.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

const MANY = 160;
export function createHalos(parent, keep) {
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const paint = dot.getContext('2d');
  const fade = paint.createRadialGradient(32, 32, 4, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,230,130,.85)');
  fade.addColorStop(1, 'rgba(255,200,60,0)');
  paint.fillStyle = fade;
  paint.fillRect(0, 0, 64, 64);
  const geometry = keep(new THREE.BufferGeometry());
  const at = new THREE.BufferAttribute(new Float32Array(MANY * 3), 3);
  geometry.setAttribute('position', at);
  const material = keep(
    new THREE.PointsMaterial({
      map: keep(new THREE.CanvasTexture(dot)),
      size: 3,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  parent.add(points);
  return {
    points,
    fill(spots) {
      const list = spots.slice(0, MANY);
      list.forEach(([x, y, z], i) => at.setXYZ(i, x, y, z));
      at.needsUpdate = true;
      points.visible = list.length > 0;
      geometry.setDrawRange(0, list.length);
    },
  };
}
