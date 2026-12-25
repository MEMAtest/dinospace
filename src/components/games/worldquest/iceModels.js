import { Group } from 'three';
import { INK, TAU } from './questKit.js';

const BONE = '#ffe9b8';
// The dinosaur's bones. Each can be missing until he puts it back.
const BONES = {
  bskull(k, g) { k.egg(g, BONE, [0, 0, 0], [0.62, 0.42, 0.4]); k.egg(g, BONE, [0.34, -0.05, 0], [0.5, 0.24, 0.28]); k.egg(g, BONE, [0.2, -0.24, 0], [0.62, 0.12, 0.24], -0.1); for (const s of [-1, 1]) { k.egg(g, '#5a4636', [0.08, 0.06, s * 0.19], [0.18, 0.18, 0.08]); for (const x of [0.2, 0.34, 0.48]) k.cone(g, 0.03, 0.1, '#ffffff', x, -0.17, s * 0.1, 6).rotation.z = Math.PI; } for (const z of [-0.12, 0, 0.12]) k.hose(g, '#f2b45c', [[-0.04, 0.16, z], [0.02, 0.38, z * 1.4], [0.14, 0.46, z * 1.7]], [0.06, 0.05, 0.02], 6, 8); },
  bleg(k, g) { for (const z of [-0.2, 0.2]) { k.limb(g, BONE, [0, 0, z], [0.14, -0.42, z], 0.075); k.ball(g, 0.11, BONE, 0, 0.02, z); k.ball(g, 0.1, BONE, 0.14, -0.44, z); k.limb(g, BONE, [0.14, -0.44, z], [-0.06, -0.84, z], 0.06); for (const s of [-0.09, 0, 0.09]) k.limb(g, BONE, [-0.06, -0.88, z], [0.2, -0.93, z + s], 0.04); } },
  btail(k, g) { for (let i = 0; i < 7; i += 1) { const r = 0.13 - i * 0.014; k.egg(g, BONE, [-i * 0.19, i * i * 0.006, 0], [0.17, r * 2, r * 2]); if (i < 5) k.egg(g, BONE, [-i * 0.19, i * i * 0.006 + r, 0], [0.07, 0.16, 0.05], 0.3); } },
  brib(k, g) { for (let i = 0; i < 4; i += 1) for (const s of [-1, 1]) k.hose(g, BONE, [[0.3 - i * 0.2, 0, 0], [0.33 - i * 0.2, -0.16, s * 0.27], [0.36 - i * 0.2, -0.46 + i * 0.05, s * 0.12]], [0.055, 0.05, 0.03], 6, 8); },
};
const WHERE = { bskull: [0.98, 1.72, 0], bleg: [-0.16, 1.14, 0], btail: [-0.52, 1.24, 0], brib: [0.24, 1.3, 0] };
export const BONE_IDS = Object.freeze(Object.keys(BONES));
const piece = (id) => (k, g) => { const one = new Group(); BONES[id](k, one); g.add(one); };
// `have` has one bit for each bone, in the order of BONE_IDS.
const skeleton = (have) => (k, g) => {
  k.egg(g, '#8d7763', [0, 0.02, 0], [2.7, 0.5, 1.5]); k.egg(g, '#a58d76', [0.2, 0.1, 0.1], [2, 0.42, 1.1]);
  k.hose(g, BONE, [[-0.5, 1.22, 0], [0.1, 1.34, 0], [0.5, 1.36, 0], [0.8, 1.62, 0]], [0.09, 0.1, 0.09, 0.08], 8, 16); for (let i = 0; i < 6; i += 1) k.egg(g, BONE, [-0.4 + i * 0.19, 1.33 + Math.max(0, i - 3) * 0.05, 0], [0.07, 0.22, 0.06], 0.2); k.limb(g, '#6d5a49', [0.06, 0.2, 0], [0.06, 1.28, 0], 0.035);
  BONE_IDS.forEach((id, i) => { if (!(have & (1 << i))) return; const one = new Group(); BONES[id](k, one); one.position.set(...WHERE[id]); g.add(one); });
};
const ice = (k, g, colour, x, y, z, w, h, d, turn = 0) => { const m = k.box(g, w, h, d, colour, x, y, z, 0.04); m.rotation.set(turn * 0.3, turn, turn * 0.22); return m; };

