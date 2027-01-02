// The land all round the board, seen from a driver's seat: a sky, round hills, and real trees, palms or moon stones.
import * as THREE from 'three';
import { bake } from '../train/trainModels.js';
import { questKit } from '../../../games/worldquest/questKit.js';
import { PLANTS } from '../../../games/dinos/jungle.js';
import { shelf } from '../../../shared/sculpted.js';
import { ground } from '../../../shared/texture.js';
import { SHAPES } from '../rescue/streetShapes.data.js';

const streetPart = shelf(SHAPES);
const TAU = Math.PI * 2;
const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
// What grows in each world, and how blue and far its hills look.
const WILD = {
  meadow: { grow: ['tree', 'tree2', 'bush', 'tree'], hill: '#6fbf5c', far: '#9ad0b4' },
  river: { grow: ['tree2', 'bush', 'tree', 'bush'], hill: '#57b58f', far: '#94d3cf' },
  castle: { grow: ['tree', 'pine', 'bush', 'pine'], hill: '#74b04f', far: '#a3c9a6' },
  dino: { grow: ['palm', 'bloom', 'palm', 'stone'], hill: '#8fc061', far: '#e3c48d' },
  sea: { grow: ['palm', 'stone', 'palm', 'bloom'], hill: '#f0d690', far: '#9fdcc4' },
  snow: { grow: ['pineS', 'treeS', 'pineS', 'bushS'], hill: '#f1f8ff', far: '#c9dff0' },
  globe: { grow: ['tree', 'bush', 'tree2', 'bush'], hill: '#a9def8', far: '#d5efff' },
  city: { grow: ['tree', 'tree2', 'bush', 'tree2'], hill: '#b7b0cc', far: '#cfd3ea' },
  blank: { grow: ['stone', 'bush', 'stone', 'tree'], hill: '#d9cbc4', far: '#dcd9ea' },
  moon: { grow: ['moon', 'crater', 'moon', 'moon'], hill: '#aab5ca', far: '#7f8bab' },
};
const SIZES = { tree: 0.85, tree2: 0.85, pine: 0.9, bush: 0.9, palm: 0.5, bloom: 0.75, stone: 0.8, moon: 1, crater: 1.2 };

