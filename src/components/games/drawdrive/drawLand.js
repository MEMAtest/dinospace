import { Box3, CanvasTexture, Group, InstancedMesh, Matrix4, MeshStandardMaterial, SRGBColorSpace, SphereGeometry } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { odd } from '../dinos/stage.js';
import { LOOKS, buildSide } from '../racer/raceModels.js';
import { clearOf } from './drawPath.js';
import { LANDMARKS } from '../../shared/scenery/landmarks.js';
import { makeGround } from './drawGround.js';

const SKY = {
  sky: ['#3f9df0', '#dff4ff'],
  fog: '#d3efff',
  land: ['#8fd2ff', '#a9ddff'],
  road: '#ffe04a',
  near: [],
  far: [],
  wave: [],
  air: ['#ffffff', '#bfe4ff', 2],
  sun: ['#fff6df', 2.3],
};
export const lookOf = (land) => LOOKS[land] ?? SKY;
// How much room each thing needs, and how big it stands beside the road.
const SIZE = { tree: 1.5, house: 1.5, palm: 1.4, field: 0.9, temple: 1, castle: 1.1, lodge: 1.2, windmill: 1.1, barn: 1 };
// Bigger things, one or two in each land: they stand further from the road.
const MARKS = {
  meadow: ['field', 'windmill', 'barn', 'field'],
  dino: ['temple', 'kopje', 'kopje'],
  snow: ['lodge', 'igloo', 'lodge'],
  candy: ['castle', 'toadhouse', 'toadhouse'],
  space: [],
};
const build = (low, id) => {
  if (!LANDMARKS[id]) return buildSide(low, id);
  const g = new Group();
  LANDMARKS[id](low, g, 1);
  return g;
};

