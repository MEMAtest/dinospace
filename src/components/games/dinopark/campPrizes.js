import { Group, Mesh, MeshPhysicalMaterial, TorusGeometry } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildDino } from '../dinos/dinos.js';
import { TAU } from '../worldquest/questKit.js';

// Where each prize stands in the camp: [across, to the front, how big]. The dinosaurs walk about in front of them.
export const STAND = Object.freeze({
  slide: [5.2, -12.6, 1],
  treehouse: [-8.6, -13.6, 1],
  windmill: [9.4, -13.4, 1],
  balloon: [1.8, -19.5, 1],
  fire: [-13.4, 0.9, 1],
  fountain: [9.6, 4.6, 1],
  lamps: [0, -9.6, 1],
  rainbow: [0, -24, 1],
  swing: [14.4, -0.6, 1],
  statue: [-1.6, -12.4, 1],
  kite: [-4.8, -17.5, 1],
  jumper: [-5.6, 10, 1],
});
const WOOD = '#a06a3e',
  BOW = ['#ff5d6c', '#ff9f3d', '#ffd93d', '#5fd06a', '#4db8ff', '#9a7bff'];

// Builds each prize. `part(build, at)` makes a piece that moves; what comes back is `tick(clock, glad)`.
const MAKE = {
  slide({ k, still }) {
    still((g) => {
      for (const x of [-0.55, 0.55]) for (const z of [-1.9, -0.9]) k.drum(g, 0.11, 0.13, 3.1, '#ff5d6c', x, 1.5, z, 12);
      k.box(g, 1.5, 0.16, 1.4, '#ffd23c', 0, 2.75, -1.4, 0.06);
      for (let i = 0; i < 5; i += 1) k.box(g, 1.1, 0.12, 0.16, '#ffffff', 0, 0.5 + i * 0.5, -2.05, 0.04);
      k.cone(g, 1.25, 1.2, '#4db8ff', 0, 4.7, -1.4, 20);
      for (const x of [-0.6, 0.6]) for (const z of [-1.95, -0.85]) k.drum(g, 0.06, 0.06, 1.5, '#ffffff', x, 3.5, z, 8);
      k.hose(
        g,
        '#38c6ff',
        [
          [0, 2.75, -0.8],
          [0, 1.9, 0.6],
          [0, 0.7, 2],
          [0, 0.35, 3.2],
        ],
        [0.55, 0.55, 0.55, 0.55],
        14,
        24,
      ).scale.x = 1.3;
      for (const x of [-0.78, 0.78])
        k.hose(
          g,
          '#ffffff',
          [
            [x, 3.2, -0.8],
            [x, 2.36, 0.6],
            [x, 1.16, 2],
            [x, 0.8, 3.2],
          ],
          [0.12, 0.12],
          8,
          20,
        );
    });
  },
  treehouse({ k, still }) {
    still((g) => {
      k.drum(g, 0.6, 1, 6, '#7d5a3c', 0, 3, 0, 14);
      for (let i = 0; i < 5; i += 1)
        k.limb(g, '#7d5a3c', [0, 0.5, 0], [Math.cos(i * 1.26) * 1.6, 0, Math.sin(i * 1.26) * 1.6], 0.3);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 6) * TAU,
          r = i === 6 ? 0 : 1.9;
        k.egg(
          g,
          ['#3fb257', '#57c25f', '#2f9d4b'][i % 3],
          [Math.cos(a) * r, 7 + (i === 6 ? 1.3 : 0), Math.sin(a) * r - 0.6],
          [3.6, 2.5, 3.6],
        );
      }
      k.box(g, 3.6, 0.2, 2.8, WOOD, 0, 3.1, 0.6, 0.06);
      k.box(g, 2.5, 1.9, 1.9, '#e8b26c', 0, 4.1, 0.6, 0.12);
      k.box(g, 0.75, 1.25, 0.12, '#8a4b2c', -0.5, 3.85, 1.56, 0.06);
      k.box(g, 0.7, 0.7, 0.12, '#bfeaff', 0.65, 4.3, 1.56, 0.08);
      const roof = k.cone(g, 2.3, 1.4, '#ff6b57', 0, 5.7, 0.6, 4);
      roof.rotation.y = Math.PI / 4;
      for (const x of [-1, -0.4]) k.limb(g, WOOD, [x, 0, 2.9], [x, 3.2, 2], 0.07);
      for (let i = 0; i < 6; i += 1)
        k.limb(g, WOOD, [-1, 0.4 + i * 0.5, 2.78 - i * 0.14], [-0.4, 0.4 + i * 0.5, 2.78 - i * 0.14], 0.06);
    });
  },
  windmill({ k, still, part }) {
    still((g) => {
      k.drum(g, 0.85, 1.5, 4.6, '#fff4e0', 0, 2.3, 0, 26);
      k.cone(g, 1.15, 1.3, '#ff6b57', 0, 5.2, 0, 26);
      k.box(g, 0.8, 1.3, 0.2, '#8a4b2c', 0, 0.7, 1.36, 0.1);
      k.drum(g, 0.3, 0.3, 0.2, '#6fc8ff', 0, 2.8, 1.12, 20).rotation.x = Math.PI / 2;
    });
    const arms = part(
      (g) => {
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * TAU,
            one = k.box(g, 0.62, 2, 0.08, i % 2 ? '#4db8ff' : '#ffd23c', Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0, 0.04);
          one.rotation.z = a - Math.PI / 2;
        }
        k.ball(g, 0.26, '#ff6b57', 0, 0, 0.1);
      },
      [0, 4.2, 1.35],
    );
    return (clock, glad) => (arms.rotation.z = -clock * 0.8 - glad * glad * 9);
  },
  balloon({ k, part }) {
    const all = part((g) => {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * TAU;
        k.egg(g, BOW[i % 6], [Math.cos(a) * 0.72, 5.2, Math.sin(a) * 0.72], [2.3, 4, 2.3]);
      }
      k.drum(g, 0.62, 0.5, 0.7, '#a87b46', 0, 1.5, 0, 18);
      k.hoop(g, 0.62, 0.08, '#8a5f38', 0, 1.85, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i += 1)
        k.limb(
          g,
          '#fff3d6',
          [Math.cos(i * 1.57) * 0.55, 1.8, Math.sin(i * 1.57) * 0.55],
          [Math.cos(i * 1.57) * 0.9, 3.6, Math.sin(i * 1.57) * 0.9],
          0.03,
        );
    });
    return (clock, glad) => {
      all.position.set(Math.sin(clock * 0.4) * 0.5, 0.5 + Math.sin(clock * 0.8) * 0.4 + glad * 1.6, 0);
    };
  },
  fire({ k, still, part }) {
    still((g) => {
      for (let i = 0; i < 9; i += 1)
        k.rock(g, 0.3, i % 2 ? '#9aa39a' : '#83908c', Math.cos((i / 9) * TAU) * 0.95, 0.12, Math.sin((i / 9) * TAU) * 0.95);
      for (let i = 0; i < 4; i += 1)
        k.limb(g, '#7a5233', [Math.cos(i * 1.57) * 0.7, 0.1, Math.sin(i * 1.57) * 0.7], [0, 0.55, 0], 0.13);
      for (const [x, z] of [
        [-1.6, 0.9],
        [1.6, 0.9],
      ]) {
        const log = k.drum(g, 0.3, 0.3, 1.3, WOOD, x, 0.3, z, 14);
        log.rotation.set(Math.PI / 2, 0, x > 0 ? -0.5 : 0.5);
      }
    });
    const flames = ['#ff6a1f', '#ff9a2e', '#ffd84a'].map((colour, i) =>
      part(
        (g) => k.cone(g, 0.5 - i * 0.12, 1.5 - i * 0.34, k.paint(colour, true), 0, 0.75 - i * 0.17, 0, 14),
        [0, 0.25, i * 0.1],
      ),
    );
    return (clock, glad) =>
      flames.forEach((f, i) => {
        f.scale.set(1, 1 + Math.sin(clock * (9 + i * 2) + i) * 0.16 + glad * 0.8, 1);
        f.rotation.z = Math.sin(clock * 5 + i * 2) * 0.09;
      });
  },
  fountain({ k, still, part }) {
    still((g) => {
      k.drum(g, 0.3, 0.55, 1, '#e8edf5', 0, 0.5, 0, 24);
      k.drum(g, 1.05, 0.5, 0.3, '#ffffff', 0, 1.05, 0, 30);
      k.drum(g, 0.9, 0.9, 0.05, '#6fd8f7', 0, 1.19, 0, 30);
      k.drum(g, 0.14, 0.2, 0.7, '#e8edf5', 0, 1.5, 0, 16);
      k.ball(g, 0.2, '#ffc62e', 0, 1.9, 0);
    });
    const drops = Array.from({ length: 14 }, (_, i) =>
      part((g) => k.ball(g, 0.12, k.paint(i % 2 ? '#bdf0ff' : '#ffffff', true), 0, 0, 0)),
    );
    return (clock, glad) =>
      drops.forEach((d, i) => {
        const t = (clock * 0.7 + i / 14) % 1,
          a = i * 2.4,
          r = t * (1.7 + glad);
        d.position.set(Math.cos(a) * r, 2 + Math.sin(t * Math.PI) * (0.9 + glad * 1.4) - t * 1.9, Math.sin(a) * r);
      });
  },
  lamps({ k, still, part, small }) {
    // On his card there are only three of them.
    const far = small ? 2.6 : 12;
    still((g) => {
      for (const x of [-far, far]) k.drum(g, 0.1, 0.14, 5, WOOD, x, 2.5, 0, 10);
      k.hose(
        g,
        '#5a4a3a',
        [
          [-far, 4.9, 0],
          [-far / 2, 4, 0],
          [0, 3.7, 0],
          [far / 2, 4, 0],
          [far, 4.9, 0],
        ],
        [0.05, 0.05],
        6,
        40,
      );
    });
    const all = Array.from({ length: small ? 3 : 9 }, (_, i) => {
      const x = small ? (i - 1) * 1.35 : -9.6 + i * 2.4;
      return part(
        (g) => {
          k.egg(g, k.paint(BOW[i % 6], true), [0, -0.5, 0], [0.72, 0.84, 0.72]);
          for (const y of [-0.12, -0.88]) k.drum(g, 0.2, 0.2, 0.1, '#5a3a2a', 0, y, 0, 14);
        },
        [x, 3.7 + (x / far) ** 2 * 1.2, 0],
      );
    });
    return (clock, glad) =>
      all.forEach((one, i) => {
        one.rotation.z = Math.sin(clock * 1.3 + i * 0.8) * (0.1 + glad * 0.5);
      });
  },
  rainbow({ k, group, own, small }) {
    // Broad and far behind the camp.
    const part = small ? 0.2 : 1;
    const arcs = BOW.map((colour, i) => {
      const m = new Mesh(own(new TorusGeometry((15 - i * 0.85) * part, 0.44 * part, 8, 60, Math.PI)), k.paint(colour, true));
      m.scale.y = 0.72;
      group.add(m);
      return m;
    });
    return (clock, glad) => arcs.forEach((m, i) => (m.position.y = Math.sin(clock * 6 - i * 0.7) * glad * 0.7));
  },
  swing({ k, still, part }) {
    still((g) => {
      for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) k.limb(g, '#ff9f3d', [x, 0, z], [x, 3.4, 0], 0.11);
      k.limb(g, '#ff9f3d', [-1.7, 3.4, 0], [1.7, 3.4, 0], 0.12);
    });
    const seat = part(
      (g) => {
        for (const x of [-0.5, 0.5]) k.limb(g, '#fff3d6', [x, 0, 0], [x, -2.6, 0], 0.04);
        k.box(g, 1.3, 0.14, 0.56, '#4db8ff', 0, -2.6, 0, 0.06);
      },
      [0, 3.4, 0],
    );
    return (clock, glad) => (seat.rotation.x = Math.sin(clock * 2) * (0.22 + glad * 0.6));
  },
  statue({ k, still, group, own }) {
    still((g) => {
      k.drum(g, 1.4, 1.6, 0.7, '#e8edf5', 0, 0.35, 0, 30);
      k.drum(g, 1.2, 1.2, 0.3, '#ffffff', 0, 0.8, 0, 30);
      k.hoop(g, 1.42, 0.09, '#ffc62e', 0, 0.68, 0).rotation.x = Math.PI / 2;
    });
    const gold = own(
        new MeshPhysicalMaterial({
          color: '#ffbe1f',
          metalness: 0.35,
          roughness: 0.24,
          clearcoat: 1,
          emissive: '#b86a00',
          emissiveIntensity: 0.42,
        }),
      ),
      one = buildDino(k, 'trex');
    one.traverse((m) => {
      if (!m.isMesh) return;
      m.material = gold;
      m.frustumCulled = false;
    });
    one.position.y = 0.9;
    one.scale.setScalar(1.25);
    one.rotation.y = -0.7;
    group.add(one);
    return (clock, glad) => (one.rotation.y = -0.7 + glad * glad * 6);
  },
  kite({ k, part, still }) {
    still((g) => {
      k.drum(g, 0.07, 0.1, 1.2, WOOD, 0, 0.6, 0, 9);
      k.limb(g, '#ffffff', [0, 1.1, 0], [1.6, 6.3, 0], 0.025);
    });
    const kite = part(
      (g) => {
        for (const [x, y, colour] of [
          [-0.45, 0.5, '#ff5d6c'],
          [0.45, 0.5, '#ffd93d'],
          [-0.45, -0.5, '#4db8ff'],
          [0.45, -0.5, '#5fd06a'],
        ])
          k.box(g, 0.94, 0.94, 0.1, colour, x, y, 0, 0.04);
        for (let i = 0; i < 5; i += 1) k.egg(g, BOW[i], [-1 - i * 0.12, -1.2 - i * 0.45, 0], [0.5, 0.2, 0.1], i % 2 ? 0.5 : -0.5);
      },
      [1.6, 7, 0],
    );
    return (clock, glad) => {
      kite.rotation.z = Math.PI / 4 + Math.sin(clock * 1.4) * 0.2 + glad * glad * 6.3;
      kite.position.y = 6.9 + Math.sin(clock * 1.1) * 0.3;
    };
  },
  jumper({ k, still, part }) {
    still((g) => {
      for (let i = 0; i < 6; i += 1)
        k.drum(g, 0.09, 0.09, 0.8, '#7a86a8', Math.cos((i / 6) * TAU) * 1.5, 0.4, Math.sin((i / 6) * TAU) * 1.5, 9);
      k.hoop(g, 1.6, 0.2, '#4db8ff', 0, 0.85, 0).rotation.x = Math.PI / 2;
      k.drum(g, 1.5, 1.5, 0.08, '#2b3252', 0, 0.84, 0, 40);
    });
    const ball = part((g) => {
      k.ball(g, 0.42, '#ff5d6c', 0, 0, 0);
      k.hoop(g, 0.41, 0.07, '#ffffff', 0, 0, 0);
    });
    return (clock, glad) => {
      const t = (clock * 0.9) % 1;
      ball.position.set(0, 1.3 + 4 * t * (1 - t) * (1.3 + glad * 2), 0);
      ball.rotation.x = clock * 2;
    };
  },
};

