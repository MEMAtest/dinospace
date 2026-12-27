// The board he builds on, its light, and the land all round it that is seen from a driver's seat.
import * as THREE from 'three';
import { isLightDevice, shadowSize } from '../../../shared/graphics.js';
import { WORLD } from './blockCatalog.js';
import { roadRadius } from './blockLife.js';

const NIGHT = '#141a3a';
const TREES = { dino: '#4f9d4a', moon: '#8f9ab3' };

export function createScene(size) {
  const half = size / 2;
  const scene = new THREE.Scene();
  const owned = [];
  const keep = (thing) => {
    owned.push(thing);
    return thing;
  };
  const shadows = !isLightDevice();
  const hemi = new THREE.HemisphereLight('#ffffff', '#7d8f6a', 2.1);
  const sun = new THREE.DirectionalLight('#fff4d8', 1.5);
  sun.position.set(6, 14, 9);
  sun.castShadow = shadows;
  sun.shadow.mapSize.setScalar(shadowSize(1024));
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 45 });
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun);

  // The board, its studs and the road round it.
  const board = new THREE.Group();
  const paint = () => keep(new THREE.MeshLambertMaterial());
  const [plateMat, studMat, rimMat, roadMat, landMat, hillMat, treeMat] = Array.from({ length: 7 }, paint);
  const cloudMat = keep(new THREE.MeshBasicMaterial({ fog: false }));
  const plate = new THREE.Mesh(keep(new THREE.BoxGeometry(size, 0.3, size)), plateMat);
  plate.position.y = -0.15;
  plate.receiveShadow = true;
  const rim = new THREE.Mesh(keep(new THREE.BoxGeometry(size + 0.4, 0.4, size + 0.4)), rimMat);
  rim.position.y = -0.33;
  const studs = keep(new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10)), studMat, size * size));
  const spot = new THREE.Matrix4();
  for (let i = 0; i < size * size; i += 1)
    studs.setMatrixAt(i, spot.makeTranslation((i % size) + 0.5 - half, 0.02, Math.floor(i / size) + 0.5 - half));
  const road = new THREE.Mesh(keep(new THREE.RingGeometry(roadRadius(size) - 0.7, roadRadius(size) + 0.7, 64)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = -0.4;
  road.receiveShadow = true;
  road.visible = false;
  board.add(plate, rim, studs, road);

  // Only for the driver's seat: ground as far as he can see, hills and a sky.
  const outside = new THREE.Group();
  const land = new THREE.Mesh(keep(new THREE.CircleGeometry(90, 40)), landMat);
  land.rotation.x = -Math.PI / 2;
  land.position.y = -0.5;
  const hills = keep(new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1, 14, 10)), hillMat, 26));
  const turn = new THREE.Quaternion();
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.4,
      far = 26 + ((i * 7) % 5) * 5;
    const wide = 5 + ((i * 3) % 4) * 1.7;
    hills.setMatrixAt(
      i,
      spot.compose(
        new THREE.Vector3(Math.cos(a) * far, -1.2, Math.sin(a) * far),
        turn,
        new THREE.Vector3(wide, 3 + (i % 3) * 1.6, wide),
      ),
    );
  }
  // Trees (or moon rocks) between the board and the hills, and clouds above.
  const trees = keep(new THREE.InstancedMesh(keep(new THREE.ConeGeometry(0.8, 2.6, 8)), treeMat, 60));
  for (let i = 0; i < 60; i += 1) {
    const a = i * 2.4,
      far = size * 0.75 + 3 + ((i * 7) % 11);
    const tall = 0.7 + ((i * 5) % 7) * 0.13;
    trees.setMatrixAt(
      i,
      spot.compose(
        new THREE.Vector3(Math.cos(a) * far, 1.3 * tall - 0.5, Math.sin(a) * far),
        turn,
        new THREE.Vector3(tall, tall, tall),
      ),
    );
  }
  const clouds = keep(new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1, 12, 8)), cloudMat, 27));
  for (let i = 0; i < 27; i += 1) {
    const a = Math.floor(i / 3) * 0.7,
      part = (i % 3) - 1;
    const wide = part ? 2.2 : 3.2;
    const at = new THREE.Vector3(
      Math.cos(a) * 34 - Math.sin(a) * part * 3,
      13 + (Math.floor(i / 3) % 3) * 2.5,
      Math.sin(a) * 34 + Math.cos(a) * part * 3,
    );
    clouds.setMatrixAt(i, spot.compose(at, turn, new THREE.Vector3(wide, wide * 0.55, wide)));
  }
  outside.add(land, hills, trees, clouds);
  outside.visible = false;
  scene.add(board, outside);

  let world = WORLD.meadow,
    night = false,
    riding = false;
  const sky = new THREE.Color(),
    fog = new THREE.Fog('#ffffff', 24, 70);
  const dress = () => {
    sky.set(night ? NIGHT : world.sky);
    fog.color.copy(sky);
    scene.background = riding ? sky : null;
    scene.fog = riding ? fog : null;
    outside.visible = riding;
    plateMat.color.set(world.plate);
    studMat.color.set(world.stud);
    rimMat.color.set(world.rim);
    roadMat.color.set(world.road);
    landMat.color.set(world.plate);
    hillMat.color.set(world.stud).multiplyScalar(0.86);
    treeMat.color.set(TREES[world.id] ?? '#2f9e52');
    cloudMat.color.set(night ? '#2b3468' : '#ffffff');
    clouds.visible = world.id !== 'moon';
    hemi.intensity = night ? 1.3 : 2.1;
    hemi.color.set(night ? '#8ea2ff' : '#ffffff');
    sun.intensity = night ? 0.6 : 1.5;
    sun.color.set(night ? '#9fb4ff' : '#fff4d8');
  };
  dress();

  return {
    scene,
    board,
    road,
    shadows,
    keep,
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
      owned.forEach((thing) => thing.dispose());
      sun.shadow.map?.dispose();
    },
  };
}
