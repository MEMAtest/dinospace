import { Group } from 'three';

// The little dinosaur king who plays against him: round and green, with a cape and a crown. He looks towards +x.
const GREEN = '#4cc45c',
  DARK = '#2f9e4a',
  BELLY = '#fff0b8',
  RED = '#e8334f',
  GOLD = '#ffc52e';

export function buildDinoKing(k) {
  const g = new Group();
  // Feet and legs.
  for (const s of [-1, 1]) {
    k.egg(g, GREEN, [0.02, 0.24, s * 0.24], [0.36, 0.44, 0.32]);
    k.egg(g, DARK, [0.14, 0.07, s * 0.25], [0.42, 0.16, 0.28]);
    for (const z of [-0.08, 0, 0.08]) k.ball(g, 0.036, '#ffffff', 0.33, 0.06, s * 0.25 + z);
  }
  // A thick tail that wags.
  const tail = k.part(g, [-0.2, 0.36, 0], ['y', 0.22, 2.2, 0]);
  k.hose(
    tail,
    GREEN,
    [
      [0.08, 0, 0],
      [-0.28, -0.08, 0],
      [-0.6, -0.16, 0],
      [-0.86, -0.04, 0],
    ],
    [0.27, 0.2, 0.12, 0.035],
    12,
    16,
  );
  for (const [x, y, r] of [
    [-0.24, 0.12, 0.09],
    [-0.45, 0.02, 0.075],
    [-0.64, -0.05, 0.055],
  ])
    k.cone(tail, r, r * 2, GOLD, x, y, 0, 10).rotation.z = 0.5;
  // Body and belly.
  k.egg(g, GREEN, [0, 0.62, 0], [0.74, 0.86, 0.74]);
  k.egg(g, BELLY, [0.14, 0.6, 0], [0.52, 0.7, 0.54]);
  // A red cape with a white collar.
  k.egg(g, RED, [-0.13, 0.62, 0], [0.7, 0.86, 0.86]);
  k.egg(g, RED, [-0.24, 0.32, 0], [0.62, 0.4, 0.92]);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 8 - 0.5) * 4.3 + Math.PI;
    k.ball(g, 0.085, '#ffffff', Math.cos(a) * -0.02 - 0.02 + Math.cos(a) * 0.27, 0.94, Math.sin(a) * 0.32);
  }
  k.ball(g, 0.07, GOLD, 0.3, 0.9, 0);
  // Arms that swing by themselves.
  for (const s of [-1, 1]) {
    const arm = k.part(g, [0.14, 0.78, s * 0.34], ['z', 0.14, 2.4, s]);
    arm.userData.arm = s;
    k.limb(arm, GREEN, [0, 0, 0], [0.13, -0.22, s * 0.1], 0.085);
    k.ball(arm, 0.095, GREEN, 0.15, -0.25, s * 0.11);
  }
  // A big head with a soft snout.
  k.egg(g, GREEN, [0.04, 1.3, 0], [0.78, 0.74, 0.8]);
  k.egg(g, GREEN, [0.34, 1.17, 0], [0.52, 0.42, 0.6]);
  k.egg(g, BELLY, [0.38, 1.08, 0], [0.44, 0.24, 0.52]);
  for (const s of [-1, 1]) {
    k.ball(g, 0.028, '#1f6d38', 0.575, 1.24, s * 0.09);
    k.egg(g, '#ff9db5', [0.33, 1.2, s * 0.27], [0.1, 0.09, 0.08]);
  }
  k.eyes(g, 0.3, 1.43, 0.17, 0.115);
  const grin = k.smile(g, 0.13, 0.575, 1.16);
  grin.scale.set(1.25, 0.8, 1);
  for (const s of [-1, 1]) k.cone(g, 0.032, 0.075, '#ffffff', 0.575, 1.08, s * 0.085, 8).rotation.x = Math.PI;
  // Spikes behind, and the crown.
  for (const [x, y, r] of [
    [-0.33, 1.42, 0.1],
    [-0.36, 1.2, 0.095],
  ])
    k.cone(g, r, r * 2, GOLD, x, y, 0, 10).rotation.z = 1.2;
  k.drum(g, 0.24, 0.215, 0.13, GOLD, 0.0, 1.69, 0, 26);
  k.hoop(g, 0.222, 0.035, GOLD, 0, 1.635, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    k.cone(g, 0.075, 0.17, GOLD, Math.cos(a) * 0.205, 1.82, Math.sin(a) * 0.205, 10);
    k.ball(g, 0.04, i % 2 ? '#38bdf8' : '#ff3d5e', Math.cos(a) * 0.21, 1.92, Math.sin(a) * 0.21);
  }
  return g;
}
