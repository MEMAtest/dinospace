import { Group, MeshPhysicalMaterial, Mesh, SphereGeometry } from 'three';
import { FRIENDS, GIFTS, RAINBOW, springy } from './surpriseParts.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Toys that open, fly up, splash or look out of a hole. As in rollers.js.
export const poppers = {
  // Somebody hatches, and comes along.
  egg({ k, bit, on, spark, follow, below, reduced }) {
    const colour = RAINBOW[below(7)],
      dots = [
        [0.9, 1.5, 0.5],
        [0.2, 2.1, 0.95],
        [-0.8, 1.7, 0.75],
        [0.95, 1.9, -0.45],
        [-0.35, 1.3, 1.1],
        [0.35, 1.05, 1.2],
        [-0.95, 1.2, -0.6],
      ];
    bit((g) => {
      for (let i = 0; i < 16; i += 1) {
        const a = i * 0.9,
          r = 1.25 + (i % 3) * 0.16;
        const s = k.pill(g, 0.1, 1.3, i % 2 ? '#d9a94f' : '#f0c56b', Math.cos(a) * r, 0.16 + (i % 4) * 0.09, Math.sin(a) * r);
        s.rotation.set(Math.PI / 2, 0, a + 0.3);
      }
    });
    const egg = bit((g) => {
      k.egg(g, '#fff6e2', [0, 1.45, 0], [2.3, 3, 2.3]);
      for (const [x, y, z] of dots) {
        const long = Math.hypot(x, y - 1.45, z),
          s = 1.02 / long;
        k.egg(g, colour, [x * s, 1.45 + (y - 1.45) * s * 1.28, z * s], [0.52, 0.6, 0.52]);
      }
    });
    const half = bit((g) => {
      for (const s of [-1, 1]) k.egg(g, '#fff6e2', [s * 0.95, 0.35, 0.3 * s], [1.3, 0.7, 1.2], s * 0.5);
    });
    half.visible = false;
    let t = -1;
    return (dt, clock, me) => {
      if (t > 1) return;
      if (t < 0 && me.far < 4.2) {
        t = 0;
        on('clack');
      }
      const near = clamp(1 - (me.far - 4) / 7);
      if (t >= 0) t += dt;
      egg.rotation.z = reduced ? 0 : Math.sin(clock * (t < 0 ? 9 : 30)) * (t < 0 ? 0.12 * near : 0.16);
      if (t < 0.9) return;
      t = 2;
      egg.visible = false;
      half.visible = true;
      spark([0, 1.5, 0], 30, { colours: ['#fff6e2', colour, '#ffffff'], speed: 7 });
      follow([0, 0, 0]);
      on('squeak');
    };
  },
  // Balloons on a stone. Up they go, one after the other.
  balloons({ k, bit, on, below }) {
    const first = below(7);
    bit((g) => {
      k.egg(g, '#a8a3bd', [0, 0.3, 0], [1.5, 0.9, 1.3]);
      k.egg(g, '#c3bfd4', [0.2, 0.5, 0.25], [0.8, 0.5, 0.7]);
    });
    const all = Array.from({ length: 7 }, (_, i) => {
      const a = i * 0.9,
        r = i ? 1.15 : 0,
        g = bit((m) => {
          k.egg(m, RAINBOW[(first + i) % 7], [0, 0, 0], [1.25, 1.5, 1.25]);
          k.cone(m, 0.13, 0.2, RAINBOW[(first + i) % 7], 0, -0.8, 0, 12);
          k.egg(m, '#ffffff', [-0.24, 0.32, 0.46], [0.24, 0.36, 0.14], 0.4);
          k.drum(m, 0.02, 0.02, 2.2, '#ffffff', 0, -1.9, 0, 6);
        });
      return { g, x: Math.cos(a) * r, y: 3.1 + (i % 3) * 0.45 + (i ? 0 : 0.9), z: Math.sin(a) * r, i, told: false };
    });
    let t = -1;
    return (dt, clock, me) => {
      if (t < 0 && me.far < 4.6) t = 0;
      if (t >= 0) t += dt;
      for (const one of all) {
        const up = t < 0 ? 0 : Math.max(0, t - one.i * 0.28);
        if (up && !one.told) {
          one.told = true;
          on(`bell${one.i}`);
        }
        // Small new ones grow when he has gone.
        const back = t > 15 ? springy(clamp((t - 15 - one.i * 0.1) / 0.8)) : null,
          high = back === null ? up * 2.6 + up * up * 0.4 : 0;
        one.g.visible = high < 26;
        one.g.scale.setScalar(back === null ? 1 : Math.max(0.001, back));
        one.g.position.set(
          one.x + Math.sin(clock * 1.2 + one.i) * (0.12 + high * 0.07),
          one.y + high + Math.sin(clock * 1.7 + one.i * 2) * 0.09,
          one.z + Math.cos(clock * 0.9 + one.i) * 0.1,
        );
      }
      if (t > 17.5 && me.far > 9) {
        t = -1;
        all.forEach((one) => (one.told = false));
      }
    };
  },
  // A little spring that blows bubbles.
  bubbles({ k, bit, on, spark, once, root, next, light, reduced }) {
    bit((g) => {
      k.drum(g, 1.15, 1.4, 0.55, '#ff9ccb', 0, 0.27, 0, 32);
      const r = k.hoop(g, 1.12, 0.2, '#ffc2e0', 0, 0.56, 0);
      r.rotation.x = Math.PI / 2;
      k.drum(g, 1, 1, 0.1, '#8fe6ff', 0, 0.56, 0, 32);
      for (const [x, z, s] of [
        [0.3, 0.2, 0.5],
        [-0.35, 0.25, 0.42],
        [0, -0.4, 0.46],
      ])
        k.egg(g, '#e8fbff', [x, 0.66, z], [s, s, s]);
    });
    const skin = once(
        'skin',
        () =>
          new MeshPhysicalMaterial({
            color: '#dff6ff',
            transparent: true,
            opacity: 0.42,
            roughness: 0.02,
            iridescence: light ? 0 : 1,
            clearcoat: 1,
            depthWrite: false,
          }),
      ),
      shape = once('bubble', () => new SphereGeometry(0.5, 22, 16)),
      all = Array.from({ length: light ? 8 : 14 }, (_, i) => {
        const g = new Mesh(shape, skin);
        g.visible = false;
        root.add(g);
        return { g, t: -i * 0.45, on: false, a: 0, r: 0, s: 1 };
      });
    return (dt, clock, me) => {
      for (const one of all) {
        one.t += dt;
        if (!one.on) {
          one.g.visible = false;
          if (one.t < 0 || me.far > 16 || reduced) continue;
          Object.assign(one, { on: true, t: 0, a: next() * 6.28, r: 1 + next() * 3.4, s: 0.55 + next() * 1.15 });
        }
        const high = 0.7 + one.t * 0.95,
          r = one.r * clamp(one.t / 3),
          x = Math.cos(one.a + one.t * 0.25) * r,
          z = Math.sin(one.a + one.t * 0.25) * r;
        one.g.visible = true;
        one.g.position.set(x + Math.sin(clock * 2 + one.a) * 0.14, high, z);
        one.g.scale.setScalar(one.s * clamp(one.t * 2));
        const hit = high < 4.4 && Math.hypot(x - me.x, z - me.z) < 1.3;
        if (!hit && high < 7.5) continue;
        one.on = false;
        one.t = -0.6 - next() * 1.5;
        spark([x, high, z], 6, { colours: ['#ffffff', '#bff0ff', '#ffd0ec'], speed: 2.4, size: 0.7 });
        if (hit) on('pop');
      }
    };
  },
  // A big puddle with a duck on it.
  puddle({ k, bit, on, spark, any, reduced }) {
    bit((g) => {
      for (const [x, z, w, d] of [
        [0, 0, 5.6, 4.2],
        [1.7, 0.8, 3.4, 2.8],
        [-1.6, -0.6, 3.6, 3],
      ]) {
        k.egg(g, '#c9a877', [x, 0, z], [w + 0.6, 0.12, d + 0.6]);
        k.egg(g, '#63cdf2', [x, 0.05, z], [w, 0.12, d]);
      }
      k.egg(g, '#b9edff', [0.7, 0.11, 0.6], [1.5, 0.04, 0.5]);
    });
    const duck = any('duck', [0, 0, 0]);
    duck.scale.setScalar(0.72);
    const at = { x: -0.8, z: 0.2, turn: 0, hop: 0 };
    let wet = 0;
    return (dt, clock, me) => {
      wet -= dt;
      at.hop = Math.max(0, at.hop - dt);
      if (Math.hypot(me.x / 1.3, me.z) < 2.3 && me.fast > 1 && wet < 0) {
        wet = 0.34;
        on(at.hop ? 'splash' : 'squeak');
        at.hop = 0.9;
        spark([me.x, 0.3, me.z], 22, { colours: ['#ffffff', '#8fe0ff', '#63cdf2'], speed: 6.5, size: 1.5 });
      }
      at.turn += dt * (at.hop ? 9 : 0.5);
      duck.position.set(
        Math.cos(at.turn * 0.4) * 1.1,
        -0.12 + (reduced ? 0 : Math.sin(clock * 2) * 0.05 + Math.sin(at.hop * 3.5) * 1.1),
        Math.sin(at.turn * 0.4) * 0.8,
      );
      duck.rotation.y = -at.turn;
    };
  },
  // A plant full of popcorn.
  popcorn({ k, bit, on, spark, next, reduced }) {
    bit((g) => {
      k.hose(
        g,
        '#4aa653',
        [
          [0, 0, 0],
          [0.12, 0.8, 0],
          [0, 1.6, 0],
        ],
        [0.24, 0.17, 0.22],
        12,
        12,
      );
      for (const [x, z, a] of [
        [0.8, 0.2, 0.35],
        [-0.8, 0.1, -0.35],
        [0.1, 0.8, 0.1],
      ])
        k.egg(g, '#5fc168', [x, 0.5, z], [1.4, 0.2, 0.66], a);
    });
    const pod = bit(
      (g) => {
        k.turned(g, 'sp-pod', '#ff4f6d', [
          [0, 0],
          [0.6, 0.1],
          [0.92, 0.7],
          [0.98, 1.25],
          [0.9, 1.3],
        ]);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * 6.283;
          k.egg(g, '#ffffff', [Math.cos(a) * 0.86, 0.75, Math.sin(a) * 0.86], [0.24, 0.9, 0.24]);
        }
        for (let i = 0; i < 12; i += 1) {
          const a = i * 2.4,
            r = Math.sqrt(i / 12) * 0.82;
          k.egg(g, i % 3 ? '#fff8e1' : '#ffe9a8', [Math.cos(a) * r, 1.42 - r * 0.15, Math.sin(a) * r], [0.5, 0.46, 0.5]);
        }
      },
      [0, 1.55, 0],
    );
    const bits = Array.from({ length: 12 }, (_, i) => {
      const g = bit((m) => {
        k.egg(m, '#fff8e1', [0, 0.17, 0], [0.4, 0.36, 0.38]);
        k.egg(m, '#ffffff', [0.16, 0.24, 0.06], [0.28, 0.28, 0.28]);
        k.egg(m, '#ffe9a8', [-0.12, 0.2, 0.12], [0.24, 0.24, 0.24]);
      });
      g.visible = false;
      return { g, a: (i / 12) * 6.28, far: 1.8 + next() * 2.3 };
    });
    let t = -1,
      pops = 0;
    return (dt, clock, me) => {
      if (t < 0 && me.far < 5) {
        t = pops = 0;
        on('whirr');
      }
      if (t < 0) {
        pod.scale.setScalar(1 + (reduced ? 0 : Math.sin(clock * 2.4) * 0.02));
        return;
      }
      t += dt;
      const shake = t < 0.8 ? t / 0.8 : Math.max(0, 1 - (t - 0.8));
      pod.rotation.z = reduced ? 0 : Math.sin(clock * 38) * 0.09 * shake;
      pod.scale.set(1 + shake * 0.12, 1 - shake * 0.08, 1 + shake * 0.12);
      if (t > 0.8 + pops * 0.16 && pops < 6) {
        pops += 1;
        on('pop');
        spark([0, 3.2, 0], 9, { colours: ['#fffdf2', '#ffe9a8'], speed: 7, size: 1.9 });
      }
      bits.forEach(({ g, a, far }, i) => {
        const f = clamp((t - 0.8 - i * 0.07) / 0.9);
        g.visible = f > 0 && t < 14;
        g.position.set(Math.cos(a) * far * f, 3 * (1 - f) + Math.sin(f * Math.PI) * 2.4, Math.sin(a) * far * f);
        g.rotation.y = a + f * 5;
      });
      if (t > 14 && me.far > 8) t = -1;
    };
  },
  // Somebody has a picnic, and is glad to see him.
  visitor({ k, bit, any, on, spark, one, below, reduced }) {
    const cloth = RAINBOW[below(7)];
    bit((g) => {
      k.box(g, 4.2, 0.08, 3.2, '#ffffff', 0, 0.05, 0, 0.04);
      for (let x = 0; x < 5; x += 1)
        for (let z = 0; z < 4; z += 1) if ((x + z) % 2) k.pane(g, 0.8, 0.03, 0.76, cloth, (x - 2) * 0.82, 0.1, (z - 1.5) * 0.78);
      k.turned(g, 'sp-dish', '#fff3dc', [
        [0, 0.12],
        [0.5, 0.14],
        [0.66, 0.34],
        [0.6, 0.34],
        [0, 0.22],
      ]);
      for (const [x, z, c] of [
        [0.18, 0.12, '#ff4f6d'],
        [-0.2, 0.08, '#8bd15a'],
        [0, -0.2, '#ff9f3d'],
      ])
        k.ball(g, 0.2, c, x, 0.44, z);
    });
    const pair = [one(FRIENDS), one(['bear', 'cow', 'sheep', 'dino'])].map((id, i) => {
      const g = any(id, [i ? -1.35 : 1.35, 0.1, -0.5]);
      g.rotation.y = -Math.PI / 2;
      return g;
    });
    let glad = 0,
      met = false;
    return (dt, clock, me) => {
      const near = me.far < 6;
      if (near && !met) {
        glad = 2.6;
        on('welcome');
        spark([0, 3, 0], 16, { colours: ['#ff5d8f', '#ff9fc0', '#ffd23c'], speed: 3.5, fall: 1, life: 1.4, size: 1.3 });
      }
      met = near || (met && me.far < 12);
      glad = Math.max(0, glad - dt);
      pair.forEach((g, i) => {
        g.position.y = 0.1 + (reduced || !glad ? 0 : Math.abs(Math.sin(clock * 7 + i * 1.4)) * 0.9 * Math.min(1, glad));
        if (me.far > 14) return;
        // They look at him.
        let d = Math.atan2(-(me.z - g.position.z), me.x - g.position.x) - g.rotation.y;
        d -= Math.round(d / 6.2832) * 6.2832;
        g.rotation.y += d * Math.min(1, dt * 4);
      });
    };
  },
  // A present with something in it.
  present({ k, bit, any, on, spark, one, below, reduced }) {
    const at = below(7),
      [paper, band] = [RAINBOW[at], RAINBOW[(at + 3) % 7]];
    bit((g) => {
      k.box(g, 2.1, 1.5, 2.1, paper, 0, 0.75, 0, 0.14);
      k.box(g, 0.42, 1.52, 2.14, band, 0, 0.76, 0, 0.05);
      k.box(g, 2.14, 1.52, 0.42, band, 0, 0.76, 0, 0.05);
    });
    const lid = bit((g) => {
        k.box(g, 2.34, 0.42, 2.34, paper, 0, 0, 0, 0.14);
        k.box(g, 0.44, 0.45, 2.38, band, 0, 0.01, 0, 0.05);
        k.box(g, 2.38, 0.45, 0.44, band, 0, 0.01, 0, 0.05);
        for (const s of [-1, 1]) k.egg(g, band, [s * 0.42, 0.45, 0], [0.9, 0.46, 0.34], s * 0.5);
        k.ball(g, 0.2, band, 0, 0.36, 0);
      }),
      toy = any(one(GIFTS));
    let t = -1;
    return (dt, clock, me) => {
      if (t < 0 && me.far < 4) {
        t = 0;
        on('confetti');
        spark([0, 1.8, 0], 44, { colours: RAINBOW, speed: 9 });
      }
      if (t >= 0) t += dt;
      const open = clamp(t / 0.5);
      toy.visible = t > 0;
      if (t > 0) {
        toy.position.y = 0.4 + springy(clamp(t / 0.9)) * 1.9 + (reduced ? 0 : Math.sin(clock * 2.2) * 0.12);
        toy.rotation.y = clock * 1.6;
        toy.scale.setScalar(0.4 + springy(clamp(t / 0.9)) * 1.1);
      }
      lid.position.set(open * 2, 1.66 + Math.sin(open * Math.PI) * 2.2 - open * 1.3, 0);
      lid.rotation.z = -open * 0.35 + (t < 0 && !reduced && me.far < 12 ? Math.sin(clock * 16) * 0.05 : 0);
    };
  },
  // A rocket for fireworks.
  rocket({ k, bit, on, spark, below, reduced }) {
    const colour = RAINBOW[below(7)];
    bit((g) => {
      k.drum(g, 0.9, 1.05, 0.3, '#8d86a8', 0, 0.15, 0, 28);
      k.drum(g, 0.1, 0.1, 2.2, '#c98a4b', -0.62, 1.2, 0, 12);
    });
    const g = bit((m) => {
      k.drum(m, 0.42, 0.42, 1.5, '#ffffff', 0, 1.25, 0, 28);
      k.drum(m, 0.44, 0.44, 0.3, colour, 0, 1.05, 0, 28);
      k.drum(m, 0.44, 0.44, 0.16, '#ffd23c', 0, 1.6, 0, 28);
      k.cone(m, 0.52, 0.85, colour, 0, 2.4, 0, 28);
      for (const s of [-1, 1]) k.egg(m, colour, [s * 0.5, 0.65, 0], [0.5, 0.8, 0.12], s * 0.35);
    });
    let t = -1,
      up = false;
    return (dt, clock, me) => {
      if (t < 0 && me.far < 5) {
        t = 0;
        up = false;
        on('launch');
      }
      if (t < 0) return;
      t += dt;
      const high = Math.max(0, t - 0.5) ** 2 * 9,
        top = 9.5;
      if (!up) {
        g.position.set(0, Math.min(top, high), 0);
        g.rotation.z = reduced ? 0 : Math.sin(clock * 40) * 0.03;
        if (t > 0.3)
          spark([0, g.position.y + 0.3, 0], 2, { colours: ['#ffd23c', '#ff9f3d', '#ffffff'], speed: 1.6, fall: 5, size: 0.75 });
        if (high < top) return;
        up = true;
        g.visible = false;
        on('boom');
        spark([0, top + 1, 0], 90, {
          colours: [colour, '#ffffff', '#ffd23c'],
          speed: 12,
          up: 0.9,
          fall: 4,
          life: 1.7,
          size: 1.2,
        });
      }
      if (t < 9 || me.far < 7) return;
      // A new one.
      g.visible = true;
      g.position.y = 0;
      g.rotation.z = 0;
      t = -1;
    };
  },
  // Four holes, and somebody who looks out of a different one each time.
  peek({ k, bit, any, on, one, below }) {
    const holes = [
      [-1.9, -0.9],
      [1.9, -0.9],
      [-1.2, 1.5],
      [1.6, 1.4],
    ];
    for (const at of holes)
      bit(
        (g) => {
          k.egg(g, '#9a6b41', [0, 0.02, 0], [2.3, 0.56, 2.1]);
          k.egg(g, '#3a261a', [0, 0.17, 0], [1.5, 0.34, 1.35]);
        },
        [at[0], 0, at[1]],
      );
    const who = new Group(),
      g = any(one(['mouse', 'bunny', 'frog', 'fox', 'chick'])),
      at = { hole: 0, t: 0, up: 0, want: 1 };
    g.parent.add(who);
    who.add(g);
    g.rotation.y = -Math.PI / 2;
    return (dt, clock, me) => {
      const [x, z] = holes[at.hole],
        close = Math.hypot(me.x - x, me.z - z) < 2.5;
      at.t += dt;
      if (at.want && (close || at.t > 3.4)) {
        at.want = 0;
        at.t = 0;
        if (close) on('squeak');
      }
      at.up += (at.want - at.up) * Math.min(1, dt * (at.want ? 9 : 15));
      if (!at.want && at.t > 0.45) {
        at.hole = (at.hole + 1 + below(3)) % 4;
        at.want = 1;
        at.t = 0;
        if (me.far < 8) on('pop');
      }
      who.position.set(x, -1.9 + at.up * 2, z);
      who.visible = at.up > 0.04;
    };
  },
};
