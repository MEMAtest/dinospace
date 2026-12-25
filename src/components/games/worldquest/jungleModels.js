import { Group } from 'three';
import { INK, TAU } from './questKit.js';

const BARK = '#8a6242', LEAF = ['#3f9f4b', '#58bb55', '#2f8644'];
const trunk = (k, g, high, r = 0.36) => { k.hose(g, BARK, [[0, 0, 0], [0.04, high * 0.5, 0], [-0.04, high, 0]], [r, r * 0.7, r * 0.5], 10); for (let i = 0; i < 5; i += 1) { const a = i / 5 * TAU + 0.4; k.hose(g, BARK, [[Math.cos(a) * r * 2.3, 0, Math.sin(a) * r * 2.3], [Math.cos(a) * r, high * 0.12, Math.sin(a) * r], [0, high * 0.3, 0]], [r * 0.24, r * 0.36, r * 0.3], 6, 8); } };
const crown = (k, g, y, s) => { for (const [x, h, z, w, i] of [[0, 0.34, 0, 2.5, 1], [0.95, 0, 0.3, 1.7, 0], [-0.95, 0.02, -0.2, 1.7, 0], [0.1, 0, 0.9, 1.5, 2], [-0.1, 0.05, -0.9, 1.5, 2], [0.3, 0.72, 0, 1.5, 1]]) k.egg(g, LEAF[i], [x * s, y + h * s, z * s], [w * s, 0.95 * s, w * 0.86 * s]); };

