// The eight machines. They sleep until they have three batteries, and then they really do something.
// Each stands on y = 0, is at most 7 high and 3.4 to each side, and looks towards the camera (+z).
import {
  AdditiveBlending,
  BufferAttribute,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { bake, buildCar, buildEngine } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';
import { buildAny } from '../critters/things.js';
import { lerp } from '../dinos/stage.js';

const at = new Vector3();
const FIRE = [
  ['#ff5d8f', '#ffd23c'],
  ['#4fc3ff', '#ffffff'],
  ['#8dff9e', '#ffe27a'],
  ['#c792ff', '#ff9d2e'],
];

export function createMachine(stage, id) {
  const { k, solid, glow, reduced } = stage,
    root = new Group(),
    still = new Group(),
    moving = [];
  root.add(still);
  // A part of its own, that is moved in `move`.
  const own = (parent, x, y, z, make) => {
    const g = new Group();
    g.position.set(x, y, z);
    make(g);
    parent.add(g);
    moving.push(g);
    return g;
  };
  // Eyes that are shut while it sleeps.
  const faces = { open: null, shut: null };
  const face = (parent, y, z, r, gap = r * 1.6) => {
    faces.open = own(parent, 0, y, z, (g) => {
      const turned = new Group();
      turned.rotation.y = -Math.PI / 2;
      k.eyes(turned, 0, 0, gap, r);
      k.smile(turned, r * 1.3, r * 0.4, -r * 1.5);
      g.add(turned);
    });
    faces.shut = own(parent, 0, y, z, (g) => {
      for (const s of [-1, 1]) {
        const lid = k.hoop(g, r * 0.8, r * 0.17, '#24305c', s * gap, 0, r * 0.3);
        lid.scale.set(1, 0.35, 0.6);
        k.egg(g, '#ff9fb8', [s * gap * 1.7, -r * 0.9, r * 0.1], [r * 0.9, r * 0.5, r * 0.3]);
      }
    });
  };
  let move = () => {},
    cheer = () => {},
    joy = 0,
    beat = 0;
  // Something small every so often, more of it while he is near.
  const every = (dt, seconds, run) => {
    beat += dt;
    if (beat < seconds) return;
    beat = 0;
    run();
  };
  const from = (x, y, z) => root.localToWorld(at.set(x, y, z));

  const MAKE = {
    lighthouse() {
      k.turned(
        still,
        'pip-light',
        '#ffffff',
        [
          [1.5, 0],
          [1.22, 2],
          [1.02, 4],
          [0.92, 4.9],
        ],
        36,
      );
      for (const [y, r] of [
        [0.9, 1.4],
        [2.5, 1.19],
        [4.1, 1.03],
      ])
        k.drum(still, r - 0.05, r + 0.03, 0.75, '#ff4f5e', 0, y, 0, 36);
      k.drum(still, 1.3, 1.2, 0.22, '#24305c', 0, 4.98, 0, 32);
      k.drum(still, 0.72, 0.72, 0.9, '#bfeaff', 0, 5.5, 0, 24);
      k.cone(still, 1.12, 0.9, '#ff4f5e', 0, 6.36, 0, 28);
      k.ball(still, 0.16, '#ffd23c', 0, 6.86, 0);
      k.box(still, 0.8, 1.05, 0.2, '#7a4a2c', 0, 0.55, 1.36, 0.1);
      face(still, 3.35, 1.06, 0.2);
      const lamp = own(root, 0, 5.5, 0, (g) => k.ball(g, 0.5, k.paint('#fff3b0', true), 0, 0, 0)),
        ray = stage.own(
          new MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0,
            blending: AdditiveBlending,
            depthWrite: false,
            side: DoubleSide,
          }),
        ),
        cone = stage.own(new ConeGeometry(1.5, 9, 28, 6, true)),
        beams = new Group(),
        shade = new Float32Array(cone.attributes.position.count * 3);
      // Bright at the lamp, nothing at the far end.
      for (let i = 0; i < shade.length / 3; i += 1) {
        const near = (cone.attributes.position.getY(i) + 4.5) / 9;
        shade.set([near, near * 0.93, near * 0.6], i * 3);
      }
      cone.setAttribute('color', new BufferAttribute(shade, 3));
      beams.position.y = 5.5;
      for (const s of [-1, 1]) {
        const beam = new Mesh(cone, ray);
        beam.rotation.z = (s * Math.PI) / 2;
        beam.position.x = s * 4.7;
        beams.add(beam);
      }
      root.add(beams);
      move = (dt, clock, on) => {
        lamp.scale.setScalar(0.35 + on * (0.8 + Math.sin(clock * 5) * 0.08));
        ray.opacity = on * 0.6;
        beams.visible = on > 0.02;
        beams.rotation.y += dt * on * (reduced ? 0.5 : 1.3 + joy * 3);
      };
    },
    bubbles() {
      k.egg(still, '#ff8fc0', [0, 1.35, 0], [3.5, 2.7, 3]);
      k.egg(still, '#ffc4dd', [0, 1.1, 0.35], [2.7, 1.9, 2.5]);
      for (const s of [-1, 1]) k.drum(still, 0.3, 0.42, 0.5, '#8a5cff', s * 1.05, 0.22, 0.5, 18);
      k.drum(still, 0.55, 0.75, 0.9, '#8a5cff', 0, 2.9, 0, 24);
      k.drum(still, 1.05, 0.55, 0.75, '#ffd23c', 0, 3.62, 0, 32);
      k.hoop(still, 1.05, 0.11, '#ff9d2e', 0, 4, 0).rotation.x = Math.PI / 2;
      face(still, 1.6, 1.5, 0.27);
      const crank = own(root, 1.85, 1.4, 0, (g) => {
        k.drum(g, 0.5, 0.5, 0.14, '#ffd23c', 0, 0, 0, 24).rotation.z = Math.PI / 2;
        k.limb(g, '#24305c', [0.12, 0.3, 0], [0.5, 0.3, 0], 0.08);
      });
      const skin = stage.own(new MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.5, depthWrite: false })),
        shine = stage.own(new MeshBasicMaterial({ color: '#ffffff' })),
        ball = stage.own(new SphereGeometry(0.5, 18, 12)),
        list = Array.from({ length: reduced ? 7 : 16 }, (_, i) => {
          const b = new Mesh(ball, skin),
            dot = new Mesh(ball, shine);
          dot.scale.setScalar(0.2);
          dot.position.set(-0.2, 0.22, 0.36);
          b.add(dot);
          root.add(b);
          return { b, t: i / 16, a: i * 2.4, r: 0.5 + ((i * 7) % 5) * 0.22 };
        });
      move = (dt, clock, on) => {
        crank.rotation.x += dt * on * 3.4;
        list.forEach((one) => {
          one.t += dt * (0.13 + joy * 0.25) * on;
          if (one.t > 1) one.t -= 1;
          const { b, t, a, r } = one;
          b.visible = on > 0.05;
          b.position.set(Math.sin(a + t * 3) * (0.3 + t * 3), 4 + t * 6.5, Math.cos(a + t * 2) * (0.3 + t * 1.6));
          b.scale.setScalar(Math.max(0.01, r * Math.min(1, t * 7) * Math.min(1, (1 - t) * 9) * on));
        });
      };
    },
    carousel() {
      k.drum(still, 3.1, 3.3, 0.4, '#ff6f91', 0, 0.2, 0, 44);
      k.drum(still, 0.42, 0.5, 4.2, '#ffffff', 0, 2.3, 0, 24);
      k.drum(still, 0.9, 0.9, 1.5, '#ffd23c', 0, 2.2, 0, 28);
      face(still, 2.35, 0.88, 0.19);
      const disc = own(root, 0, 0.4, 0, (g) => {
        k.drum(g, 2.95, 2.95, 0.14, '#ffe9a8', 0, 0.07, 0, 44);
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * TAU;
          k.ball(g, 0.12, k.paint(i % 2 ? '#ffd23c' : '#6de0ff', true), Math.cos(a) * 2.98, 4, Math.sin(a) * 2.98);
        }
        k.cone(g, 3.2, 1.5, '#ff6f91', 0, 4.75, 0, 12);
        k.cone(g, 1.6, 0.76, '#ffffff', 0, 5.16, 0, 12);
        k.ball(g, 0.24, '#ffd23c', 0, 5.6, 0);
        k.drum(g, 3.08, 3.08, 0.26, '#ffffff', 0, 3.98, 0, 40);
      });
      const riders = ['dinosaur', 'cat', 'rocket', 'lion'].map((who, i) => {
        const a = (i / 4) * TAU,
          seat = new Group();
        seat.position.set(Math.cos(a) * 2.1, 0.75, Math.sin(a) * 2.1);
        seat.rotation.y = -a - Math.PI / 2;
        const one = buildAny(k, who);
        one.scale.setScalar(who === 'lion' ? 0.95 : 0.88);
        seat.add(one);
        k.drum(seat, 0.055, 0.055, 3.2, '#ffd23c', 0, 1.4, 0, 10);
        moving.push(seat);
        disc.add(seat);
        return seat;
      });
      move = (dt, clock, on) => {
        disc.rotation.y -= dt * on * (reduced ? 0.4 : 0.85 + joy * 2);
        riders.forEach((seat, i) => (seat.position.y = 0.62 + Math.sin(clock * 2.6 + i * 1.6) * 0.26 * on));
      };
    },
    fountain() {
      const pool = [
        [3, 0.7, '#e9f2ff'],
        [1.8, 0.5, '#d4e4ff'],
        [0.95, 0.4, '#e9f2ff'],
      ];
      [0.35, 1.9, 3.3].forEach((y, i) => {
        const [r, h, c] = pool[i];
        k.drum(still, r, r * 0.8, h, c, 0, y, 0, 40);
        k.drum(still, r * 0.88, r * 0.88, 0.08, '#49b9ee', 0, y + h / 2, 0, 40);
      });
      k.drum(still, 0.42, 0.6, 1.3, '#c2d6f7', 0, 1.1, 0, 20);
      k.drum(still, 0.3, 0.42, 1.2, '#c2d6f7', 0, 2.6, 0, 20);
      const fish = k.egg(still, '#ff9d2e', [0, 4.05, 0], [0.9, 1.1, 0.9]);
      fish.castShadow = true;
      face(still, 4.12, 0.42, 0.14);
      const drop = stage.own(new SphereGeometry(0.17, 8, 6)),
        wet = stage.own(new MeshBasicMaterial({ color: '#8fdcff' })),
        list = Array.from({ length: reduced ? 16 : 44 }, (_, i) => {
          const b = new Mesh(drop, wet);
          root.add(b);
          return { b, t: (i % 11) / 11, a: Math.floor(i / 11) * 1.57 + 0.78 + (i % 2) * 0.1 };
        });
      move = (dt, clock, on) => {
        const high = (1.5 + Math.sin(clock * 1.4) * 0.6 + joy * 1.6) * on;
        list.forEach((one) => {
          one.t = (one.t + dt * 0.75) % 1;
          const { b, t, a } = one,
            turn = a + clock * 0.3,
            r = t * 2.5;
          b.visible = on > 0.05;
          b.position.set(Math.cos(turn) * r, 4.6 + high * 4 * t * (1 - t) - t * t * 3.6, Math.sin(turn) * r);
        });
      };
    },
    fireworks() {
      k.box(still, 4.6, 0.6, 2.6, '#6c4bd8', 0, 0.3, 0, 0.2);
      for (const s of [-1, 1]) {
        k.drum(still, 0.5, 0.42, 2, '#ff5d8f', s * 1.5, 1.5, 0, 24);
        k.hoop(still, 0.5, 0.09, '#ffd23c', s * 1.5, 2.5, 0).rotation.x = Math.PI / 2;
      }
      k.drum(still, 0.95, 0.85, 2.9, '#ffd23c', 0, 2, 0, 32);
      k.hoop(still, 0.95, 0.13, '#ff5d8f', 0, 3.45, 0).rotation.x = Math.PI / 2;
      k.drum(still, 0.8, 0.8, 0.1, '#24305c', 0, 3.42, 0, 28);
      face(still, 2.2, 0.92, 0.2);
      const shell = own(root, 0, 3, 0, (g) => k.ball(g, 0.24, k.paint('#ffffff', true), 0, 0, 0));
      let up = -1,
        n = 0;
      move = (dt, clock, on, near) => {
        if (up < 0 && on > 0.9) every(dt, joy > 0 ? 0.15 : near ? 1.2 : 3, () => (up = 0));
        shell.visible = up >= 0;
        if (up < 0) return;
        up += dt * 1.7;
        const x = [0, -1.5, 1.5][n % 3];
        shell.position.set(x * (1 + up), lerp(3, 8.2, Math.min(1, up)), 0);
        if (up < 1) return;
        stage.burst(from(shell.position.x, 8.2, 0), near ? 26 : 12, {
          colours: FIRE[n % 4],
          speed: 7,
          fall: 4,
          up: 0.7,
          life: 1.1,
          size: 1.3,
        });
        n += 1;
        up = -1;
      };
      cheer = () => (beat = 9);
    },
    wheel() {
      for (const s of [-1, 1]) {
        k.limb(still, '#5b6cf0', [s * 2, 0, 0.7], [0, 3.9, 0.45], 0.16);
        k.limb(still, '#5b6cf0', [s * 2, 0, -0.7], [0, 3.9, -0.45], 0.16);
      }
      k.box(still, 5.2, 0.3, 2.2, '#ffffff', 0, 0.15, 0, 0.1);
      const wheel = own(root, 0, 3.9, 0, (g) => {
        for (const z of [-0.32, 0.32]) k.hoop(g, 2.55, 0.09, '#ff5d8f', 0, 0, z);
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * TAU;
          k.limb(g, '#ffd23c', [0, 0, 0], [Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0], 0.06);
          k.ball(g, 0.12, k.paint('#fff6a8', true), Math.cos(a + 0.39) * 2.55, Math.sin(a + 0.39) * 2.55, 0.34);
        }
      });
      k.drum(still, 0.85, 0.85, 0.4, '#ffd23c', 0, 3.9, 0.62, 32).rotation.x = Math.PI / 2;
      face(still, 4, 0.84, 0.19);
      const cabins = Array.from({ length: 8 }, (_, i) =>
        own(root, 0, 0, 0, (g) => {
          const c = ['#ff5d5d', '#4fc3ff', '#8dd13c', '#ff9d2e'][i % 4];
          k.drum(g, 0.42, 0.34, 0.42, c, 0, -0.42, 0, 18);
          k.cone(g, 0.5, 0.3, c, 0, 0.16, 0, 18);
          for (const s of [-1, 1]) k.limb(g, '#ffffff', [s * 0.34, -0.25, 0], [s * 0.34, 0.08, 0], 0.04);
        }),
      );
      move = (dt, clock, on) => {
        wheel.rotation.z -= dt * on * (reduced ? 0.3 : 0.6 + joy * 1.8);
        cabins.forEach((one, i) => {
          const a = wheel.rotation.z + (i / 8) * TAU;
          one.position.set(Math.cos(a) * 2.55, 3.9 + Math.sin(a) * 2.55, 0);
          one.rotation.z = Math.sin(clock * 2 + i) * 0.1 * on;
        });
      };
    },
    train() {
      k.egg(still, '#7ccb62', [0, 0, 0], [3.9, 4.6, 3.9]);
      k.drum(still, 0.5, 0.65, 1.4, '#ffffff', 0, 2.7, 0, 24);
      k.cone(still, 0.85, 0.9, '#ff5d5d', 0, 3.8, 0, 24);
      face(still, 2.75, 0.6, 0.15);
      k.drum(still, 3.35, 3.35, 0.16, '#c9a77a', 0, 0.04, 0, 44);
      for (const r of [2.45, 2.95]) k.hoop(still, r, 0.06, '#7f8ab0', 0, 0.2, 0).rotation.x = Math.PI / 2;
      const loop = new Group();
      root.add(loop);
      const pull = [
        buildEngine(k, { colour: 0, body: 0, top: 0, wheels: 1 }),
        buildCar(k, 'coach', 0),
        buildCar(k, 'coach', 2),
      ].map((one, i) => {
        const g = new Group(),
          a = -i * 0.52;
        one.scale.setScalar(1.12);
        one.userData.wheels = [];
        g.add(one);
        g.position.set(Math.cos(a) * 2.7, 0.16, Math.sin(a) * 2.7);
        g.rotation.y = -a - Math.PI / 2;
        loop.add(g);
        moving.push(g);
        return g;
      });
      move = (dt, clock, on, near) => {
        // Resting, the engine stands at the front.
        loop.rotation.y -= dt * on * (reduced ? 0.4 : 0.9 + joy * 1.6);
        pull.forEach((g, i) => (g.position.y = 0.16 + Math.abs(Math.sin(clock * 9 + i)) * 0.04 * on));
        if (on > 0.5)
          every(dt, near ? 0.28 : 1, () => {
            pull[0].getWorldPosition(at);
            at.y += 1.5;
            stage.burst(at, 1, { colours: ['#ffffff', '#e6ecff'], speed: 0.6, up: 2.4, fall: -0.5, life: 1.1, size: 1.8 });
          });
      };
      loop.rotation.y = -Math.PI / 2 - 0.5;
    },
    rocket() {
      k.drum(still, 2.6, 2.9, 0.4, '#6b7599', 0, 0.2, 0, 40);
      k.drum(still, 1.9, 1.9, 0.1, '#ffd23c', 0, 0.42, 0, 40);
      k.box(still, 0.5, 5.4, 0.5, '#ff5d5d', -2.1, 2.9, -0.5, 0.05);
      for (const y of [2, 3.6, 5]) k.box(still, 1.3, 0.16, 0.24, '#ff5d5d', -1.6, y, -0.5, 0.04);
      const ship = own(root, 0, 0.45, 0, (g) => {
        k.turned(
          g,
          'pip-ship',
          '#ffffff',
          [
            [0.62, 0.5],
            [1, 1.5],
            [0.98, 3],
            [0.56, 4.5],
            [0, 5.3],
          ],
          36,
        );
        k.turned(
          g,
          'pip-nose',
          '#ff5d5d',
          [
            [0.68, 4.2],
            [0.58, 4.5],
            [0.34, 5],
            [0, 5.42],
          ],
          32,
        );
        k.drum(g, 0.75, 0.55, 0.35, '#4a5680', 0, 0.42, 0, 28);
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * TAU + 0.78,
            fin = k.box(g, 0.9, 1.3, 0.16, '#ff5d5d', Math.cos(a) * 1.05, 0.95, Math.sin(a) * 1.05, 0.08);
          fin.rotation.y = -a;
        }
        k.drum(g, 0.99, 1.01, 0.25, '#4fc3ff', 0, 1.7, 0, 36);
      });
      face(ship, 2.8, 0.96, 0.21);
      let t = 0;
      move = (dt, clock, on, near) => {
        // Up, once round, and down again. It rests a little before the next trip.
        t = on > 0.95 ? (t + dt / (reduced ? 16 : 9)) % 1 : 0;
        const go = Math.min(1, Math.max(0, (t - 0.12) / 0.7)),
          high = Math.sin(go * Math.PI) ** 0.8;
        ship.position.set(Math.sin(go * TAU) * 1.4, 0.45 + (go > 0 && go < 1 ? high * 4.4 : 0), 0);
        ship.rotation.z = -Math.sin(go * TAU * 1) * 0.18;
        if (on > 0.95 && t > 0.05 && go < 1)
          every(dt, near ? 0.05 : 0.2, () =>
            stage.burst(from(ship.position.x, ship.position.y + 0.3, 0), near ? 3 : 1, {
              colours: ['#ffd23c', '#ff7b2e', '#ffffff'],
              speed: 1.4,
              up: -2,
              fall: 1,
              life: 0.55,
              size: 1.6,
            }),
          );
      };
      cheer = () => (t = 0.1);
    },
  };
  MAKE[id]();
  // Small parts first, so that nothing is melted into its parent.
  const parents = moving.map((g) => g.parent);
  moving.forEach((g) => g.removeFromParent());
  [...moving].reverse().forEach((g) => bake(g, solid, glow));
  bake(still, solid, glow);
  moving.forEach((g, i) => parents[i].add(g));

  let on = 0,
    want = 0;
  return {
    id,
    root,
    // `quick` for a machine that was running already.
    run(yes, quick) {
      want = yes ? 1 : 0;
      if (quick) on = want;
    },
    running: () => want === 1,
    party() {
      joy = 1;
      cheer();
    },
    tick(dt, clock, near) {
      on = want > on ? Math.min(1, on + dt * 0.8) : Math.max(0, on - dt);
      joy = Math.max(0, joy - dt * 0.35);
      const awake = on > 0.25;
      faces.open.visible = awake;
      faces.shut.visible = !awake;
      // Asleep it breathes slowly; awake it bounces when it is glad.
      const hop = awake ? Math.abs(Math.sin(clock * 6)) * 0.05 * joy : Math.sin(clock * 1.5) * 0.012;
      still.scale.set(1 - hop * 0.5, 1 + hop, 1 - hop * 0.5);
      move(dt, clock, on, near);
    },
  };
}
