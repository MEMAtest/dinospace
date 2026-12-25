import { FOREST } from './forest.mjs';
import { ICE } from './ice.mjs';
import { LAND } from './land.mjs';
import { SEA } from './sea.mjs';
import { mix, noise, step } from './sculpt.mjs';

// What each fox and dog wears.
const fennec = ({ x, y, z, tag, n, on, hy, up }) => { if (tag === 'nose') return '#1f1a1c'; let c = mix('#ecca96', '#dcb079', noise(x * 9, y * 9, z * 9)); c = mix(c, '#fbf2e0', Math.max(step(0.1, -0.6, n[1]) * (tag === 'tail' ? 0.3 : 0.9), on('chin'), on('cheek') * 0.85, step(0.3, 0.12, y) * 0.8, tag === 'chest' ? 0.55 : 0)); if (tag === 'ear') c = n[0] > 0.45 ? mix('#f4cdb8', '#fff3e6', noise(x * 30, y * 14, z * 30)) : c; if (tag === 'muzzle') c = mix(c, '#fbf2e0', step(hy, hy - 0.06, y)); return tag === 'tail' ? mix(c, '#3b2a22', step(-0.8, -0.9, x)) : c; };

// Every animal in the game, and the sculpture it comes from.
export const SPECIES = {
  zebra: [LAND.zebra], elephant: [LAND.elephant, false], calf: [LAND.elephant, true], lion: [LAND.lion, 'dad'], lioness: [LAND.lion, 'mum'], cub: [LAND.lion, 'cub'],
  giraffe: [LAND.giraffe], camel: [LAND.camel], ostrich: [LAND.ostrich], fennec: [LAND.fox, { ear: 2.1, tail: 0.85, coat: fennec, lid: '#b98f5e', eye: 1.2 }],
  jaguar: [LAND.lion, 'jaguar'], jagcub: [LAND.lion, 'jagcub'], tapir: [FOREST.tapir], sloth: [FOREST.sloth], slothhang: [FOREST.sloth, true], macaw: [FOREST.macaw], treefrog: [FOREST.treefrog], taddy: [FOREST.tadpole],
  emperor: [ICE.emperor], chick: [ICE.chick], seal: [ICE.seal], petrel: [ICE.petrel], cryo: [ICE.cryo],
  turtle: [SEA.turtle], whale: [SEA.whale], crab: [SEA.crab], angler: [SEA.angler], squid: [SEA.squid], jelly: [SEA.jelly], clownfish: [SEA.clownfish], bluefish: [SEA.bluefish],
};
