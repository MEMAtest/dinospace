import { Box3, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { LAND } from './landModels.js';
import { OLD } from './oldModels.js';
import { SEA } from './seaModels.js';
import { CREW } from './crewModels.js';
import { ICE } from './iceModels.js';
import { JUNGLE } from './jungleModels.js';

const MORE = {
  calf: (k, g) => LAND.elephant(k, g, true), cub: (k, g) => LAND.lion(k, g, 'cub'), lioness: (k, g) => LAND.lion(k, g, 'mum'),
  hermit: (k, g) => { SEA.crab(k, g); const s = new Group(); SEA.shell(k, s); s.position.set(-0.42, 0.02, 0); s.scale.setScalar(0.92); g.add(s); },
  ...Object.fromEntries([['shellS', 0.6], ['shellM', 0.92], ['shellL', 1.35]].map(([id, size]) => [id, (k, g) => { const s = new Group(); SEA.shell(k, s, ...(id === 'shellS' ? ['#8fd3ff', '#ffffff'] : id === 'shellL' ? ['#ffb84d', '#fff3d6'] : [])); s.scale.setScalar(size); g.add(s); }])),
  // A little hill of sand with a flag: something is buried here.
  mound: (k, g) => { k.egg(g, '#e6bd78', [0, 0.05, 0], [3, 1.5, 2.6]); k.egg(g, '#f0cd8d', [-0.4, 0.2, 0.3], [1.9, 1.4, 1.6]); k.limb(g, '#8a5a34', [0.5, 0.5, 0], [0.5, 2.1, 0], 0.05); const flag = k.part(g, [0.5, 1.85, 0], ['y', 0.3, 3, 0]); k.box(flag, 0.72, 0.44, 0.05, '#ff5d6c', 0.38, 0, 0, 0.02); },
  waterhole: (k, g) => { k.egg(g, '#b98a55', [0, -0.12, 0], [6.4, 0.5, 4.6]); k.egg(g, '#8a6238', [0, 0, 0], [5.4, 0.32, 3.7]); for (let i = 0; i < 11; i += 1) { const a = i / 11 * Math.PI * 2; k.rock(g, 0.3 + (i % 3) * 0.09, i % 2 ? '#b9a78f' : '#a3937f', Math.cos(a) * 3.05, 0.1, Math.sin(a) * 2.15); } },
  round: (k, g) => OLD.piece(k, g, 'round'), square: (k, g) => OLD.piece(k, g, 'square'), three: (k, g) => OLD.piece(k, g, 'three'), moon: (k, g) => OLD.piece(k, g, 'moon'),
};
const ALL = { ...SEA, ...LAND, ...OLD, ...CREW, ...ICE, ...JUNGLE, ...MORE };
export const MODELS = Object.freeze(Object.keys(ALL));
// People are built whole elsewhere; everything else fills the group it is given.
export function buildThing(k, id) {
  const g = new Group();
  if (['amari', 'askia', 'pip'].includes(id)) return CREW[id](k, { copy: (made) => made });
  ALL[id](k, g);
  return g;
}

// Which way each thing turns for its picture.
const FLAT = new Set(['scroll', 'book', 'tablet', 'round', 'square', 'three', 'moon', 'net', 'teddy', 'robot', 'bulb', 'fancoral', 'pot', 'candle', 'cupcake', 'ball', 'banana', 'brush', 'hammer', 'bag', 'shell', 'shellS', 'shellM', 'shellL', 'coral', 'can', 'bottle', 'water', 'leaves', 'meat', 'milk', 'tent', 'reeds', 'oillamp', 'toyhorse', 'digger', 'rocket', 'mango', 'nuts', 'seed', 'sprout', 'bigtree', 'rain', 'aurora', 'icebase', 'bskull', 'bleg', 'btail', 'brib', 'bones']);
export function snapThing(renderer, k, id, { ratio = 1, px = 260, all = null, build = buildThing } = {}) {
  const g = build(k, id), set = new Scene(), lamp = new DirectionalLight('#fff4d8', 2.2), box = new Box3(), size = new Vector3(), mid = new Vector3();
  // Low, flat things are looked at from above.
  const over = ['starfish', 'nest', 'braincoral', 'puddle', 'icemelt', 'spawn', 'tadpole', 'icehole', 'bromeliad', 'patch'].includes(id);
  g.rotation.set(over ? 0.75 : FLAT.has(id) ? 0.1 : 0, FLAT.has(id) ? -0.2 : -0.62, 0, 'XYZ'); g.updateMatrixWorld(true); lamp.position.set(-3, 6, 7); set.add(g, new HemisphereLight('#ffffff', '#e9dcc8', 2.3), lamp);
  box.setFromObject(g); box.getSize(size); box.getCenter(mid);
  const same = id.startsWith('shell') && id.length === 6 ? 1.75 : null, span = (all ?? same ?? Math.max(size.x, size.y)) * 1.06, cam = new PerspectiveCamera(20, 1, 0.1, 80), back = span / 2 / Math.tan(Math.PI / 18) + size.z / 2;
  cam.position.set(mid.x, mid.y + back * 0.12, mid.z + back); cam.lookAt(mid);
  const was = [renderer.domElement.width / ratio, renderer.domElement.height / ratio], n = Math.floor(Math.min(px, renderer.domElement.width, renderer.domElement.height)), out = document.createElement('canvas'), shadows = renderer.shadowMap.enabled;
  out.width = out.height = n; renderer.shadowMap.enabled = false; renderer.setViewport(0, 0, n / ratio, n / ratio); renderer.setScissor(0, 0, n / ratio, n / ratio); renderer.setScissorTest(true); renderer.setClearColor('#ffffff', 0); renderer.clear(); renderer.render(set, cam);
  out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - n, n, n, 0, 0, n, n);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, ...was); renderer.shadowMap.enabled = shadows;
  return out.toDataURL('image/webp', 0.9);
}
