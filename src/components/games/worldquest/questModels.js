import { Group } from 'three';
import { LAND } from './landModels.js';
import { OLD } from './oldModels.js';
import { SEA } from './seaModels.js';
import { CREW } from './crewModels.js';
import { ICE } from './iceModels.js';
import { JUNGLE } from './jungleModels.js';
import { UK } from './ukModels.js';
import { JAPAN } from './japanModels.js';
import { AUSTRALIA } from './australiaModels.js';
import { CHINA } from './chinaModels.js';
import { ARCTIC } from './arcticModels.js';
import { FAR_RIDES } from './farRides.js';
import { ANIMAL_IDS, buildAnimal } from './animals.js';

// Puts one animal inside something bigger. Its moving parts still move.
const join = (k, g, id, [x, y, z] = [0, 0, 0], turn = 0, size = 1) => { const one = buildAnimal(k, new Group(), id); one.position.set(x, y, z); one.rotation.y = turn; one.scale.setScalar(size); g.add(one); (g.userData.wheels ??= []).push(...one.userData.wheels); return one; };
const MORE = {
  hermit: (k, g) => { join(k, g, 'crab'); const s = new Group(); SEA.shell(k, s); s.position.set(-0.42, 0.02, 0); s.scale.setScalar(0.92); g.add(s); },
  ...Object.fromEntries([['shellS', 0.6], ['shellM', 0.92], ['shellL', 1.35]].map(([id, size]) => [id, (k, g) => { const s = new Group(); SEA.shell(k, s, ...(id === 'shellS' ? ['#8fd3ff', '#ffffff'] : id === 'shellL' ? ['#ffb84d', '#fff3d6'] : [])); s.scale.setScalar(size); g.add(s); }])),
  tadpole: (k, g) => { k.egg(g, '#3fb4ff', [0, 0.04, 0], [1.9, 0.16, 1.3]); k.egg(g, '#c9ecff', [-0.44, 0.11, 0.3], [0.44, 0.05, 0.18]); join(k, g, 'taddy'); },
  huddle: (k, g) => { for (const [x, z, s, t] of [[0, 0.5, 1, -0.5], [-0.62, -0.1, 0.96, 0.3], [0.62, -0.2, 0.98, -1.2], [0.1, 0.95, 0.72, -0.8]]) join(k, g, s < 0.8 ? 'chick' : 'emperor', [x, 0, z], t, s); },
  // Home again: hanging upside down from his branch, the way sloths do.
  slothhome: (k, g) => { JUNGLE.slothtree(k, g); const one = join(k, g, 'slothhang', [0.62, 1.5, 0.24]); one.rotation.set(0, Math.PI, Math.PI / 2, 'YXZ'); one.userData.wheels[0].rotation.y = 1.15; },
  // Three friends in a warm bath.
  ...Object.fromEntries(['bathone', 'bathtime'].map((id) => [id, (k, g) => { JAPAN.hotspring(k, g); for (const [x, z, t] of id === 'bathone' ? [[0, 0.1, -1]] : [[-0.95, 0.1, -0.5], [0.95, 0, -1.9], [0.05, -0.55, -1.2]]) join(k, g, 'monkeysit', [x, -0.34, z], t, 1.5); }])),
  // Mum before her joey hops in, a koala up in his tree, and a platypus in the creek.
  bigroo: (k, g) => { join(k, g, 'joey'); },
  koalahome: (k, g) => { AUSTRALIA.gumtree(k, g); k.limb(g, '#e9dfcc', [0, 1.2, 0.1], [0.98, 1.36, 0.46], 0.11); join(k, g, 'koala', [0.5, 1.2, 0.3], -0.7, 1.1); },
  platyswim: (k, g) => { AUSTRALIA.creek(k, g); join(k, g, 'platypus', [0.1, 0.16, 0.3], -0.6, 1.5); },
  // A little hill of sand with a flag: something is buried here.
  mound: (k, g) => { k.egg(g, '#e6bd78', [0, 0.05, 0], [3, 1.5, 2.6]); k.egg(g, '#f0cd8d', [-0.4, 0.2, 0.3], [1.9, 1.4, 1.6]); k.limb(g, '#8a5a34', [0.5, 0.5, 0], [0.5, 2.1, 0], 0.05); const flag = k.part(g, [0.5, 1.85, 0], ['y', 0.3, 3, 0]); k.box(flag, 0.72, 0.44, 0.05, '#ff5d6c', 0.38, 0, 0, 0.02); },
  waterhole: (k, g) => { k.egg(g, '#b98a55', [0, -0.12, 0], [6.4, 0.5, 4.6]); k.egg(g, '#8a6238', [0, 0, 0], [5.4, 0.32, 3.7]); for (let i = 0; i < 11; i += 1) { const a = i / 11 * Math.PI * 2; k.rock(g, 0.3 + (i % 3) * 0.09, i % 2 ? '#b9a78f' : '#a3937f', Math.cos(a) * 3.05, 0.1, Math.sin(a) * 2.15); } },
  round: (k, g) => OLD.piece(k, g, 'round'), square: (k, g) => OLD.piece(k, g, 'square'), three: (k, g) => OLD.piece(k, g, 'three'), moon: (k, g) => OLD.piece(k, g, 'moon'),
};
const ALL = { ...Object.fromEntries(ANIMAL_IDS.map((id) => [id, (k, g) => buildAnimal(k, g, id)])), ...SEA, ...LAND, ...OLD, ...CREW, ...ICE, ...JUNGLE, ...UK, ...JAPAN, ...AUSTRALIA, ...CHINA, ...ARCTIC, ...FAR_RIDES, ...MORE };
export const MODELS = Object.freeze(Object.keys(ALL));
// People are built whole elsewhere; everything else fills the group it is given.
export function buildThing(k, id) {
  const g = new Group();
  if (['amari', 'askia', 'pip'].includes(id)) return CREW[id](k, { copy: (made) => made });
  ALL[id](k, g);
  return g;
}
