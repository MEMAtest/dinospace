import { Group } from 'three';
import { INK, TAU } from './questKit.js';

const BARK = '#8a6242', LEAF = ['#3f9f4b', '#58bb55', '#2f8644'];
const feather = (k, g, colour, at, size, turn) => k.egg(g, colour, at, size, turn);
const spots = (k, g, list, dark = '#6b3d1f', mid = '#c9822f') => { for (const [x, y, z, s] of list) { k.egg(g, dark, [x, y, z], [s, s * 0.86, s * 0.5]); k.egg(g, mid, [x, y, z + Math.sign(z) * s * 0.1], [s * 0.52, s * 0.45, s * 0.42]); } };
function cat(k, g, cub) {
  const y = '#f2a640', pale = '#fff0d2', dark = '#6b3d1f';
  k.egg(g, y, [-0.12, 0.78, 0], [1.56, 0.8, 0.78]); k.egg(g, pale, [-0.05, 0.6, 0], [1.1, 0.5, 0.6]);
  for (const [i, x] of [[0, 0.42], [1, -0.5]]) for (const s of [-1, 1]) { const leg = k.part(g, [x, 0.66, s * 0.24], ['z', 0.42, 7, i * Math.PI + (s > 0 ? Math.PI : 0)]); leg.userData.leg = true; k.limb(leg, y, [0, 0, 0], [0, -0.5, 0], 0.145); k.egg(leg, pale, [0.05, -0.58, 0], [0.38, 0.18, 0.3]); k.egg(leg, dark, [0.02, -0.26, s * 0.13], [0.12, 0.08, 0.06]); }
  spots(k, g, [[0.3, 0.98, 0.3, 0.2], [0, 1.02, 0.32, 0.22], [-0.32, 1, 0.31, 0.21], [-0.62, 0.92, 0.27, 0.19], [0.14, 0.76, 0.38, 0.18], [-0.18, 0.76, 0.39, 0.19], [-0.5, 0.72, 0.35, 0.18], [0.3, 0.98, -0.3, 0.2], [0, 1.02, -0.32, 0.22], [-0.32, 1, -0.31, 0.21], [-0.62, 0.92, -0.27, 0.19], [-0.18, 0.76, -0.39, 0.19]]); for (const x of [0.2, -0.08, -0.36]) k.egg(g, dark, [x, 1.17, 0], [0.2, 0.06, 0.12]);
  const head = k.part(g, [0.62, cub ? 1.2 : 1.12, 0], ['z', 0.06, 1.5, 0]); if (cub) head.scale.setScalar(1.3);
  k.egg(head, y, [0.14, 0, 0], [0.76, 0.72, 0.8]); k.egg(head, pale, [0.44, -0.14, 0], [0.38, 0.3, 0.46]); k.egg(head, '#e2707f', [0.6, -0.03, 0], [0.12, 0.1, 0.17]); k.eyes(head, 0.42, 0.11, 0.2, cub ? 0.12 : 0.1); k.smile(head, 0.09, 0.61, -0.14);
  for (const s of [-1, 1]) { k.egg(head, y, [0, 0.34, s * 0.29], [0.18, 0.28, 0.28]); k.egg(head, dark, [-0.02, 0.38, s * 0.3], [0.13, 0.25, 0.24]); k.egg(head, '#ffd9b0', [0.08, 0.34, s * 0.29], [0.08, 0.16, 0.16]); for (const [x, y2, z] of [[0.3, 0.3, 0.1], [0.16, 0.34, 0.12], [0.2, 0.06, 0.38]]) k.egg(head, dark, [x, y2, s * z], [0.08, 0.05, 0.07]); }
  const tail = k.part(g, [-0.86, 0.9, 0], ['y', 0.5, 2.2, 0]); k.hose(tail, y, [[0, 0, 0], [-0.36, -0.06, 0], [-0.62, 0.26, 0]], [0.08, 0.075, 0.07], 8, 9); k.ball(tail, 0.09, dark, -0.63, 0.31, 0); k.hoop(tail, 0.075, 0.025, dark, -0.42, 0.02, 0).rotation.y = Math.PI / 2;
}
function slothBody(k, g) {
  const c = '#a68a68', d = '#836a4e', p = '#efdcbd';
  k.egg(g, c, [0, 0.56, 0], [0.86, 1.02, 0.84]); k.egg(g, p, [0.16, 0.5, 0], [0.62, 0.7, 0.56]); k.egg(g, '#86a05c', [-0.24, 0.74, 0], [0.44, 0.6, 0.56]); k.egg(g, c, [0.06, 1.24, 0], [0.8, 0.72, 0.84]); k.egg(g, p, [0.2, 1.22, 0], [0.6, 0.54, 0.68]);
  for (const s of [-1, 1]) { k.egg(g, d, [0.4, 1.24, s * 0.2], [0.2, 0.15, 0.3]).rotation.x = s * 0.5; k.ball(g, 0.07, INK, 0.475, 1.27, s * 0.16); k.ball(g, 0.024, '#ffffff', 0.535, 1.3, s * 0.15, true); k.egg(g, '#ff9fb0', [0.42, 1.08, s * 0.24], [0.08, 0.07, 0.11]); }
  k.egg(g, INK, [0.52, 1.16, 0], [0.12, 0.1, 0.17]); k.smile(g, 0.1, 0.475, 1.08); for (const z of [-0.12, 0, 0.12]) k.hose(g, d, [[0.12, 1.56, z * 0.6], [0.28, 1.5, z], [0.36, 1.4, z * 1.5]], [0.05, 0.05, 0.02], 6, 6);
  return { c, d };
}
const arm = (k, g, c, s, from, to, name = 'arm') => { const a = k.part(g, from, ['x', 0.35, 1.6, s > 0 ? 0 : 1]); if (name) a.userData[name] = s; k.limb(a, c, [0, 0, 0], to, 0.115); for (const z of [-0.07, 0, 0.07]) k.hose(a, '#fff3d6', [to, [to[0] + 0.1, to[1] - 0.05, to[2] + z], [to[0] + 0.15, to[1] - 0.17, to[2] + z]], [0.035, 0.03, 0.012], 5, 6); };
const trunk = (k, g, high, r = 0.36) => { k.hose(g, BARK, [[0, 0, 0], [0.04, high * 0.5, 0], [-0.04, high, 0]], [r, r * 0.7, r * 0.5], 10); for (let i = 0; i < 5; i += 1) { const a = i / 5 * TAU + 0.4; k.hose(g, BARK, [[Math.cos(a) * r * 2.3, 0, Math.sin(a) * r * 2.3], [Math.cos(a) * r, high * 0.12, Math.sin(a) * r], [0, high * 0.3, 0]], [r * 0.24, r * 0.36, r * 0.3], 6, 8); } };
const crown = (k, g, y, s) => { for (const [x, h, z, w, i] of [[0, 0.34, 0, 2.5, 1], [0.95, 0, 0.3, 1.7, 0], [-0.95, 0.02, -0.2, 1.7, 0], [0.1, 0, 0.9, 1.5, 2], [-0.1, 0.05, -0.9, 1.5, 2], [0.3, 0.72, 0, 1.5, 1]]) k.egg(g, LEAF[i], [x * s, y + h * s, z * s], [w * s, 0.95 * s, w * 0.86 * s]); };