// Builds one prize into a group. The picture on his card is made from the same model.
function build(stage, id, group, small = false) {
  const { solid, glow } = stage,
    part = (make, [x, y, z] = [0, 0, 0]) => {
      const g = new Group();
      make(g);
      bake(g, solid, glow);
      g.position.set(x, y, z);
      group.add(g);
      return g;
    };
  return MAKE[id]({ ...stage, small, group, part, still: (make) => part(make) }) ?? (() => {});
}

// What he has brought home from his rides. A new one grows up out of the ground the first time he sees it.
export function makePrizes(stage, camp) {
  const all = new Map();
  let seen = null;
  return {
    set(ids) {
      for (const id of ids) {
        if (all.has(id)) continue;
        const group = new Group(),
          [x, z, size] = STAND[id],
          one = { id, group, size, up: seen ? 0 : 1, out: 0, glad: 0, tick: build(stage, id, group) };
        group.position.set(x, 0, z);
        camp.add(group);
        all.set(id, one);
      }
      seen = true;
    },
    any: () => all.size > 0,
    list: () => [...all.keys()],
    // `clear`: he follows footprints that run past the back of the camp, so what stands there goes away.
    tick(dt, clock, near, home, clear) {
      const calm = stage.reduced ? 0 : 1;
      for (const one of all.values()) {
        one.out += ((clear && one.group.position.z < -9 ? 1 : 0) - one.out) * Math.min(1, dt * 6);
        one.group.visible = near && one.out < 0.97;
        if (!one.group.visible) continue;
        if (home) one.up = Math.min(1, one.up + dt * 0.9);
        one.glad = Math.max(0, one.glad - dt * 0.8);
        const t = one.up,
          grown = t >= 1 ? 1 : Math.max(0.001, 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
        one.group.scale.setScalar(one.size * grown * (1 - one.out) * (1 + Math.sin(one.glad * 12) * 0.06 * one.glad * calm));
        one.tick(clock * calm, one.glad * calm);
      }
    },
    // He taps one of them: it shows what it can do.
    play(id) {
      const one = all.get(id);
      if (one) one.glad = 1;
    },
    // Where each one is, for the finger.
    places: () => [...all.values()].map(({ id, group }) => ({ id, group })),
  };
}
export const prizePicture = (stage, id) => {
  const g = new Group();
  build(stage, id, g, true)(0.4, 0);
  return g;
};
