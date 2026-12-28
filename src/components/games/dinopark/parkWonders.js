import { Group, MeshPhysicalMaterial, Mesh, SphereGeometry, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { createDino } from '../dinos/dinoActor.js';
import { clamp, odd, smooth } from '../dinos/stage.js';
import { TAU } from '../worldquest/questKit.js';
import { WONDERS, nextWonder } from './wonderList.js';
import { STANDS } from './wonderModels.js';

const WATER = ['#ffffff', '#bff0ff', '#6fd8f7'],
  AWAKE = 48; // only what is this near moves

// Everything there is to find in the park. Each one does something of its own when he comes near.
// `act[id](one)` gives back { greet?(), tick?(dt, clock, near) }. `near`: how close he is, from 0 to 1.
export function makeWonders(stage, { on }) {
  const { k, solid, glow, scene, own, burst, reduced } = stage,
    dinos = [];
  // A piece that moves by itself.
  const bit = (parent, build, [x, y, z] = [0, 0, 0]) => {
    const g = new Group();
    build(g);
    bake(g, solid, glow);
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const dino = (root, id, size, [x, z], turn, seed = 1) => {
    const one = createDino(stage, id, { size, seed });
    Object.assign(one, { x, z, turn, face: turn, wait: 999 });
    root.add(one.body);
    dinos.push(one);
    return one;
  };
  const act = {
    mushrooms(root) {
      const caps = [
        [0, 0, 1.6, '#ff4f6d'],
        [-3.4, 1.4, 1, '#ff9f3d'],
        [3.3, 1.2, 1.1, '#a76bff'],
        [-1.9, -2.6, 1.25, '#38b9ea'],
        [2.4, -2.6, 0.9, '#ff5fae'],
      ].map(([x, z, s, colour], i) => {
        const g = bit(
          root,
          (m) => {
            k.drum(m, 0.42, 0.62, 2, '#fff3dc', 0, 1, 0, 24);
            k.egg(m, '#ffe3bd', [0, 1.98, 0], [3, 0.5, 3]);
            k.egg(m, colour, [0, 2.25, 0], [3.7, 1.9, 3.7]);
            for (let j = 0; j < 7; j += 1) {
              const a = j * 0.9,
                r = j ? 1.12 : 0;
              k.egg(m, '#ffffff', [Math.cos(a) * r, j ? 2.92 : 3.16, Math.sin(a) * r], [0.6, 0.24, 0.6]);
            }
          },
          [x, 0, z],
        );
        g.scale.setScalar(s);
        return { g, s, i };
      });
      return {
        tick(dt, clock, near) {
          caps.forEach(({ g, s, i }) => {
            const b = Math.sin(clock * 6 + i * 1.3) * 0.13 * near;
            g.scale.set(s * (1 - b * 0.6), s * (1 + b), s * (1 - b * 0.6));
          });
        },
      };
    },
    amber(root) {
      const gold = own(
          new MeshPhysicalMaterial({
            color: '#ff9d1c',
            transparent: true,
            opacity: 0.62,
            roughness: 0.06,
            clearcoat: 1,
            emissive: '#b45200',
            emissiveIntensity: 0.35,
          }),
        ),
        drop = new Mesh(own(new SphereGeometry(1.75, 40, 28)), gold);
      drop.scale.set(0.95, 1.18, 0.8);
      drop.position.set(0, 2.75, 0.2);
      root.add(drop);
      return {
        tick(dt, clock, near) {
          gold.emissiveIntensity = 0.3 + near * (0.35 + Math.sin(clock * 3) * 0.2);
        },
      };
    },
    geysers(root) {
      const at = [
        [0, 1.4, 0],
        [-4.4, 1, 1.6],
        [4.2, 1.1, 2.2],
      ];
      let left = 0;
      return {
        greet: () => (left = 3.4),
        tick(dt, clock, near) {
          // Each one has its turn. When he comes, all of them.
          left = Math.max(0, left - dt);
          at.forEach(([x, y, z], i) => {
            const mine = left > 0 || (clock * 0.5 + i * 0.7) % 2.1 < 0.5;
            if (mine && near > 0 && Math.random() < dt * (left > 0 ? 34 : 18))
              burst(new Vector3(root.position.x + x, y, root.position.z + z), 2, {
                colours: WATER,
                speed: i ? 8 : 12,
                up: 1.1,
                fall: 9,
                life: 1.5,
                size: 2.1,
              });
          });
        },
      };
    },
    nest(root) {
      const babies = ['trike', 'para', 'stego'].map((id, i) => {
        const x = (i - 1) * 1.7,
          z = i % 2 ? 0.7 : -0.3,
          one = dino(root, id, 0.62, [x, z], -Math.PI / 2 + (1 - i) * 0.3, i),
          egg = bit(root, (g) => k.egg(g, ['#fff1d6', '#d8f2ff', '#ffe0ee'][i], [0, 0.85, 0], [1.35, 1.75, 1.35]), [x, 0.2, z]),
          hat = bit(root, (g) => k.egg(g, ['#fff1d6', '#d8f2ff', '#ffe0ee'][i], [0, 0, 0], [1.1, 0.6, 1.1]), [x, 0.2, z]);
        hat.visible = one.body.visible = false;
        return { one, egg, hat, x, z, i };
      });
      let out = 0;
      return {
        greet: () => (out ||= 0.01),
        tick(dt, clock, near) {
          if (out) out += dt;
          babies.forEach(({ one, egg, hat, x, z, i }) => {
            const t = out - 0.35 - i * 0.6;
            egg.rotation.z = t < 0 ? Math.sin(clock * (out ? 26 : 3) + i) * (out ? 0.12 : 0.05) * near : 0;
            if (t >= 0 && !one.body.visible) {
              one.body.visible = hat.visible = true;
              one.shown = 0;
              one.joy = 2.4;
              one.roar = 1;
              egg.visible = false;
              burst(new Vector3(root.position.x + x, 1.2, root.position.z + z), 14, {
                colours: ['#fff1d6', '#ffd23c', '#ffffff'],
              });
            }
            if (t < 0) return;
            // A bit of shell stays on its head.
            hat.position.set(x + Math.cos(one.turn) * 0.62, one.body.position.y + 1.62, z - Math.sin(one.turn) * 0.62);
            one.y = 0.35;
          });
        },
      };
    },
    sleeper(root) {
      const one = dino(root, 'ankylo', 1.35, [0, 0], -Math.PI / 2 - 0.5, 4);
      let awake = 0;
      return {
        greet() {
          awake = 5;
          one.joy = 1.6;
          one.roar = 2;
        },
        tick(dt, clock) {
          awake = Math.max(0, awake - dt);
          // Asleep it lies flat, and breathes slowly.
          const down = awake > 0 ? 0 : 1;
          one.y += (-0.42 * down - one.y) * Math.min(1, dt * 4);
          if (down) one.body.scale.y *= 0.94 + Math.sin(clock * 1.3) * 0.04;
          if (down && Math.random() < dt * 0.9)
            burst(new Vector3(root.position.x - 0.4, 2.4, root.position.z + 1.5), 1, {
              colours: ['#ffffff', '#dff3ff'],
              speed: 0.8,
              fall: -1.6,
              life: 2,
              size: 2.6,
            });
        },
      };
    },
    waterfall(root) {
      const drops = Array.from({ length: 5 }, (_, i) =>
          bit(root, (g) => {
            for (let j = 0; j < 4; j += 1)
              k.egg(g, j % 2 ? '#ffffff' : '#c9f3ff', [(j - 1.5) * 1.15, odd(i + j) * 0.8, 0], [0.5, 1.5, 0.24]);
          }),
        ),
        sheet = bit(root, (g) => k.box(g, 4.7, 6.7, 0.5, '#7fdcf8', 0, 3.4, -2.7, 0.2)),
        fish = [0, 1, 2].map((i) => {
          const g = bake(buildAny(k, 'clownfish'), solid, glow);
          g.scale.setScalar(0.85);
          root.add(g);
          return { g, i, t: i * 0.8 };
        });
      return {
        tick(dt, clock, near) {
          drops.forEach((g, i) => g.position.set(0, 6.4 - ((clock * 5 + i * 1.3) % 6.5), -2.38));
          sheet.scale.x = 1 + Math.sin(clock * 3) * 0.015;
          if (near > 0 && Math.random() < dt * 26)
            burst(new Vector3(root.position.x + (Math.random() - 0.5) * 4.6, 0.4, root.position.z - 1.9), 2, {
              colours: WATER,
              speed: 2.6,
              life: 0.7,
              size: 1.7,
            });
          fish.forEach((one) => {
            one.t += dt * 0.62;
            const f = one.t % 2.2,
              up = f < 1 ? Math.sin(f * Math.PI) : -1,
              x = -3.4 + one.i * 3.2;
            one.g.visible = f < 1;
            one.g.position.set(x + f * 2.2, up * 2.3, 1 + one.i * 0.5);
            one.g.rotation.z = Math.PI * (0.32 - f * 0.64);
          });
        },
      };
    },
    pond(root) {
      const flies = Array.from({ length: 5 }, (_, i) => {
        const body = new Group(),
          wings = [-1, 1].map((s) => {
            const w = bit(body, (g) => {
              for (const x of [0.12, -0.22]) k.egg(g, '#dff7ff', [x, 0, s * 0.78], [0.34, 0.05, 1.5]);
            });
            return { w, s };
          });
        bit(body, (g) => {
          const colour = ['#2f8cff', '#ff5f6d', '#22b573', '#a76bff', '#ff9f3d'][i];
          k.ball(g, 0.24, colour, 0.42, 0, 0);
          k.pill(g, 0.13, 1.5, colour, -0.5, 0, 0).rotation.z = Math.PI / 2;
          for (const s of [-1, 1]) k.ball(g, 0.15, '#24305c', 0.56, 0.08, s * 0.14);
        });
        body.scale.setScalar(1.25);
        root.add(body);
        return { body, wings, i };
      });
      return {
        tick(dt, clock) {
          flies.forEach(({ body, wings, i }) => {
            const a = clock * (0.5 + i * 0.07) + i * 1.26,
              r = 3.4 + Math.sin(clock * 0.8 + i * 2) * 1.6;
            body.position.set(Math.cos(a) * r, 2.2 + Math.sin(clock * 1.7 + i) * 0.7, Math.sin(a) * r * 0.8);
            body.rotation.y = -a - Math.PI / 2;
            wings.forEach(({ w, s }) => (w.rotation.x = Math.sin(clock * 30 + i) * 0.4 * s));
          });
        },
      };
    },
    crystals(root) {
      return {
        tick(dt, clock, near) {
          if (near > 0 && Math.random() < dt * 7 * near)
            burst(new Vector3(root.position.x + (Math.random() - 0.5) * 9, 1 + Math.random() * 3.4, root.position.z - 0.6), 1, {
              colours: ['#ffffff', '#ffe9ff', '#d8fbff'],
              speed: 0.5,
              fall: -0.4,
              life: 0.8,
              size: 1.5,
            });
        },
      };
    },
    flower(root) {
      const head = new Group();
      head.position.set(0, 3.5, -0.4);
      head.rotation.x = 0.55;
      root.add(head);
      const petals = Array.from({ length: 16 }, (_, i) => {
        const outer = i < 9,
          a = (i / (outer ? 9 : 7)) * TAU,
          hinge = new Group();
        hinge.rotation.y = a;
        head.add(hinge);
        const p = bit(hinge, (g) => {
          k.egg(g, outer ? '#ff4f8f' : '#ff86b6', [outer ? 1.75 : 1.2, 0, 0], [outer ? 2.9 : 2, 0.24, outer ? 1.75 : 1.3]);
          k.egg(g, '#ffd6e6', [outer ? 1.3 : 0.9, 0.08, 0], [1.5, 0.18, 0.5]);
        });
        return { p, outer };
      });
      bit(head, (g) => {
        k.egg(g, '#ffcf2e', [0, 0.2, 0], [1.7, 0.9, 1.7]);
        for (let i = 0; i < 16; i += 1)
          k.ball(g, 0.13, '#ff9a1f', Math.cos(i * 2.4) * i * 0.045, 0.62 - i * 0.012, Math.sin(i * 2.4) * i * 0.045);
      });
      let open = 0.12;
      return {
        tick(dt, clock, near) {
          open += ((near > 0.35 ? 1 : 0.12) - open) * Math.min(1, dt * 2.4);
          petals.forEach(({ p, outer }, i) => {
            p.rotation.z = (1 - smooth(clamp(open, 0, 1))) * 1.35 + (outer ? 0.08 : 0.42) + Math.sin(clock * 1.6 + i) * 0.03;
          });
        },
      };
    },
    mud(root) {
      const one = dino(root, 'trike', 1.1, [0, 0], -Math.PI / 2 - 0.4, 6);
      one.y = -0.75;
      return {
        greet() {
          one.joy = 3;
          one.roar = 1.6;
        },
        tick(dt, clock, near) {
          if (near > 0 && Math.random() < dt * (one.joy > 0 ? 24 : 3))
            burst(new Vector3(root.position.x + (Math.random() - 0.5) * 4, 0.5, root.position.z + 1.4), 2, {
              colours: ['#7a4f2e', '#8d6039', '#6a4224'],
              speed: 5,
              size: 1.9,
            });
        },
      };
    },
    lava(root) {
      const blobs = Array.from({ length: 6 }, (_, i) =>
        bit(root, (g) => k.ball(g, 0.75, k.paint(i % 2 ? '#ffb33a' : '#ff8a2a', true), 0, 0, 0), [
          Math.cos(i * 1.9) * 2.9,
          0,
          Math.sin(i * 1.9) * 2.9,
        ]),
      );
      return {
        tick(dt, clock, near) {
          blobs.forEach((g, i) => {
            const t = (clock * 0.55 + i * 0.37) % 1;
            g.scale.setScalar(0.05 + Math.sin(t * Math.PI) * 0.95);
            g.position.y = 0.1 + t * 0.35;
          });
          if (near > 0 && Math.random() < dt * 9)
            burst(new Vector3(root.position.x + (Math.random() - 0.5) * 6, 0.6, root.position.z + (Math.random() - 0.5) * 5), 1, {
              colours: ['#ffd04a', '#ff8a2a', '#ff5a1f'],
              speed: 6,
              fall: 7,
              life: 1.2,
              size: 1.7,
            });
        },
      };
    },
  };

  const all = WONDERS.map((one) => {
    const root = new Group();
    root.position.set(one.at[0], 0, one.at[1]);
    STANDS[one.id]?.(k, root);
    if (root.children.length) bake(root, solid, glow);
    scene.add(root);
    const before = dinos.length,
      does = act[one.id]?.(root) ?? {};
    return { ...one, root, does, mine: dinos.slice(before), inside: false };
  });
  let found = [];
  return {
    found: (list) => (found = [...list]),
    has: (id) => found.includes(id),
    next: (x, z) => nextWonder(found, x, z),
    // `free`: he is riding, and nothing else is going on.
    tick(dt, clock, rider, free) {
      for (const one of all) {
        const far = Math.hypot(one.at[0] - rider.x, one.at[1] - rider.z);
        one.root.visible = far < 72;
        if (far > AWAKE) continue;
        const near = clamp((one.near + 9 - far) / 9, 0, 1);
        if (free && far < one.near && !one.inside) {
          one.inside = true;
          one.does.greet?.();
          const fresh = !found.includes(one.id);
          if (fresh) {
            found.push(one.id);
            burst(new Vector3(rider.x, 3, rider.z), 40, { speed: 8, life: 1.4, size: 1.5 });
          }
          on('wonder', one.id);
        } else if (far > one.near + 6) one.inside = false;
        if (!reduced || one.mine.length) one.does.tick?.(dt, reduced ? 0 : clock, near);
        one.mine.forEach((it) => it.tick(dt, clock));
      }
    },
    // The middle of a wonder is no place to ride through: he goes round it, on the side where he wants to be.
    keepOut(rider, dt) {
      for (const one of all) {
        const [x, z] = one.at,
          far = Math.hypot(rider.x - x, rider.z - z),
          least = one.near - 2.6;
        if (far >= least) continue;
        let a = Math.atan2(rider.x - x, rider.z - z);
        if (rider.to) {
          let d = Math.atan2(rider.to[0] - x, rider.to[1] - z) - a;
          d -= Math.round(d / TAU) * TAU;
          if (Math.abs(d) > 0.12) a += (Math.sign(d) * dt * rider.speed * 0.8) / least;
        }
        rider.x = x + Math.sin(a) * least;
        rider.z = z + Math.cos(a) * least;
      }
    },
    spots: () => WONDERS.map(({ id, at, near }) => ({ id, at, near, found: found.includes(id) })),
    dispose: () => dinos.forEach((one) => one.leave()),
  };
}