export const JUNGLE = {
  slothtree(k, g) { trunk(k, g, 3.5); crown(k, g, 3.6, 1); k.hose(g, BARK, [[0, 2, 0], [0.9, 2.3, 0.2], [1.9, 2.36, 0.3]], [0.2, 0.15, 0.1], 9); for (const [x, y] of [[1.7, 2.6], [1.95, 2.42], [1.3, 2.62]]) k.egg(g, LEAF[1], [x, y, 0.3], [0.56, 0.24, 0.4], 0.3); },
  // Home again: hanging upside down from his branch, the way sloths do.
  spawn(k, g) { k.egg(g, '#3fb4ff', [0, 0.02, 0], [1.6, 0.14, 1.2]); for (let i = 0; i < 12; i += 1) { const a = i * 2.4, r = 0.46 * Math.sqrt(i / 12), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.2 + (i < 5 ? 0.14 : 0); k.ball(g, 0.17, '#d6f3ea', x, y, z); k.ball(g, 0.075, INK, x * 1.05, y + 0.1, z * 1.05 + 0.09); } },
  // A leafy cup that fills with rain.
  bromeliad(k, g) { for (let i = 0; i < 11; i += 1) { const a = i / 11 * TAU, c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 1.02 : 0.8; k.hose(g, LEAF[i % 3], [[c * 0.24, 0.1, s * 0.24], [c * 0.62 * l, 0.6, s * 0.62 * l], [c * 1.15 * l, 0.52, s * 1.15 * l]], [0.17, 0.19, 0.02], 6, 10); } k.drum(g, 0.44, 0.3, 0.46, '#58bb55', 0, 0.24, 0, 18); k.drum(g, 0.39, 0.39, 0.05, '#41b9ee', 0, 0.47, 0, 20); for (const [a, h] of [[0.6, 0.62], [2.6, 0.56], [4.6, 0.6]]) k.egg(g, '#ff5fae', [Math.cos(a) * 0.4, h, Math.sin(a) * 0.4], [0.18, 0.46, 0.18], -Math.cos(a) * 0.5); },
  // Food from the forest.
  mango(k, g) { k.egg(g, '#ffa62e', [0, 0.42, 0], [0.78, 0.84, 0.72], 0.3); k.egg(g, '#ff6f4b', [-0.16, 0.5, 0.05], [0.52, 0.66, 0.66], 0.3); k.limb(g, BARK, [0.12, 0.8, 0], [0.18, 0.96, 0], 0.04); k.egg(g, LEAF[1], [0.38, 0.92, 0], [0.46, 0.1, 0.22], 0.2); },
  nuts(k, g) { for (const [x, y, z, t] of [[-0.24, 0.24, 0.1, 0.3], [0.26, 0.24, 0.14, -0.4], [0.02, 0.24, -0.24, 0], [0.02, 0.56, 0.02, 0.2]]) { k.egg(g, '#a9683a', [x, y, z], [0.46, 0.4, 0.42], t); k.egg(g, '#e8c08a', [x, y + 0.13, z + 0.06], [0.26, 0.17, 0.28], t); } },
  // From a seed to a tree.
  patch(k, g) { k.egg(g, '#6d4a2f', [0, 0, 0], [5.2, 0.34, 3.6]); k.egg(g, '#85603f', [0.2, 0.05, 0.1], [4.4, 0.3, 2.9]); for (const [x, z, s] of [[-1.7, -0.9, 0.5], [1.75, -0.8, 0.42], [1.5, 1, 0.36]]) { k.drum(g, s * 0.72, s, 0.42, BARK, x, 0.26, z, 14); k.drum(g, s * 0.66, s * 0.66, 0.04, '#e8c48f', x, 0.48, z, 14); k.hoop(g, s * 0.36, 0.02, BARK, x, 0.5, z).rotation.x = Math.PI / 2; } },
  seed(k, g) { k.egg(g, '#9a5a2c', [0, 0.38, 0], [0.62, 0.78, 0.5], 0.3); k.egg(g, '#c98347', [-0.08, 0.44, 0.13], [0.3, 0.5, 0.3], 0.3); k.egg(g, '#ffe3b0', [0.16, 0.68, 0.06], [0.22, 0.14, 0.2], 0.3); },
  sprout(k, g) { k.egg(g, '#6d4a2f', [0, 0.04, 0], [0.76, 0.26, 0.66]); k.hose(g, LEAF[1], [[0, 0.08, 0], [0.04, 0.36, 0], [0, 0.6, 0]], [0.055, 0.05, 0.045], 7, 8); for (const s of [-1, 1]) k.egg(g, s > 0 ? LEAF[1] : LEAF[0], [s * 0.24, 0.72, 0], [0.5, 0.17, 0.3], s * 0.5); },
  bigtree(k, g) { trunk(k, g, 2.5, 0.3); crown(k, g, 2.55, 0.84); },
  rain(k, g) { k.ball(g, 0.3, '#ffd23c', 0.34, 1.1, -0.16, true); for (const [x, y, s] of [[-0.3, 0.84, 0.29], [0.02, 0.96, 0.36], [0.34, 0.84, 0.28]]) k.ball(g, s, '#e8f1ff', x, y, 0.06); for (const [x, y] of [[-0.36, 0.42], [-0.12, 0.26], [0.12, 0.44], [0.36, 0.28]]) k.egg(g, '#3fb4ff', [x, y, 0.06], [0.12, 0.24, 0.12]); },
  raincloud(k, g) { for (const [x, y, z, s] of [[-0.85, 3.0, 0, 0.62], [0, 3.3, 0, 0.84], [0.9, 3.0, 0, 0.6], [0.3, 2.9, 0.35, 0.6], [-0.4, 2.9, 0.3, 0.58]]) k.ball(g, s, '#e8f1ff', x, y, z); },
  // Plants for the scenery.
  kapok(k, g) { trunk(k, g, 4.2, 0.42); crown(k, g, 4.3, 1.25); for (const [x, z, l] of [[1.2, 0.5, 1.7], [-1.1, 0.4, 1.3], [0.2, 1, 1.5]]) k.hose(g, LEAF[2], [[x, 4.3, z], [x * 1.08, 4.3 - l * 0.6, z], [x, 4.3 - l, z]], [0.045, 0.045, 0.03], 5, 8); },
  fern(k, g) { for (let i = 0; i < 9; i += 1) { const a = i / 9 * TAU, c = Math.cos(a), s = Math.sin(a); k.hose(g, LEAF[i % 3], [[0, 0, 0], [c * 0.42, 0.56, s * 0.42], [c * 0.92, 0.36, s * 0.92]], [0.05, 0.13, 0.015], 5, 8); } },
  bigleaf(k, g) { for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU + 0.2, c = Math.cos(a), s = Math.sin(a), h = 0.7 + (i % 3) * 0.3; k.limb(g, LEAF[2], [0, 0, 0], [c * 0.34, h, s * 0.34], 0.035); const m = k.egg(g, LEAF[i % 2], [c * 0.62, h + 0.05, s * 0.62], [0.86, 0.09, 0.56]); m.rotation.set(0, -a, -0.35, 'YXZ'); } },
  bloom(k, g) { k.limb(g, LEAF[0], [0, 0, 0], [0.04, 0.62, 0], 0.035); for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU; k.egg(g, '#ff5fae', [0.04 + Math.cos(a) * 0.17, 0.68, Math.sin(a) * 0.17], [0.26, 0.09, 0.18]).rotation.y = -a; } k.ball(g, 0.09, '#ffd23c', 0.04, 0.73, 0); for (const s of [-1, 1]) k.egg(g, LEAF[1], [s * 0.18, 0.2, 0], [0.36, 0.09, 0.18], s * 0.5); },
};