// Everything stands on y = 0 and faces +x.
export const ICE = {
  emperor(k, g) {
    const b = '#2f3854', w = '#ffffff';
    k.egg(g, b, [-0.06, 0.92, 0], [0.98, 1.6, 0.98]); k.egg(g, w, [0.1, 0.84, 0], [0.86, 1.42, 0.82]); k.egg(g, '#ffd95e', [0.2, 1.4, 0], [0.56, 0.4, 0.6]);
    k.egg(g, b, [0, 1.74, 0], [0.68, 0.62, 0.64]); for (const s of [-1, 1]) { k.egg(g, '#ffb52e', [0.02, 1.62, s * 0.27], [0.24, 0.32, 0.14], -0.3); const wing = k.part(g, [-0.04, 1.32, s * 0.42], ['x', 0.24 * s, 3.4, 0]); wing.userData.arm = s; k.egg(wing, b, [0, -0.36, s * 0.07], [0.42, 0.92, 0.16]).rotation.x = s * -0.14; const foot = k.part(g, [0.04, 0.16, s * 0.22], ['z', 0.3, 7, s > 0 ? 0 : Math.PI]); foot.userData.leg = true; k.egg(foot, '#4a4f63', [0.12, -0.08, 0], [0.44, 0.16, 0.28]); }
    k.eyes(g, 0.25, 1.8, 0.17, 0.085); const beak = k.cone(g, 0.09, 0.36, b, 0.44, 1.7, 0, 12); beak.rotation.z = -Math.PI / 2 - 0.12; k.limb(g, '#ff8a3c', [0.36, 1.655, 0], [0.52, 1.635, 0], 0.035); k.cone(g, 0.14, 0.3, b, -0.46, 0.3, 0, 10).rotation.z = 0.9;
  },
  chick(k, g) {
    const c = '#b8c3d8';
    k.egg(g, c, [0, 0.52, 0], [0.86, 0.94, 0.84]); k.egg(g, '#d9e1ee', [0.12, 0.48, 0], [0.7, 0.76, 0.66]); k.egg(g, '#343c57', [-0.02, 1.12, 0], [0.7, 0.64, 0.68]);
    for (const s of [-1, 1]) { k.egg(g, '#ffffff', [0.16, 1.12, s * 0.15], [0.44, 0.44, 0.36]); const wing = k.part(g, [0, 0.74, s * 0.36], ['x', 0.5 * s, 6, 0]); wing.userData.arm = s; k.egg(wing, '#a3afc7', [0, -0.18, s * 0.08], [0.32, 0.5, 0.14]).rotation.x = s * -0.35; const foot = k.part(g, [0.06, 0.12, s * 0.18], ['z', 0.35, 9, s > 0 ? 0 : Math.PI]); foot.userData.leg = true; k.egg(foot, '#4a4f63', [0.1, -0.05, 0], [0.34, 0.13, 0.22]); k.egg(g, '#ffb3c4', [0.32, 1.02, s * 0.24], [0.08, 0.08, 0.1]); }
    k.eyes(g, 0.32, 1.17, 0.15, 0.09); k.cone(g, 0.07, 0.2, '#343c57', 0.46, 1.06, 0, 10).rotation.z = -Math.PI / 2;
  },
  seal(k, g) {
    const c = '#8794ab', d = '#6b7890', p = '#cfd8e6';
    k.hose(g, c, [[0.75, 0.62, 0], [0.2, 0.52, 0], [-0.7, 0.38, 0], [-1.35, 0.2, 0]], [0.4, 0.56, 0.42, 0.12], 16, 22); k.egg(g, p, [0.24, 0.36, 0], [1.5, 0.64, 0.86]); k.egg(g, c, [0.92, 0.82, 0], [0.82, 0.76, 0.78]); k.egg(g, p, [1.2, 0.7, 0], [0.4, 0.36, 0.5]); k.egg(g, INK, [1.39, 0.8, 0], [0.12, 0.1, 0.17]); k.eyes(g, 1.18, 0.96, 0.21, 0.115); k.smile(g, 0.1, 1.38, 0.68);
    for (const s of [-1, 1]) { for (const y of [-0.03, 0.05]) k.limb(g, '#ffffff', [1.32, 0.7 + y, s * 0.16], [1.3, 0.72 + y * 2, s * 0.44], 0.012); const fin = k.part(g, [0.42, 0.32, s * 0.44], ['x', 0.25 * s, 3, 0]); k.egg(fin, d, [-0.08, -0.14, s * 0.22], [0.36, 0.14, 0.62]).rotation.y = s * 0.3; }
    const tail = k.part(g, [-1.32, 0.2, 0], ['z', 0.24, 3, 0]); for (const s of [-1, 1]) k.egg(tail, d, [-0.2, 0, s * 0.16], [0.5, 0.12, 0.26]).rotation.y = s * 0.4; for (const [x, y, z] of [[-0.2, 0.96, 0.18], [0.12, 1.04, -0.16], [-0.55, 0.76, -0.1], [-0.42, 0.72, 0.28], [0.36, 0.98, 0.26]]) k.egg(g, d, [x, y, z], [0.18, 0.08, 0.14], 0.2);
  },
  // A snow petrel, always in the air.
  petrel(k, g) { const w = '#ffffff'; k.egg(g, w, [0, 1.5, 0], [1.02, 0.46, 0.46]); k.egg(g, w, [0.46, 1.64, 0], [0.42, 0.38, 0.38]); k.eyes(g, 0.56, 1.7, 0.1, 0.065); k.cone(g, 0.055, 0.22, INK, 0.74, 1.6, 0, 10).rotation.z = -Math.PI / 2 - 0.2; for (const s of [-1, 1]) { const wing = k.part(g, [0.04, 1.58, s * 0.16], ['x', 0.42 * s, 6, 0]); k.egg(wing, w, [-0.04, 0.18, s * 0.36], [0.5, 0.1, 0.92]).rotation.x = s * -0.5; k.egg(wing, '#c9d9ec', [-0.12, 0.4, s * 0.8], [0.36, 0.09, 0.62]).rotation.set(s * -0.42, s * 0.34, 0); k.egg(g, w, [-0.56, 1.5, s * 0.08], [0.46, 0.08, 0.18]).rotation.y = s * 0.24; } },
  iceship(k, g) {
    const r = '#e8483f';
    k.box(g, 2.5, 0.62, 1.3, r, -0.2, 0.62, 0, 0.16); const bow = k.box(g, 0.94, 0.6, 0.94, r, 1.04, 0.64, 0, 0.14); bow.rotation.y = Math.PI / 4; k.box(g, 2.5, 0.2, 1.24, '#39425f', -0.2, 0.26, 0, 0.08); k.box(g, 2.6, 0.12, 1.4, '#ffffff', -0.2, 0.96, 0, 0.05); k.box(g, 1.2, 0.62, 0.96, '#ffffff', -0.5, 1.3, 0, 0.08); k.box(g, 0.86, 0.4, 0.8, '#ffcf2e', -0.36, 1.78, 0, 0.07); k.box(g, 0.05, 0.22, 0.66, '#8fe3ff', 0.08, 1.8, 0, 0.02);
    for (const s of [-1, 1]) { for (const x of [-0.86, -0.5, -0.14]) { const w = k.drum(g, 0.12, 0.12, 0.05, '#8fe3ff', x, 1.34, s * 0.49, 14); w.rotation.x = Math.PI / 2; } k.box(g, 0.5, 0.18, 0.04, '#8fe3ff', -0.36, 1.8, s * 0.41, 0.01); k.egg(g, INK, [0.96, 0.78, s * 0.46], [0.12, 0.2, 0.1]); }
    k.drum(g, 0.17, 0.2, 0.5, '#39425f', -0.92, 1.8, 0, 14); k.drum(g, 0.19, 0.19, 0.12, '#ffcf2e', -0.92, 1.94, 0, 14); k.limb(g, '#e8eefc', [0.62, 1, 0], [0.62, 1.8, 0], 0.035); const flag = k.part(g, [0.62, 1.68, 0], ['y', 0.3, 3, 0]); k.box(flag, 0.4, 0.26, 0.03, '#22b5a4', -0.22, 0, 0, 0.01);
  },
  icehole(k, g) { k.egg(g, '#ffffff', [0, -0.12, 0], [6.5, 0.5, 4.7]); k.egg(g, '#1f6fb0', [0, 0.02, 0], [5.3, 0.3, 3.6]); for (let i = 0; i < 12; i += 1) { const a = i / 12 * TAU; ice(k, g, i % 2 ? '#d8f2ff' : '#b9e6fb', Math.cos(a) * 3, 0.12, Math.sin(a) * 2.1, 0.62, 0.36 + (i % 3) * 0.12, 0.5, a); } },
  snowmound(k, g) { k.egg(g, '#dcecf9', [0, 0.05, 0], [3, 1.5, 2.6]); k.egg(g, '#ffffff', [-0.4, 0.2, 0.3], [2, 1.4, 1.7]); k.limb(g, '#39425f', [0.5, 0.5, 0], [0.5, 2.1, 0], 0.05); const flag = k.part(g, [0.5, 1.85, 0], ['y', 0.3, 3, 0]); k.box(flag, 0.72, 0.44, 0.05, '#ff5d6c', 0.38, 0, 0, 0.02); },
  turbine(k, g) { k.drum(g, 0.5, 0.62, 0.22, '#39425f', 0, 0.11, 0, 18); k.drum(g, 0.1, 0.18, 2.7, '#ffffff', 0, 1.5, 0, 14); k.egg(g, '#ffcf2e', [-0.02, 2.88, 0], [0.8, 0.36, 0.38]); const fan = k.part(g, [0.44, 2.88, 0], null); fan.userData.blades = true; k.egg(fan, '#ff7a2e', [0, 0, 0], [0.28, 0.3, 0.3]); for (let i = 0; i < 3; i += 1) { const a = i / 3 * TAU, b = k.egg(fan, '#ffffff', [0.02, Math.cos(a) * 0.62, Math.sin(a) * 0.62], [0.09, 1.16, 0.26]); b.rotation.set(a, 0, 0); } k.box(g, 0.44, 0.5, 0.4, '#22b5a4', 0.44, 0.44, 0.3, 0.06); k.ball(g, 0.09, '#8dff9e', 0.67, 0.54, 0.3, true); },
  cryo(k, g) {
    const c = '#35a7a0', p = '#c9f2dd', d = '#23807b';
    k.egg(g, c, [-0.08, 1.12, 0], [1.4, 0.94, 0.86], 0.16); k.egg(g, p, [0.14, 1.02, 0], [1.02, 0.76, 0.7], 0.2); const tail = k.part(g, [-0.6, 1.1, 0], ['y', 0.24, 2.2, 0]); k.hose(tail, c, [[0.1, 0, 0], [-0.6, -0.12, 0], [-1.2, 0.12, 0]], [0.36, 0.2, 0.04], 12, 16);
    k.hose(g, c, [[0.36, 1.3, 0], [0.62, 1.66, 0], [0.78, 1.94, 0]], [0.33, 0.24, 0.22], 12); const head = k.part(g, [0.8, 2.02, 0], ['z', 0.08, 1.8, 0]); k.egg(head, c, [0.08, 0.04, 0], [0.74, 0.62, 0.62]); k.egg(head, c, [0.44, -0.04, 0], [0.56, 0.38, 0.46]); k.egg(head, p, [0.38, -0.17, 0], [0.58, 0.2, 0.4]); k.eyes(head, 0.26, 0.17, 0.2, 0.1); k.smile(head, 0.09, 0.69, -0.07); for (const s of [-1, 1]) k.ball(head, 0.025, d, 0.7, 0.05, s * 0.09);
    for (const z of [-0.2, -0.1, 0, 0.1, 0.2]) k.hose(head, '#ff8a3c', [[0, 0.28, z * 0.7], [0.05, 0.52, z * 1.2], [0.18, 0.62 - Math.abs(z) * 0.4, z * 1.6]], [0.08, 0.075, 0.03], 7, 8);
    for (const s of [-1, 1]) { const leg = k.part(g, [-0.08, 0.92, s * 0.26], ['z', 0.4, 7, s > 0 ? 0 : Math.PI]); leg.userData.leg = true; k.egg(leg, c, [0, -0.12, 0], [0.48, 0.64, 0.32]); k.limb(leg, c, [0.02, -0.32, 0], [-0.03, -0.76, 0], 0.1); k.egg(leg, d, [0.1, -0.84, 0], [0.46, 0.17, 0.3]); const arm = k.part(g, [0.46, 1.22, s * 0.3], ['z', 0.3, 4, s]); arm.userData.arm = s; k.limb(arm, c, [0, 0, 0], [0.18, -0.2, s * 0.04], 0.065); k.ball(arm, 0.07, d, 0.2, -0.23, s * 0.04); }
    for (const x of [-0.5, -0.28, -0.05, 0.16]) k.egg(g, d, [x, 1.54 + x * 0.14, 0], [0.18, 0.12, 0.44]);
  },
  // Ice, half melted, and all melted.
  icecube(k, g) { const m = k.box(g, 0.86, 0.86, 0.86, '#a9e4ff', 0, 0.46, 0, 0.12); m.rotation.y = 0.3; const t = k.box(g, 0.6, 0.06, 0.6, '#ffffff', 0, 0.88, 0, 0.03); t.rotation.y = 0.3; k.egg(g, '#ffffff', [-0.2, 0.6, 0.45], [0.12, 0.3, 0.06], 0.3); },
  icemelt(k, g) { k.egg(g, '#3fb4ff', [0, 0.04, 0], [1.6, 0.12, 1.1]); const m = k.box(g, 0.66, 0.46, 0.66, '#a9e4ff', 0, 0.28, 0, 0.16); m.rotation.y = 0.3; k.egg(g, '#ffffff', [-0.14, 0.34, 0.35], [0.1, 0.18, 0.05], 0.3); for (const [x, y] of [[0.44, 0.3], [-0.46, 0.22]]) k.egg(g, '#3fb4ff', [x, y, 0.16], [0.1, 0.17, 0.1]); },
  puddle(k, g) { k.egg(g, '#3fb4ff', [0, 0.05, 0], [1.7, 0.14, 1.15]); k.egg(g, '#3fb4ff', [0.62, 0.04, 0.3], [0.7, 0.12, 0.5]); k.egg(g, '#c9ecff', [-0.3, 0.11, 0.12], [0.5, 0.05, 0.2]); k.egg(g, '#c9ecff', [0.24, 0.11, -0.14], [0.26, 0.05, 0.12]); },
  aurora(k, g) { const glow = ['#5dffb0', '#7be8ff', '#b48bff']; k.egg(g, '#24305c', [0, 0.5, -0.24], [1.5, 1.2, 0.1]); for (let i = 0; i < 9; i += 1) { const x = -0.52 + i * 0.13, y = 0.52 + Math.sin(i * 0.9) * 0.12; k.egg(g, k.paint(glow[i % 3 === 2 ? 1 : 0], true), [x, y, -0.12], [0.11, 0.6 + (i % 3) * 0.1, 0.04]); if (i % 2) k.egg(g, k.paint(glow[2], true), [x, y + 0.26, -0.13], [0.09, 0.26, 0.04]); } for (const [x, y] of [[-0.42, 0.9], [0.1, 0.98], [0.5, 0.86]]) k.ball(g, 0.03, '#ffffff', x, y, -0.1, true); },
  wind(k, g) { for (const [y, l, c] of [[0.78, 0.42, '#7fd0f5'], [0.5, 0.6, '#4aa8e8'], [0.22, 0.34, '#7fd0f5']]) k.hose(g, c, [[-0.62, y, 0], [l * 0.4, y, 0], [l + 0.12, y + 0.05, 0], [l + 0.1, y + 0.24, 0], [l - 0.08, y + 0.2, 0]], [0.03, 0.06, 0.06, 0.05, 0.03], 8, 26); },
  huddle(k, g) { for (const [x, z, s, t] of [[0, 0.5, 1, -0.5], [-0.62, -0.1, 0.96, 0.3], [0.62, -0.2, 0.98, -1.2], [0.1, 0.95, 0.72, -0.8]]) { const one = new Group(); ICE[s < 0.8 ? 'chick' : 'emperor'](k, one); one.position.set(x, 0, z); one.rotation.y = t; one.scale.setScalar(s); g.add(one); } },
  icedark: (k, g) => ICE.icebase(k, g, false),
  iceberg(k, g) { ice(k, g, '#d9f1ff', 0, 0.8, 0, 1.6, 1.8, 1.3, 0.3); ice(k, g, '#b4e4fb', 0.8, 0.45, 0.2, 1.1, 1.1, 1, -0.4); ice(k, g, '#9fdaf7', -0.85, 0.35, 0.1, 1, 0.9, 1.1, 0.8); ice(k, g, '#f4fcff', 0.1, 1.7, 0, 0.8, 0.7, 0.7, -0.6); },
  icepeak(k, g) { const m = k.cone(g, 1, 1.4, '#b9d3ee', 0, 0.7, 0, 7); m.rotation.y = 0.4; const c = k.cone(g, 0.62, 0.88, '#ffffff', 0, 0.98, 0, 7); c.rotation.y = 0.4; },
  // Where the scientists live: warm red huts on legs.
  icebase(k, g, on = true) { for (const [x, c] of [[-1, '#e8483f'], [0.35, '#ff7a2e']]) { k.box(g, 1.24, 0.86, 1.1, c, x, 0.92, 0, 0.2); for (const z of [-0.36, 0.36]) for (const a of [-0.4, 0.4]) k.limb(g, '#39425f', [x + a, 0.55, z], [x + a, 0, z], 0.06); k.box(g, 0.5, 0.34, 0.04, on ? k.paint('#ffe23c', true) : '#33405f', x, 1, 0.56, 0.02); } k.ball(g, 0.42, '#ffffff', 0.4, 1.44, 0); k.limb(g, '#39425f', [-1.2, 1.3, 0], [-1.2, 2.2, 0], 0.035); k.box(g, 0.42, 0.26, 0.03, '#4a90f0', -0.98, 2.08, 0, 0.01); },
  ...Object.fromEntries(BONE_IDS.map((id) => [id, piece(id)])),
  ...Object.fromEntries(Array.from({ length: 16 }, (_, have) => [`bones${have}`, skeleton(have)])),
  bones: skeleton(15),
};