// The ground, the sky and what grows beside the road.
export function makeLand(stage) {
  const { scene, own, solid, glow, low } = stage,
    skies = new Map(),
    made = new Map(),
    ground = makeGround(own, scene),
    puffs = new InstancedMesh(
      own(new SphereGeometry(1, 12, 9)),
      own(new MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#9fc4e8', emissiveIntensity: 0.28 })),
      150,
    ),
    things = new Group();
  puffs.visible = false;
  puffs.frustumCulled = false;
  scene.add(puffs, things);
  const m4 = new Matrix4();
  for (let i = 0; i < 150; i += 1) {
    // Clouds are five balls together.
    const n = Math.floor(i / 5),
      a = n * 2.4,
      r = 9 + Math.sqrt(n) * 14,
      s = 3.4 + odd(i) * 3.2;
    m4.makeScale(s * 1.25, s * 0.62, s).setPosition(
      Math.cos(a) * r + ((i % 5) - 2) * 4,
      -12 - odd(n + 40) * 5 + (i % 5 === 2 ? 1.6 : 0),
      Math.sin(a) * r + (odd(i + 9) - 0.5) * 4,
    );
    puffs.setMatrixAt(i, m4);
  }
  function sky(land, look) {
    if (!skies.has(land)) {
      const c = document.createElement('canvas');
      c.width = 8;
      c.height = 512;
      const g = c.getContext('2d'),
        paint = g.createLinearGradient(0, 0, 0, 512);
      paint.addColorStop(0, look.sky[0]);
      paint.addColorStop(0.62, look.sky[1]);
      paint.addColorStop(1, look.fog);
      g.fillStyle = paint;
      g.fillRect(0, 0, 8, 512);
      const map = own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      skies.set(land, map);
    }
    scene.background = skies.get(land);
    scene.fog.color.set(look.fog);
  }
  function thing(id) {
    if (!made.has(id)) {
      const one = bake(build(low, id), solid, glow);
      one.userData.tall = new Box3().setFromObject(one).max.y;
      made.set(id, one);
    }
    const model = made.get(id);
    let bones = false;
    model.traverse((node) => (bones ||= Boolean(node.isSkinnedMesh)));
    if (!bones) return model.clone();
    // Somebody with a skeleton cannot be copied: each one is made for itself.
    const own1 = bake(build(low, id), solid, glow);
    alone.push(own1);
    return own1;
  }
  let waving = [],
    alone = [];
  return {
    // `keep` are places which must stay empty, as [x, z, how wide].
    lay(land, strokes, box, keep = [], seed = 1) {
      const look = lookOf(land),
        air = !LOOKS[land];
      sky(land, look);
      ground.drop();
      puffs.visible = air;
      stage.light3(look.air, look.sun);
      things.clear();
      alone.forEach(unbake);
      alone = [];
      waving = [];
      if (air) return;
      const painted = ground.lay(land, strokes, box, seed, stage.light);
      const taken = [...keep.map(([x, z, r]) => [x, z, r]), ...painted],
        put = (id, x, z, r, size, turn) => {
          if (clearOf(strokes, x, z) < 3 + r || taken.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r)) return null;
          const g = thing(id);
          g.position.set(x, 0, z);
          g.scale.setScalar(size);
          g.rotation.y = turn;
          things.add(g);
          taken.push([x, z, r]);
          return g;
        };
      const w = box.right - box.left,
        h = box.bottom - box.top;
      // Tall things never stand between him and the road.
      const hides = (id, big, x, z) => {
        thing(id);
        return (
          made.get(id).userData.tall * big > 2.8 && z > box.top && z < box.bottom + 26 && x > box.left - 6 && x < box.right + 6
        );
      };
      // Friends stand close to the road and hop when he comes by.
      for (let i = 0; i < 40 && waving.length < 4; i += 1) {
        const x = box.left - 7 + odd(i * 3 + seed) * (w + 14),
          z = box.top - 7 + odd(i * 7 + seed) * (h + 14);
        if (clearOf(strokes, x, z) > 9) continue;
        if (look.wave.length && hides(look.wave[i % look.wave.length], 1.5, x, z)) continue;
        const g = look.wave.length && put(look.wave[i % look.wave.length], x, z, 1.6, 1.5, -Math.PI / 2 + odd(i) - 0.5);
        if (g) waving.push({ g, x, z, t: 9 });
      }
      const marks = MARKS[land];
      for (let i = 0, n = 0; i < 120 && n < marks.length; i += 1) {
        const x = box.left - 30 + odd(i * 4 + seed) * (w + 60),
          z = box.top - 26 + odd(i * 9 + seed) * (h + 44);
        if (hides(marks[n], SIZE[marks[n]] ?? 1.3, x, z)) continue;
        if (put(marks[n], x, z, 6.5, SIZE[marks[n]] ?? 1.3, odd(i) * 1.2 - 0.6)) n += 1;
      }
      for (let i = 0; i < 220 && things.children.length < 74; i += 1) {
        const out = i > 110,
          list = out ? look.far : look.near,
          id = list[Math.floor(odd(i * 5 + seed) * list.length)],
          x = box.left - (out ? 46 : 12) + odd(i * 2 + seed) * (w + (out ? 92 : 24)),
          z = box.top - (out ? 46 : 12) + odd(i * 11 + seed) * (h + (out ? 80 : 24)),
          big = SIZE[id] ?? 1.3;
        if (!id) continue;
        if (hides(id, big, x, z)) continue;
        put(id, x, z, out ? 3 : 1.4, big * (0.85 + odd(i) * 0.4), odd(i + 3) * 6.28);
      }
    },
    tick(dt, clock, car, reduced) {
      for (const one of waving) {
        one.t += dt;
        if (car && one.t > 1.2 && Math.hypot(one.x - car.x, one.z - car.z) < 9) one.t = 0;
        one.g.position.y = one.t < 1 && !reduced ? Math.abs(Math.sin(one.t * Math.PI * 2)) * 1.3 : 0;
      }
      if (!reduced) puffs.position.x = Math.sin(clock * 0.06) * 6;
    },
    dispose() {
      ground.drop();
      made.forEach(unbake);
      alone.forEach(unbake);
      puffs.dispose();
    },
  };
}
