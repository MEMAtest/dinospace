import { FOREST } from './forest.mjs';
import { ICE } from './ice.mjs';
import { ISLANDS } from './islands.mjs';
import { LAND } from './land.mjs';
import { SEA } from './sea.mjs';
import { WILDS } from './wilds.mjs';
import { mix, noise, step } from './sculpt.mjs';

// What each fox and dog wears.
const fennec = ({ x, y, z, tag, n, on, hy, up }) => { if (tag === 'nose') return '#1f1a1c'; let c = mix('#ecca96', '#dcb079', noise(x * 9, y * 9, z * 9)); c = mix(c, '#fbf2e0', Math.max(step(0.1, -0.6, n[1]) * (tag === 'tail' ? 0.3 : 0.9), on('chin'), on('cheek') * 0.85, step(0.3, 0.12, y) * 0.8, tag === 'chest' ? 0.55 : 0)); if (tag === 'ear') c = n[0] > 0.45 ? mix('#f4cdb8', '#fff3e6', noise(x * 30, y * 14, z * 30)) : c; if (tag === 'muzzle') c = mix(c, '#fbf2e0', step(hy, hy - 0.06, y)); return tag === 'tail' ? mix(c, '#3b2a22', step(-0.8, -0.9, x)) : c; };
const redfox = ({ x, y, z, tag, n, on, hy }) => { if (tag === 'nose') return '#1a1416'; let c = mix('#c4531c', '#e27a34', noise(x * 11, y * 11, z * 11)); c = mix(c, '#fdf6ea', Math.max(on('chin'), on('cheek') * 0.8 * step(hy + 0.01, hy - 0.05, y), tag === 'chest' ? step(0.2, 0.7, n[0]) : 0, tag === 'muzzle' ? step(hy - 0.02, hy - 0.07, y) : 0, tag === 'body' ? step(-0.3, -0.85, n[1]) : 0)); if (tag === 'ear') c = n[0] > 0.45 ? '#f2dcc6' : mix(c, '#231a1c', step(hy + 0.12, hy + 0.2, y)); if (tag === 'leg' || tag === 'paw') c = mix(c, '#2a1d1c', step(0.24, 0.14, y)); return tag === 'tail' ? mix(c, '#fffaf0', step(-0.78, -0.86, x)) : c; };
const shiba = ({ x, y, z, tag, n, on, hy }) => { if (tag === 'nose') return '#1a1416'; let c = mix('#d98a3a', '#eba65a', noise(x * 11, y * 11, z * 11)); const cream = '#fff6e6'; c = mix(c, cream, Math.max(on('chin'), on('cheek') * 0.9 * step(hy + 0.03, hy - 0.03, y), tag === 'chest' ? step(-0.1, 0.5, n[0]) : 0, tag === 'muzzle' ? step(hy + 0.005, hy - 0.05, y) : 0, tag === 'body' ? step(-0.1, -0.7, n[1]) : 0, tag === 'leg' || tag === 'paw' ? step(0.26, 0.12, y) * 0.9 : 0)); if (tag === 'head') c = mix(c, cream, step(0.03, 0.018, Math.hypot(x - 0.47, y - hy - 0.085, Math.abs(z) - 0.055))); if (tag === 'ear') c = n[0] > 0.45 ? '#f6d9c0' : c; return tag === 'tail' ? mix(c, cream, noise(x * 9, y * 9, z * 9) * 0.5 + step(0.1, 0.7, n[0]) * 0.4) : c; };
// The arctic fox: white all over in winter.
const snowfox = ({ x, y, z, tag, n }) => { if (tag === 'nose') return '#2a2529'; const c = mix('#ffffff', '#e6edf6', noise(x * 11, y * 11, z * 11)); return mix(c, '#c9d8ea', step(0, -0.8, n[1]) * 0.6); };

// Every animal in the game, and the sculpture it comes from.
export const SPECIES = {
  zebra: [LAND.zebra], elephant: [LAND.elephant, false], calf: [LAND.elephant, true], lion: [LAND.lion, 'dad'], lioness: [LAND.lion, 'mum'], cub: [LAND.lion, 'cub'],
  giraffe: [LAND.giraffe], camel: [LAND.camel], ostrich: [LAND.ostrich], fennec: [LAND.fox, { ear: 2.1, tail: 0.85, coat: fennec, lid: '#b98f5e', eye: 1.2 }],
  jaguar: [LAND.lion, 'jaguar'], jagcub: [LAND.lion, 'jagcub'], tapir: [FOREST.tapir], sloth: [FOREST.sloth], slothhang: [FOREST.sloth, true], macaw: [FOREST.macaw], treefrog: [FOREST.treefrog], taddy: [FOREST.tadpole],
  emperor: [ICE.emperor], chick: [ICE.chick], seal: [ICE.seal], petrel: [ICE.petrel], cryo: [ICE.cryo],
  turtle: [SEA.turtle], whale: [SEA.whale], crab: [SEA.crab], angler: [SEA.angler], squid: [SEA.squid], jelly: [SEA.jelly], clownfish: [SEA.clownfish], bluefish: [SEA.bluefish],
  hedgehog: [ISLANDS.hedgehog], puffin: [ISLANDS.puffin], squirrel: [ISLANDS.squirrel], sheep: [ISLANDS.sheep], lamb: [ISLANDS.sheep, 'lamb'], shorn: [ISLANDS.sheep, 'shorn'], redfox: [LAND.fox, { ear: 1.12, tail: 1.3, leg: 1.12, coat: redfox, iris: '#b9741e', lid: '#a8481a' }],
  monkey: [ISLANDS.monkey], monkeysit: [ISLANDS.monkey, true], crane: [ISLANDS.crane], deer: [ISLANDS.deer], shiba: [LAND.fox, { ear: 0.72, snout: 0.66, leg: 1.18, plump: 1.24, curl: true, eye: 1.05, coat: shiba, iris: '#3a2012' }],
  kangaroo: [WILDS.roo, 'mum'], joey: [WILDS.roo], koala: [WILDS.koala], wombat: [WILDS.wombat], platypus: [WILDS.platypus],
  panda: [WILDS.bear, 'panda'], pandacub: [WILDS.bear, 'pandacub'], polarbear: [WILDS.bear, 'polar'], polarcub: [WILDS.bear, 'polarcub'],
  reindeer: [WILDS.reindeer], walrus: [WILDS.walrus], arcticfox: [LAND.fox, { ear: 0.7, snout: 0.8, tail: 1.35, leg: 0.95, plump: 1.22, coat: snowfox, iris: '#8a5a22' }],
};