// One thing that grows, as one shape with its own colours.
function shapeOf(kit, id) {
  const snow = id.endsWith('S'),
    name = snow ? id.slice(0, -1) : id;
  if (SHAPES[name]) return streetPart(name, { flower: snow ? null : '#ff6fa3' }, snow);
  const g = new THREE.Group();
  if (name === 'stone') PLANTS.rock(kit, g, 3);
  else if (name === 'moon') {
    kit.egg(g, '#9ba6bd', [0, 0.3, 0], [1.6, 1.2, 1.4]);
    kit.egg(g, '#b5bfd2', [0.8, 0.15, 0.4], [0.9, 0.7, 0.9]);
    kit.egg(g, '#8c97b0', [-0.7, 0.1, 0.5], [0.7, 0.5, 0.6]);
  } else if (name === 'crater') {
    kit.hoop(g, 1.3, 0.24, '#c3ccdc', 0, 0.03, 0).rotation.x = Math.PI / 2;
    kit.egg(g, '#8c97b0', [0, 0.02, 0], [2.4, 0.06, 2.4]);
  } else PLANTS[name](kit, g, 4);
  bake(g, new THREE.MeshBasicMaterial());
  return g.children[0].geometry;
}
// A dark sky gets stars.
function skyOf(top, low, stars) {
  const c = document.createElement('canvas');
  c.width = stars ? 2048 : 4;
  c.height = stars ? 1024 : 256;
  const g = c.getContext('2d'),
    paint = g.createLinearGradient(0, 0, 0, c.height);
  paint.addColorStop(0, top);
  paint.addColorStop(0.5, low);
  paint.addColorStop(1, low);
  g.fillStyle = paint;
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < (stars ? 260 : 0); i += 1) {
    g.fillStyle = ['#ffffff', '#fff3c4', '#cfe0ff'][i % 3];
    g.globalAlpha = 0.45 + odd(i) * 0.55;
    g.beginPath();
    g.arc(odd(i + 3) * 2048, 90 + odd(i + 11) * 390, 0.9 + odd(i + 20) * 1.5, 0, TAU);
    g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createLand(keep, size, weak) {
  const outside = new THREE.Group(),
    spot = new THREE.Matrix4(),
    turn = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    tint = new THREE.Color(),
    landMat = keep(new THREE.MeshStandardMaterial({ roughness: 1 })),
    hillMat = keep(new THREE.MeshStandardMaterial({ roughness: 1 })),
    leafMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })),
    cloudMat = keep(new THREE.MeshBasicMaterial({ fog: false })),
    skyMat = keep(new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false })),
    woods = new Map(),
    skies = new Map();
  ground(keep, landMat);
  let kit = null;
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(120, 32, 20)), skyMat);
  dome.renderOrder = -2;
  const land = new THREE.Mesh(keep(new THREE.CircleGeometry(100, 64)), landMat);
  land.rotation.x = -Math.PI / 2;
  land.position.y = -0.5;
  // Two rings of soft hills, the far ones paler.
  const HILLS = 34,
    hills = keep(new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1, weak ? 24 : 40, weak ? 12 : 20)), hillMat, HILLS));
  for (let i = 0; i < HILLS; i += 1) {
    const back = i % 2,
      a = (i / HILLS) * TAU + odd(i) * 0.14,
      far = back ? 56 : 31 + odd(i + 5) * 9,
      wide = back ? 13 + odd(i) * 7 : 6 + odd(i + 2) * 5;
    hills.setMatrixAt(
      i,
      spot.compose(
        new THREE.Vector3(Math.cos(a) * far, -1.4, Math.sin(a) * far),
        turn.identity(),
        new THREE.Vector3(wide, back ? 7 + odd(i + 9) * 6 : 2.6 + odd(i + 3) * 2.8, wide),
      ),
    );
  }
  hills.frustumCulled = false;
  const PUFFS = 5,
    clouds = keep(new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1, 20, 14)), cloudMat, 11 * PUFFS));
  for (let i = 0; i < 11 * PUFFS; i += 1) {
    const one = Math.floor(i / PUFFS),
      part = (i % PUFFS) - 2,
      a = (one / 11) * TAU + odd(one) * 0.3,
      wide = (2.6 - Math.abs(part) * 0.62) * (0.8 + odd(one + 4) * 0.5);
    clouds.setMatrixAt(
      i,
      spot.compose(
        new THREE.Vector3(
          Math.cos(a) * 44 - Math.sin(a) * part * 1.9,
          10.5 + odd(one + 8) * 6 + (part % 2 ? 0 : 0.5),
          Math.sin(a) * 44 + Math.cos(a) * part * 1.9,
        ),
        turn.identity(),
        new THREE.Vector3(wide, wide * 0.72, wide),
      ),
    );
  }
  clouds.frustumCulled = false;
  outside.add(dome, land, hills, clouds);

  // Only made when he drives in this world for the first time.
  function wood(id) {
    if (!woods.has(id)) {
      kit ??= questKit({ low: true });
      const g = new THREE.Group(),
        { grow } = WILD[id] ?? WILD.meadow,
        many = weak ? 40 : 68,
        kinds = [...new Set(grow)];
      kinds.forEach((kind) => {
        const mine = Array.from({ length: many }, (_, i) => i).filter((i) => grow[i % grow.length] === kind),
          name = kind.replace(/S$/, ''),
          shape = shapeOf(kit, kind),
          // The shelf lends its shapes to every game; what was made here is thrown away here.
          all = keep(new THREE.InstancedMesh(SHAPES[name] ? shape : keep(shape), leafMat, mine.length));
        mine.forEach((i, n) => {
          const a = i * 2.399,
            far = size * 0.75 + 3.4 + (i / many) * 17 + odd(i) * 2,
            big = (SIZES[name] ?? 1) * (0.75 + odd(i + 7) * 0.5);
          all.setMatrixAt(
            n,
            spot.compose(
              new THREE.Vector3(Math.cos(a) * far, -0.5, Math.sin(a) * far),
              turn.setFromAxisAngle(up, odd(i + 3) * TAU),
              new THREE.Vector3(big, big, big),
            ),
          );
        });
        all.frustumCulled = false;
        g.add(all);
      });
      outside.add(g);
      woods.set(id, g);
    }
    return woods.get(id);
  }
  const paint = (i, colour) => hills.setColorAt(i, tint.set(colour).multiplyScalar(0.94 + odd(i + 1) * 0.12));
  return {
    outside,
    dress(world, night, shown) {
      outside.visible = shown;
      if (!shown) return;
      const look = WILD[world.id] ?? WILD.meadow,
        mine = wood(WILD[world.id] ? world.id : 'meadow'),
        dark = night || world.id === 'moon',
        key = `${world.id}${night}`;
      woods.forEach((g) => (g.visible = g === mine));
      for (let i = 0; i < HILLS; i += 1) paint(i, i % 2 ? look.far : look.hill);
      hills.instanceColor.needsUpdate = true;
      landMat.color.set(world.plate);
      landMat.userData.lay?.(landMat.color);
      if (!skies.has(key)) {
        const low = tint.set(night ? '#3a4585' : world.sky).clone(),
          top = low.clone().multiplyScalar(dark ? 0.35 : 0.6);
        if (!dark) top.lerp(new THREE.Color('#3f9df0'), 0.5);
        skies.set(
          key,
          keep(skyOf(`#${top.getHexString()}`, `#${low.lerp(new THREE.Color('#ffffff'), dark ? 0 : 0.3).getHexString()}`, dark)),
        );
      }
      skyMat.map = skies.get(key);
      skyMat.needsUpdate = true;
      cloudMat.color.set(night ? '#4a568f' : '#ffffff');
      clouds.visible = world.id !== 'moon';
    },
    dispose: () => kit?.dispose(),
  };
}
