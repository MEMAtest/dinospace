import { Group, TorusGeometry } from 'three';
import { INK, TAU } from './questKit.js';

// Sea animals are centred on the middle of their body and face +x.
export const SEA = {
  turtle(k, g) {
    const skin = '#7ccf6a', shell = '#2f8f62', light = '#59b985';
    k.egg(g, '#ffe9b0', [0, -0.12, 0], [1.75, 0.5, 1.35]); k.egg(g, shell, [-0.02, 0.06, 0], [1.72, 0.98, 1.36]); k.egg(g, '#1f6f4d', [-0.02, -0.06, 0], [1.86, 0.32, 1.48]);
    for (const [x, y, z, s] of [[0, 0.52, 0, 0.5], [0.45, 0.4, 0, 0.36], [-0.47, 0.4, 0, 0.36], [0.24, 0.38, 0.38, 0.36], [-0.24, 0.38, 0.38, 0.36], [0.24, 0.38, -0.38, 0.36], [-0.24, 0.38, -0.38, 0.36], [0.02, 0.16, 0.62, 0.3], [0.5, 0.16, 0.45, 0.28], [-0.5, 0.16, 0.45, 0.28]]) k.egg(g, light, [x, y, z], [s, s * 0.42, s]);
    const head = k.part(g, [0.82, 0.08, 0], ['z', 0.08, 1.4, 0]);
    k.limb(head, skin, [-0.12, 0, 0], [0.18, 0.1, 0], 0.17); k.egg(head, skin, [0.4, 0.17, 0], [0.62, 0.54, 0.54]); k.eyes(head, 0.52, 0.26, 0.18, 0.1); k.smile(head, 0.1, 0.68, 0.12);
    for (const s of [-1, 1]) {
      const fin = k.part(g, [0.5, -0.1, s * 0.52], ['x', 0.42 * s, 2.2, 0]); const f = k.egg(fin, skin, [-0.16, -0.02, s * 0.45], [0.5, 0.13, 1.1]); f.rotation.y = s * -0.55; k.egg(fin, light, [-0.2, 0.05, s * 0.5], [0.2, 0.06, 0.55]).rotation.y = s * -0.55;
      const back = k.part(g, [-0.62, -0.12, s * 0.4], ['x', 0.3 * s, 2.2, 1.4]); k.egg(back, skin, [-0.18, 0, s * 0.2], [0.55, 0.12, 0.42]).rotation.y = s * 0.6;
    }
    k.cone(g, 0.09, 0.3, skin, -0.98, -0.1, 0, 10).rotation.z = Math.PI / 2;
  },
  whale(k, g) {
    const blue = '#3f7fd0', pale = '#d7ecff';
    k.egg(g, blue, [0.25, 0.06, 0], [2.5, 1.42, 1.4]); k.hose(g, blue, [[-0.4, 0.08, 0], [-1.05, 0.14, 0], [-1.7, 0.34, 0]], [0.62, 0.36, 0.13], 14);
    k.egg(g, pale, [0.42, -0.16, 0], [2.2, 1.12, 1.24]); for (const z of [-0.36, -0.18, 0, 0.18, 0.36]) k.hose(g, '#a9cdec', [[1.3, -0.4 + Math.abs(z) * 0.25, z * 0.75], [0.6, -0.74 + Math.abs(z) * 0.35, z], [-0.25, -0.62 + Math.abs(z) * 0.35, z * 0.9]], [0.012, 0.022, 0.012], 5, 10);
    k.eyes(g, 1.02, 0.1, 0.52, 0.12, 0.3); k.egg(g, '#ff9fb5', [1.12, -0.16, 0.54], [0.2, 0.14, 0.1]); k.egg(g, '#ff9fb5', [1.12, -0.16, -0.54], [0.2, 0.14, 0.1]); k.smile(g, 0.3, 1.36, 0.02, '#285a9d');
    k.egg(g, '#285a9d', [0.42, 0.76, 0], [0.26, 0.08, 0.16]); k.cone(g, 0.18, 0.34, blue, -0.85, 0.52, 0, 10).rotation.z = 0.7;
    for (const s of [-1, 1]) { const fin = k.part(g, [0.38, -0.32, s * 0.6], ['x', 0.32 * s, 1.3, 0]); k.egg(fin, '#3572bd', [-0.22, -0.12, s * 0.34], [0.52, 0.12, 0.9]).rotation.y = s * -0.5; }
    const tail = k.part(g, [-1.66, 0.33, 0], ['z', 0.34, 1.7, 0]); for (const s of [-1, 1]) k.egg(tail, blue, [-0.24, 0.05, s * 0.34], [0.52, 0.12, 0.86]).rotation.y = s * 0.55;
  },
  crab(k, g) {
    const red = '#f4694c', dark = '#d94c33';
    k.egg(g, red, [0.3, 0.32, 0], [0.72, 0.52, 0.72]); k.egg(g, '#ffcfae', [0.42, 0.2, 0], [0.56, 0.3, 0.6]); k.egg(g, dark, [-0.12, 0.36, 0], [0.7, 0.4, 0.46], 0.3);
    for (const s of [-1, 1]) {
      k.limb(g, red, [0.5, 0.45, s * 0.15], [0.58, 0.76, s * 0.18], 0.045); k.egg(g, '#ffffff', [0.6, 0.84, s * 0.18], [0.24, 0.27, 0.24]); k.egg(g, INK, [0.68, 0.84, s * 0.19], [0.13, 0.18, 0.16]); k.ball(g, 0.025, '#ffffff', 0.735, 0.89, s * 0.2, true);
      for (const [x, d] of [[0.42, 0], [0.18, 1], [-0.02, 2]]) { k.limb(g, dark, [x, 0.3, s * 0.3], [x + 0.02, 0.34, s * 0.62], 0.05); k.limb(g, dark, [x + 0.02, 0.34, s * 0.62], [x + 0.05 - d * 0.04, 0.03, s * 0.76], 0.04); }
      const claw = k.part(g, [0.55, 0.3, s * 0.36], ['y', 0.2, 2.4, s]); k.limb(claw, red, [0, 0, 0], [0.24, 0.04, s * 0.12], 0.07); k.egg(claw, red, [0.42, 0.1, s * 0.1], [0.44, 0.34, 0.24]); k.cone(claw, 0.08, 0.26, dark, 0.62, 0.21, s * 0.1, 10).rotation.z = -1.1; k.cone(claw, 0.07, 0.24, dark, 0.64, 0.05, s * 0.1, 10).rotation.z = -1.7;
    }
    k.smile(g, 0.09, 0.66, 0.33);
  },
  angler(k, g) {
    const body = '#6b4fa8', dark = '#4b3580';
    k.egg(g, body, [0, 0, 0], [1.5, 1.3, 1.12]); k.egg(g, '#2a1b52', [0.52, -0.16, 0], [0.62, 0.62, 0.86]); k.egg(g, body, [0.36, -0.44, 0], [1.02, 0.44, 0.96], 0.12); k.egg(g, body, [0.36, 0.16, 0], [0.98, 0.5, 1]);
    for (const z of [-0.28, -0.1, 0.1, 0.28]) { k.cone(g, 0.06, 0.2, '#ffffff', 0.78, 0, z, 8).rotation.z = Math.PI; k.cone(g, 0.06, 0.2, '#ffffff', 0.79, -0.27, z * 1.1, 8); }
    k.eyes(g, 0.52, 0.42, 0.28, 0.15);
    const lure = k.part(g, [0.3, 0.6, 0], ['z', 0.12, 1.6, 0]); k.hose(lure, dark, [[0, 0, 0], [0.12, 0.42, 0], [0.55, 0.62, 0], [0.86, 0.42, 0]], [0.06, 0.04, 0.03, 0.03], 8); k.ball(lure, 0.17, '#fff7a8', 0.88, 0.32, 0, true);
    const tail = k.part(g, [-0.68, 0, 0], ['y', 0.4, 2.6, 0]); k.egg(tail, dark, [-0.22, 0.14, 0], [0.55, 0.3, 0.12], -0.6); k.egg(tail, dark, [-0.22, -0.14, 0], [0.55, 0.3, 0.12], 0.6);
    for (const s of [-1, 1]) { const fin = k.part(g, [-0.05, -0.08, s * 0.54], ['x', 0.4 * s, 3, 0]); k.egg(fin, dark, [-0.12, -0.05, s * 0.14], [0.36, 0.24, 0.3]); }
    for (const x of [-0.35, -0.1, 0.12]) k.cone(g, 0.09, 0.24, dark, x, 0.64, 0, 8);
  },
  squid(k, g) {
    const pink = '#ff7fa8';
    k.hose(g, pink, [[0.15, 0, 0], [-0.5, 0, 0], [-1.15, 0, 0]], [0.36, 0.34, 0.05], 16); k.egg(g, pink, [0.26, 0, 0], [0.76, 0.78, 0.78]); k.eyes(g, 0.36, 0.1, 0.29, 0.13, 0.25); k.smile(g, 0.09, 0.63, -0.06);
    for (const s of [-1, 1]) k.egg(g, '#e85f90', [-0.9, 0, s * 0.24], [0.5, 0.08, 0.46]).rotation.y = s * 0.5;
    for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU, arm = k.part(g, [0.48, Math.sin(a) * 0.2, Math.cos(a) * 0.2], ['z', 0.18, 2, i]); k.hose(arm, '#ff9dbd', [[0, 0, 0], [0.36, Math.sin(a) * 0.12, Math.cos(a) * 0.12], [0.72, Math.sin(a) * 0.05, Math.cos(a) * 0.14]], [0.08, 0.06, 0.03], 7, 9); k.ball(arm, 0.055, '#8ff6ff', 0.74, Math.sin(a) * 0.05, Math.cos(a) * 0.14, true); }
    for (const [x, y, z] of [[-0.2, 0.31, 0.12], [-0.5, 0.28, -0.1], [-0.45, 0.12, 0.29], [-0.1, -0.1, 0.35], [-0.72, 0.18, 0.1], [-0.25, 0.1, -0.33]]) k.ball(g, 0.045, '#8ff6ff', x, y, z, true);
  },
  jelly(k, g) {
    const lit = k.paint('#c9a2ff', true);
    k.turned(g, 'jelly', '#a874f0', [[0, 0.5], [0.3, 0.46], [0.5, 0.26], [0.56, 0], [0.5, -0.08], [0.3, -0.02], [0, 0.02]], 22); k.turned(g, 'jellytop', '#d6b6ff', [[0, 0.53], [0.17, 0.51], [0.32, 0.41], [0.34, 0.36]], 18);
    k.eyes(g, 0.45, 0.16, 0.2, 0.1); k.smile(g, 0.07, 0.56, 0.04);
    for (let i = 0; i < 7; i += 1) { const a = i / 7 * TAU, arm = k.part(g, [Math.cos(a) * 0.32, -0.02, Math.sin(a) * 0.32], ['z', 0.16, 1.8, i]); k.hose(arm, i % 2 ? lit : '#a874f0', [[0, 0, 0], [0.07, -0.3, 0], [-0.05, -0.6, 0], [0.04, -0.86 - (i % 3) * 0.12, 0]], [0.06, 0.05, 0.04, 0.015], 6, 10); }
  },
  clownfish(k, g) {
    const o = '#ff8420';
    k.egg(g, o, [0, 0, 0], [1.1, 0.72, 0.44]); for (const [x, s] of [[0.24, 0.66], [-0.14, 0.7], [-0.44, 0.42]]) { const ring = k.egg(g, '#ffffff', [x, 0, 0], [0.14, s + 0.035, s * 0.62 + 0.035]); ring.userData.stripe = true; }
    k.eyes(g, 0.38, 0.1, 0.13, 0.09); k.smile(g, 0.07, 0.53, -0.03); k.egg(g, o, [-0.05, 0.37, 0], [0.56, 0.24, 0.08], 0.1); k.egg(g, o, [-0.1, -0.36, 0], [0.34, 0.2, 0.08], -0.3);
    const tail = k.part(g, [-0.5, 0, 0], ['y', 0.5, 5, 0]); k.egg(tail, o, [-0.18, 0, 0], [0.36, 0.52, 0.08]); k.egg(tail, '#ffffff', [-0.32, 0, 0], [0.1, 0.42, 0.075]);
    for (const s of [-1, 1]) { const fin = k.part(g, [0.08, -0.06, s * 0.2], ['x', 0.5 * s, 5, 0]); k.egg(fin, '#ffa04d', [-0.1, 0, s * 0.08], [0.28, 0.22, 0.1]); }
  },
  bluefish(k, g) {
    k.egg(g, '#2f8bff', [0, 0, 0], [0.96, 0.7, 0.3]); k.egg(g, '#ffd83d', [0.12, -0.12, 0], [0.6, 0.36, 0.31]); k.eyes(g, 0.3, 0.1, 0.09, 0.08); k.egg(g, '#1f5fd0', [-0.05, 0.34, 0], [0.6, 0.2, 0.07]);
    const tail = k.part(g, [-0.44, 0, 0], ['y', 0.5, 6, 0]); k.egg(tail, '#ffd83d', [-0.15, 0.1, 0], [0.34, 0.18, 0.07], -0.5); k.egg(tail, '#ffd83d', [-0.15, -0.1, 0], [0.34, 0.18, 0.07], 0.5);
  },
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