export const JUNGLE = {
  sloth(k, g) { const { c } = slothBody(k, g); for (const s of [-1, 1]) { arm(k, g, c, s, [0.04, 0.84, s * 0.34], [0.26, -0.34, s * 0.14]); k.egg(g, c, [0.24, 0.13, s * 0.27], [0.56, 0.26, 0.3]); for (const z of [-0.06, 0.06]) k.limb(g, '#fff3d6', [0.48, 0.12, s * 0.27 + z], [0.6, 0.06, s * 0.27 + z], 0.025); } },
  slothtree(k, g) { trunk(k, g, 3.5); crown(k, g, 3.6, 1); k.hose(g, BARK, [[0, 2, 0], [0.9, 2.3, 0.2], [1.9, 2.36, 0.3]], [0.2, 0.15, 0.1], 9); for (const [x, y] of [[1.7, 2.6], [1.95, 2.42], [1.3, 2.62]]) k.egg(g, LEAF[1], [x, y, 0.3], [0.56, 0.24, 0.4], 0.3); },
  // Home again: hanging upside down from his branch, the way sloths do.
  slothhome(k, g) { JUNGLE.slothtree(k, g); const s = new Group(), { c } = slothBody(k, s); for (const z of [-1, 1]) for (const x of [0.02, 0.06]) k.limb(s, c, [x, x < 0.05 ? 0.3 : 0.84, z * 0.3], [0.2, x < 0.05 ? -0.12 : -0.1, z * 0.12], 0.1); s.rotation.set(0, 0, Math.PI); const h = new Group(); h.add(s); h.position.set(1.5, 2.2, 0.42); h.rotation.y = -Math.PI / 2 + Math.PI; g.add(h); },
  macaw(k, g) {
    const r = '#e8392f', b = '#2f7fe0', y = '#ffcf2e';
    k.egg(g, r, [0, 0.86, 0], [0.72, 1, 0.68], 0.2); k.egg(g, r, [0.16, 1.42, 0], [0.66, 0.62, 0.6]); k.egg(g, '#ffffff', [0.3, 1.42, 0], [0.42, 0.42, 0.56]); k.eyes(g, 0.36, 1.48, 0.21, 0.07, 0.3); k.egg(g, '#fff1d6', [0.54, 1.42, 0], [0.32, 0.26, 0.22]); const beak = k.cone(g, 0.12, 0.34, INK, 0.62, 1.28, 0, 12); beak.rotation.z = Math.PI + 0.25;
    for (const s of [-1, 1]) { const wing = k.part(g, [0.04, 1.1, s * 0.3], ['x', 0.55 * s, 6, 0]); wing.userData.arm = s; feather(k, wing, r, [-0.06, -0.16, s * 0.07], [0.52, 0.5, 0.16]); feather(k, wing, y, [-0.14, -0.38, s * 0.08], [0.46, 0.3, 0.14], 0.3); feather(k, wing, b, [-0.24, -0.6, s * 0.07], [0.44, 0.5, 0.12], -0.5); for (const x of [0.06, -0.06]) k.limb(g, '#6d6472', [x, 0.36, s * 0.14], [x + 0.08, 0.05, s * 0.15], 0.045); }
    for (const [z, c, l] of [[0, r, 1.05], [-0.1, b, 0.9], [0.1, b, 0.9], [0.05, y, 0.7]]) k.egg(g, c, [-0.42, 0.34, z], [0.2, l, 0.12], -0.55);
  },
  treefrog(k, g) {
    const c = '#ff5648', b = '#2f6fe0';
    k.egg(g, c, [0, 0.46, 0], [1.12, 0.62, 0.8], 0.24); k.egg(g, '#ffd0c4', [0.16, 0.34, 0], [0.8, 0.4, 0.62], 0.2); k.egg(g, c, [0.44, 0.72, 0], [0.76, 0.56, 0.82]); k.hose(g, INK, [[0.66, 0.74, -0.3], [0.79, 0.65, -0.14], [0.82, 0.63, 0], [0.79, 0.65, 0.14], [0.66, 0.74, 0.3]], [0.02, 0.026, 0.026, 0.026, 0.02], 6, 16);
    for (const s of [-1, 1]) { k.ball(g, 0.17, c, 0.44, 0.98, s * 0.25); k.egg(g, '#ffffff', [0.55, 1, s * 0.26], [0.14, 0.24, 0.23]); k.egg(g, INK, [0.61, 1, s * 0.27], [0.08, 0.16, 0.15]); k.ball(g, 0.026, '#ffffff', 0.65, 1.04, s * 0.29, true); const back = k.part(g, [-0.28, 0.34, s * 0.34], ['z', 0.35, 7, 0]); back.userData.leg = true; k.egg(back, b, [0, -0.06, s * 0.1], [0.62, 0.34, 0.24], 0.4); k.egg(back, b, [0.1, -0.28, s * 0.16], [0.5, 0.12, 0.26]); const front = k.part(g, [0.36, 0.42, s * 0.32], ['z', 0.35, 7, Math.PI]); front.userData.leg = true; k.limb(front, b, [0, 0, 0], [0.1, -0.3, s * 0.14], 0.075); k.egg(front, b, [0.16, -0.35, s * 0.15], [0.3, 0.1, 0.26]); }
    for (const [x, y, z] of [[-0.1, 0.77, 0.14], [-0.3, 0.68, -0.12], [0.08, 0.8, -0.16]]) k.egg(g, INK, [x, y, z], [0.14, 0.07, 0.12]);
  },
  tadpole(k, g) { k.egg(g, '#3fb4ff', [0, 0.04, 0], [1.7, 0.16, 1.2]); k.egg(g, '#c9ecff', [-0.34, 0.11, 0.22], [0.44, 0.05, 0.18]); k.egg(g, '#3b4668', [0.18, 0.28, 0], [0.62, 0.46, 0.5]); k.eyes(g, 0.36, 0.34, 0.14, 0.085); k.smile(g, 0.07, 0.48, 0.23, '#ffffff'); const tail = k.part(g, [-0.08, 0.27, 0], ['y', 0.5, 7, 0]); k.egg(tail, '#566393', [-0.3, 0, 0], [0.72, 0.28, 0.1]); },
  spawn(k, g) { k.egg(g, '#3fb4ff', [0, 0.02, 0], [1.6, 0.14, 1.2]); for (let i = 0; i < 12; i += 1) { const a = i * 2.4, r = 0.46 * Math.sqrt(i / 12), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.2 + (i < 5 ? 0.14 : 0); k.ball(g, 0.17, '#d6f3ea', x, y, z); k.ball(g, 0.075, INK, x * 1.05, y + 0.1, z * 1.05 + 0.09); } },
  // A leafy cup that fills with rain.
  bromeliad(k, g) { for (let i = 0; i < 11; i += 1) { const a = i / 11 * TAU, c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 1.02 : 0.8; k.hose(g, LEAF[i % 3], [[c * 0.24, 0.1, s * 0.24], [c * 0.62 * l, 0.6, s * 0.62 * l], [c * 1.15 * l, 0.52, s * 1.15 * l]], [0.17, 0.19, 0.02], 6, 10); } k.drum(g, 0.44, 0.3, 0.46, '#58bb55', 0, 0.24, 0, 18); k.drum(g, 0.39, 0.39, 0.05, '#41b9ee', 0, 0.47, 0, 20); for (const [a, h] of [[0.6, 0.62], [2.6, 0.56], [4.6, 0.6]]) k.egg(g, '#ff5fae', [Math.cos(a) * 0.4, h, Math.sin(a) * 0.4], [0.18, 0.46, 0.18], -Math.cos(a) * 0.5); },
  jaguar: (k, g) => cat(k, g, false), jagcub: (k, g) => cat(k, g, true),
  tapir(k, g) { const b = '#5b5566', p = '#efe6e2'; k.egg(g, b, [0.06, 0.92, 0], [1.5, 0.96, 0.9]); k.egg(g, '#7a7284', [-0.3, 0.98, 0], [0.92, 0.94, 0.92]); for (const x of [0.42, -0.46]) for (const s of [-1, 1]) { const leg = k.part(g, [x, 0.66, s * 0.26], ['z', 0.4, 7, (x > 0 ? 0 : 1) * Math.PI + (s > 0 ? Math.PI : 0)]); leg.userData.leg = true; k.limb(leg, b, [0, 0, 0], [0, -0.52, 0], 0.13); k.drum(leg, 0.14, 0.16, 0.1, '#3d3946', 0, -0.6, 0, 12); } const head = k.part(g, [0.78, 1.18, 0], ['z', 0.08, 1.4, 0]); k.egg(head, b, [0.12, 0.04, 0], [0.8, 0.6, 0.56]); k.hose(head, b, [[0.36, 0, 0], [0.62, -0.08, 0], [0.72, -0.28, 0]], [0.2, 0.15, 0.1], 10); k.eyes(head, 0.28, 0.14, 0.2, 0.09); for (const s of [-1, 1]) { k.egg(head, b, [-0.1, 0.34, s * 0.2], [0.14, 0.28, 0.18]); k.egg(head, p, [-0.1, 0.44, s * 0.2], [0.13, 0.09, 0.16]); } },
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
