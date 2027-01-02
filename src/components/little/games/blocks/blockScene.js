// The board he builds on, its light, and the land all round it that is seen from a driver's seat.
import * as THREE from 'three';
import { isLightDevice, shadowSize } from '../../../shared/graphics.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WORLD } from './blockCatalog.js';
import { createLand } from './blockLand.js';
import { pit } from './blockBrick.js';

const NIGHT = '#3a4585';

export function createScene(size) {
  const half = size / 2;
  const scene = new THREE.Scene();
  const owned = [];
  const keep = (thing) => {
    owned.push(thing);
    return thing;
  };
  const shadows = !isLightDevice();
  const hemi = new THREE.HemisphereLight('#ffffff', '#a89bb0', 2.1);
  const sun = new THREE.DirectionalLight('#fff4d8', 1.5);
  sun.position.set(6, 14, 9);
  sun.castShadow = shadows;
  sun.shadow.mapSize.setScalar(shadowSize(1024));
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 45 });
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun);

  // The board and its holes.
  const board = new THREE.Group();
  const paint = () => keep(new THREE.MeshPhongMaterial({ specular: '#2c2c2c', shininess: 40 }));
  const [plateMat, pitMat, rimMat] = Array.from({ length: 3 }, paint);
  pitMat.vertexColors = true;
  const plate = new THREE.Mesh(keep(new THREE.BoxGeometry(size, 0.3, size)), plateMat);
  plate.position.y = -0.15;
  plate.receiveShadow = true;
  const rim = new THREE.Mesh(keep(new RoundedBoxGeometry(size + 0.5, 0.62, size + 0.5, 3, 0.26)), rimMat);
  rim.position.y = -0.36;
  const pits = keep(new THREE.InstancedMesh(keep(pit()), pitMat, size * size));
  const spot = new THREE.Matrix4();
  // Under a road or a track there is no hole. `under`: the squares, as numbers.
  let bare = null;
  const layPits = (under) => {
    const now = [...under].sort((a, b) => a - b).join();
    if (now === bare) return;
    bare = now;
    for (let i = 0; i < size * size; i += 1)
      pits.setMatrixAt(
        i,
        spot.makeTranslation((i % size) + 0.5 - half, under.has(i) ? -0.14 : 0, Math.floor(i / size) + 0.5 - half),
      );
    pits.instanceMatrix.needsUpdate = true;
  };
  layPits(new Set());
  board.add(plate, rim, pits);

  // Only for the driver's seat: ground as far as he can see, hills, trees and a sky.
  const land = createLand(keep, size, isLightDevice());
  scene.add(board, land.outside);

  let world = WORLD.meadow,
    night = false,
    riding = false;
  const sky = new THREE.Color(),
    fog = new THREE.Fog('#ffffff', 30, 105);
  const dress = () => {
    sky.set(night ? NIGHT : world.sky);
    fog.color.copy(sky);
    scene.background = riding ? sky : null;
    scene.fog = riding ? fog : null;
    land.dress(world, night, riding);
    plateMat.color.set(world.plate);
    pitMat.color.set(world.plate);
    rimMat.color.set(world.rim);
    hemi.intensity = night ? 1.3 : 2.1;
    hemi.color.set(night ? '#8ea2ff' : '#ffffff');
    sun.intensity = night ? 0.6 : 1.5;
    sun.color.set(night ? '#9fb4ff' : '#fff4d8');
  };
  dress();

  return {
    scene,
    board,
    shadows,
    keep,
    layPits,
    setWorld(id) {
      world = WORLD[id] ?? WORLD.meadow;
      dress();
    },
    setNight(on) {
      night = on;
      dress();
    },
    setRiding(on) {
      riding = on;
      dress();
    },
    dispose() {
      land.dispose();
      owned.forEach((thing) => thing.dispose());
      sun.shadow.map?.dispose();
    },
  };
}
