import { Group, TorusGeometry } from 'three';
import { INK, TAU } from './questKit.js';

// Sea animals are centred on the middle of their body and face +x.
export const SEA = {
  // Homes, plants and food.
  shell(k, g, colour = '#ff9ec4', band = '#fff0f6') {
    // A snail's curl: it gets thinner as it winds into the middle.
    const at = (t) => { const a = -0.35 + t * TAU * 1.9, r = 0.46 * (1 - t) ** 1.15; return [Math.cos(a) * r - 0.02, 0.6 + Math.sin(a) * r, t * 0.16]; }, fat = (t) => 0.27 * (1 - t) ** 0.85 + 0.035, N = 14;
    for (let i = 0; i < N; i += 1) { const a = (i / N) ** 1, b = (i + 1.04) / N, c = Math.min(1, b); for (const z of [1, -1]) k.hose(g, i % 2 ? band : colour, [a, (a + c) / 2, c].map((t) => { const p = at(t); return [p[0], p[1], p[2] * z]; }), [fat(a), fat((a + c) / 2), fat(c)], 14, 6); }
    k.egg(g, '#7a3d57', [0.44, 0.36, 0], [0.16, 0.42, 0.42], 0.55);
  },
  seagrass(k, g) { for (let i = 0; i < 9; i += 1) { const a = i * 2.4, r = 0.1 + (i % 3) * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.75 + (i % 4) * 0.13; k.hose(g, i % 2 ? '#3fae5a' : '#62cc6c', [[x, 0, z], [x * 1.3 + 0.08, h * 0.5, z], [x * 2 - 0.05, h, z * 1.4]], [0.05, 0.06, 0.015], 6, 8); } },
  anemone(k, g) { k.turned(g, 'anem', '#c45a9d', [[0, 0], [0.4, 0], [0.46, 0.14], [0.36, 0.3], [0, 0.34]], 18); for (let i = 0; i < 19; i += 1) { const a = i * 2.4, r = 0.36 * Math.sqrt(i / 19), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.55 + (i % 3) * 0.08; k.hose(g, i % 2 ? '#ff9ad0' : '#ffb9df', [[x, 0.25, z], [x * 1.5, 0.25 + h * 0.6, z * 1.5], [x * 1.9 + 0.05, 0.25 + h, z * 1.9]], [0.055, 0.05, 0.045], 6, 6); k.ball(g, 0.06, '#fff0b8', x * 1.9 + 0.05, 0.25 + h, z * 1.9); } },
  coral(k, g, colour = '#ff7a6b') {
    for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU + 0.3, c = Math.cos(a), s = Math.sin(a), h = 0.8 + (i % 3) * 0.18, x = c * 0.46, z = s * 0.46; k.hose(g, colour, [[c * 0.05, 0, s * 0.05], [c * 0.26, h * 0.45, s * 0.26], [x, h, z]], [0.15, 0.12, 0.1], 9, 8); k.ball(g, 0.12, '#ffe3d4', x, h + 0.02, z); k.hose(g, colour, [[c * 0.26, h * 0.45, s * 0.26], [c * 0.6 - s * 0.1, h * 0.6, s * 0.6 + c * 0.1], [c * 0.76 - s * 0.14, h * 0.82, s * 0.76 + c * 0.14]], [0.1, 0.08, 0.07], 8, 7); k.ball(g, 0.09, '#ffe3d4', c * 0.76 - s * 0.14, h * 0.83, s * 0.76 + c * 0.14); }
    k.hose(g, colour, [[0, 0, 0], [0.03, 0.6, 0], [0, 1.14, 0]], [0.17, 0.13, 0.11], 9, 8); k.ball(g, 0.13, '#ffe3d4', 0, 1.17, 0);
  },
  braincoral(k, g) { k.egg(g, '#e6b34b', [0, 0.2, 0], [1.2, 0.95, 1.1]); for (let i = 0; i < 7; i += 1) { const a = i / 7 * Math.PI; k.hose(g, '#b98526', Array.from({ length: 9 }, (_, j) => { const b = (j / 8 - 0.5) * 2.7 + Math.sin(j * 2.2 + i) * 0.05, w = a + Math.sin(j * 1.9 + i * 2) * 0.16, r = Math.sin(b); return [Math.cos(w) * r * 0.6, 0.2 + Math.cos(b) * 0.475, Math.sin(w) * r * 0.55]; }), [0.022, 0.03, 0.022], 5, 26); } },
  fancoral(k, g) { const c = '#b05ce0'; k.limb(g, c, [0, 0, 0], [0, 0.3, 0], 0.06); for (let i = 0; i < 9; i += 1) { const a = (i - 4) * 0.26, l = 1.05 - Math.abs(i - 4) * 0.05; k.hose(g, i % 2 ? c : '#c984f0', [[0, 0.25, 0], [Math.sin(a) * l * 0.5, 0.25 + Math.cos(a) * l * 0.5, 0], [Math.sin(a * 1.15) * l, 0.25 + Math.cos(a * 1.15) * l, 0]], [0.05, 0.05, 0.03], 6, 6); } for (const r of [0.45, 0.75]) { const m = k.put(g, k.shape(`fan${r}`, () => new TorusGeometry(r, 0.022, 5, 18, 2.1)), '#c984f0', 0, 0.25, 0); m.rotation.z = Math.PI / 2 - 1.05; } },
  starfish(k, g) { for (let i = 0; i < 5; i += 1) { const a = i / 5 * TAU + 0.3; k.hose(g, '#ffab3d', [[0, 0.1, 0], [Math.cos(a) * 0.25, 0.09, Math.sin(a) * 0.25], [Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5]], [0.16, 0.12, 0.05], 8, 6); k.ball(g, 0.03, '#fff0cc', Math.cos(a) * 0.25, 0.2, Math.sin(a) * 0.25); } k.egg(g, '#ffab3d', [0, 0.1, 0], [0.38, 0.26, 0.38]); },
  bottle(k, g) { k.turned(g, 'bottle', '#58c7f2', [[0, 0], [0.2, 0], [0.22, 0.06], [0.22, 0.55], [0.16, 0.72], [0.08, 0.82], [0.08, 0.92], [0, 0.93]], 16); k.drum(g, 0.1, 0.1, 0.12, '#ff5d5d', 0, 0.96, 0, 14); k.drum(g, 0.24, 0.24, 0.2, '#ffffff', 0, 0.34, 0, 18); },
  can(k, g) { k.drum(g, 0.24, 0.24, 0.62, '#ff5d5d', 0, 0.33, 0, 20); k.drum(g, 0.21, 0.24, 0.05, '#d5dde8', 0, 0.66, 0, 20); k.drum(g, 0.24, 0.21, 0.05, '#d5dde8', 0, 0.02, 0, 20); k.drum(g, 0.255, 0.255, 0.16, '#ffffff', 0, 0.34, 0, 20); },
  bag(k, g) { k.turned(g, 'bag', '#eef4fb', [[0, 0], [0.3, 0.03], [0.4, 0.3], [0.33, 0.62], [0.24, 0.7]], 9); for (const s of [-1, 1]) { const m = k.put(g, k.shape('bagear', () => new TorusGeometry(0.13, 0.04, 6, 14, Math.PI)), '#dbe6f2', 0, 0.68, s * 0.18); m.scale.y = 1.5; } k.egg(g, '#ff7a6b', [0.1, 0.34, 0.36], [0.28, 0.28, 0.1]); },
  milk(k, g) { k.turned(g, 'milk', '#ffffff', [[0, 0], [0.24, 0], [0.27, 0.08], [0.27, 0.5], [0.2, 0.66], [0.12, 0.74], [0.12, 0.84], [0, 0.85]], 18); k.drum(g, 0.15, 0.15, 0.1, '#4a90f0', 0, 0.88, 0, 16); k.drum(g, 0.29, 0.29, 0.22, '#bfe0ff', 0, 0.3, 0, 20); },
  sealamp(k, g) { k.drum(g, 0.4, 0.55, 0.2, '#ffb52e', 0, 0.1, 0, 8); for (const s of [0, 1, 2]) { const a = s * TAU / 3; k.limb(g, '#e8eefc', [Math.cos(a) * 0.38, 0.15, Math.sin(a) * 0.38], [Math.cos(a) * 0.12, 1.1, Math.sin(a) * 0.12], 0.06); } k.drum(g, 0.2, 0.26, 0.2, '#ffb52e', 0, 1.2, 0, 14); const lamp = k.part(g, [0, 1.52, 0], ['y', 0, 0, 0]); lamp.userData.lamp = true; k.egg(lamp, '#8fa3c4', [0, 0, 0], [0.62, 0.62, 0.62]); k.drum(g, 0.1, 0.22, 0.12, '#ffb52e', 0, 1.88, 0, 14); },
};
export const buildSea = (k, id, ...more) => { const g = new Group(); SEA[id](k, g, ...more); return g; };
