import { Group, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { RAINBOW, springy } from './surpriseParts.js';

const TAU = Math.PI * 2,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Toys that roll, ring, fall over and stand up again. Each one gives back what it does from moment to moment.
// `me`: where he is, seen from the toy, how far away, and how fast.
export const rollers = {
  // A great beach ball. He runs into it, and off it goes.
  ball({ k, bit, on, one, reduced }) {
    const R = 1.5,
      spin = new Group(),
      first = one([0, 1, 2, 3]),
      turn = new Quaternion(),
      axis = new Vector3(),
      go = { x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0, quiet: 0 };
    bit(
      (g) => {
        for (let i = 0; i < 6; i += 1)
          k.put(
            g,
            k.shape(`sp-slice${i}`, () => new SphereGeometry(R, 10, 26, (i * TAU) / 6, TAU / 6)),
            i % 2 ? '#ffffff' : RAINBOW[(first + i) % 7],
            0,
            0,
            0,
          );
        for (const s of [-1, 1]) k.egg(g, '#ffffff', [0, s * R * 0.955, 0], [0.9, 0.18, 0.9]);
      },
      [0, 0, 0],
      spin,
    );
    const g = bit(() => {});
    g.add(spin);
    return (dt, clock, me) => {
      const dx = go.x - me.x,
        dz = go.z - me.z,
        far = Math.hypot(dx, dz) || 1;
      go.quiet -= dt;
      if (far < R + 1.3 && go.quiet < 0) {
        const push = 7 + me.fast * 0.9;
        [go.vx, go.vz, go.vy, go.quiet] = [(dx / far) * push, (dz / far) * push, 4.6, 0.5];
        on('boing');
      }
      // Not too far away: it turns round and comes back.
      if (Math.hypot(go.x, go.z) > 11 && go.x * go.vx + go.z * go.vz > 0) [go.vx, go.vz] = [-go.vx * 0.8, -go.vz * 0.8];
      const slow = Math.exp(-dt * 0.75);
      go.vx *= slow;
      go.vz *= slow;
      go.vy -= 15 * dt;
      go.y += go.vy * dt;
      if (go.y < 0) [go.y, go.vy] = [0, go.vy < -1.5 ? -go.vy * 0.55 : 0];
      go.x += go.vx * dt;
      go.z += go.vz * dt;
      g.position.set(go.x, R + (reduced ? 0 : go.y), go.z);
      const fast = Math.hypot(go.vx, go.vz);
      if (fast > 0.02) {
        axis.set(go.vz / fast, 0, -go.vx / fast);
        spin.quaternion.premultiply(turn.setFromAxisAngle(axis, (fast * dt) / R));
      }
    };
  },
  // Stones that ring when he walks over them.
  stones({ k, bit, on, spark, below }) {
    const bend = below(2) ? 1 : -1;
    const all = RAINBOW.map((colour, i) => {
      const x = (i - 3) * 1.95,
        z = bend * ((i - 3) ** 2 * 0.16 - 0.7);
      return {
        x,
        z,
        i,
        down: 0,
        over: false,
        g: bit(
          (g) => {
            k.drum(g, 0.86, 0.94, 0.3, '#ffffff', 0, 0.15, 0, 28);
            k.drum(g, 0.72, 0.8, 0.24, colour, 0, 0.3, 0, 28);
            k.egg(g, colour, [0, 0.42, 0], [1.44, 0.22, 1.44]);
          },
          [x, 0, z],
        ),
      };
    });
    return (dt, clock, me) => {
      for (const one of all) {
        const over = Math.hypot(me.x - one.x, me.z - one.z) < 1.25;
        if (over && !one.over) {
          on(`bell${one.i}`);
          spark([one.x, 0.7, one.z], 7, { colours: [RAINBOW[one.i], '#ffffff'], speed: 3.4, size: 0.9 });
        }
        one.over = over;
        one.down += ((over ? 1 : 0) - one.down) * Math.min(1, dt * 14);
        one.g.position.y = -one.down * 0.22;
      }
    };
  },
  // A long row of dominoes. One falls, and they all fall.
  dominoes({ k, bit, on, below }) {
    const N = 10,
      first = below(7),
      all = Array.from({ length: N }, (_, i) => ({
        x: (i - (N - 1) / 2) * 1.2,
        lean: 0,
        g: bit(
          (g) => {
            k.box(g, 0.34, 2.5, 1.5, RAINBOW[(first + i) % 7], 0, 1.25, 0, 0.14);
            for (const [y, z] of [
              [1.75, -0.35],
              [1.75, 0.35],
              [0.75, i % 2 ? 0 : 0.35],
            ])
              k.egg(g, '#ffffff', [0, y, z], [0.38, 0.3, 0.3]);
          },
          [(i - (N - 1) / 2) * 1.2, 0, 0],
        ),
      }));
    let t = -1,
      from = 0,
      way = 1,
      told = 0;
    return (dt, clock, me) => {
      if (t < 0) {
        const near = Math.abs(me.z) < 2 ? all.findIndex((one) => Math.abs(one.x - me.x) < 1.5) : -1;
        if (near < 0) return;
        from = near;
        way = near < N / 2 ? 1 : -1;
        t = told = 0;
      }
      t += dt;
      let down = 0;
      all.forEach((one, i) => {
        const late = (i - from) * way;
        const a = late < 0 ? 0 : clamp((t - late * 0.15) / 0.34) ** 2;
        // Up again, one after the other, when he has gone.
        const up = clamp((t - 6 - i * 0.12) / 0.5);
        if (a > 0.5) down += 1;
        // The last one has nothing to lie on.
        const last = i === (way > 0 ? N - 1 : 0);
        one.g.rotation.z = -way * a * (1 - springy(up)) * (last ? 1.5 : 1.02);
      });
      if (down > told && t < 5) on(down === N - (way > 0 ? from : N - 1 - from) ? 'combo' : 'clack');
      told = Math.max(told, down);
      if (t > 9 && me.far > 8) t = -1;
    };
  },
  // Ten skittles. He is the ball.
  skittles({ k, bit, on, spark }) {
    const all = [];
    for (let row = 0; row < 4; row += 1)
      for (let i = 0; i <= row; i += 1) {
        const [x, z] = [(i - row / 2) * 1.25, 1.6 - row * 1.1];
        all.push({
          x,
          z,
          t: -1,
          way: 0,
          g: bit(
            (g) =>
              k.turned(g, 'sp-pin', '#fffdf6', [
                [0, 0],
                [0.3, 0.02],
                [0.46, 0.6],
                [0.4, 1.05],
                [0.19, 1.5],
                [0.27, 1.85],
                [0.2, 2.1],
                [0, 2.18],
              ]) &&
              [1.38, 1.56].forEach((y) => {
                const r = k.hoop(g, 0.21, 0.045, '#ff4f6d', 0, y, 0);
                r.rotation.x = Math.PI / 2;
              }),
            [x, 0, z],
          ),
        });
      }
    let party = 0;
    return (dt, clock, me) => {
      let down = 0;
      for (const one of all) {
        if (one.t < 0) {
          const dx = one.x - me.x,
            dz = one.z - me.z;
          // One that falls takes its neighbour with it.
          const hit =
            Math.hypot(dx, dz) < 1.65 || all.some((b) => b.t > 0.12 && b.t < 0.3 && Math.hypot(b.x - one.x, b.z - one.z) < 1.3);
          if (!hit || party) continue;
          one.t = 0;
          one.way = Math.atan2(dx, dz);
          on('clack');
        }
        down += 1;
        one.t += dt;
        const t = Math.min(1, one.t / 0.6),
          out = t * 1.7;
        one.g.position.set(
          one.x + Math.sin(one.way) * out,
          Math.sin(t * Math.PI) * 1.1 + t * 0.3,
          one.z + Math.cos(one.way) * out,
        );
        one.g.rotation.set(Math.cos(one.way) * t * 1.5, 0, -Math.sin(one.way) * t * 1.5);
      }
      if (down === all.length && !party) {
        party = 1;
        on('combo');
        spark([0, 2, 0], 40, { speed: 8, colours: RAINBOW });
      }
      if (down && me.far > 9) {
        party = 0;
        for (const one of all) {
          one.t = -1;
          one.g.position.set(one.x, 0, one.z);
          one.g.rotation.set(0, 0, 0);
        }
      }
    };
  },
  // A rainbow ring to ride through.
  hoop({ k, bit, on, spark, one, road, reduced }) {
    const R = 3.9,
      turn = road ? 0 : one([0, 0.5, -0.5, 1.2]),
      g = bit(
        (m) => {
          for (let i = 0; i < 14; i += 1) {
            const part = k.put(
              m,
              k.shape('sp-hoop', () => new TorusGeometry(R, 0.34, 18, 7, TAU / 14)),
              RAINBOW[i % 7],
              0,
              0,
              0,
            );
            part.rotation.z = (i * TAU) / 14;
          }
        },
        [0, R * 0.72, 0],
      );
    g.rotation.y = turn;
    const feet = bit((m) => {
      for (const s of [-1, 1]) k.egg(m, '#ffffff', [s * R * 0.72, 0.15, 0], [1.9, 0.9, 1.7]);
    });
    feet.rotation.y = turn;
    let side = 0,
      glad = 0;
    return (dt, clock, me) => {
      const now = Math.sign(me.x * Math.sin(turn) + me.z * Math.cos(turn)) || 1,
        across = Math.abs(me.x * Math.cos(turn) - me.z * Math.sin(turn));
      if (side && now !== side && across < R * 0.75 && me.far < R) {
        glad = 1;
        on('whee');
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * TAU;
          const x = Math.cos(a) * R;
          spark([x * Math.cos(turn), Math.max(0.2, R * 0.72 + Math.sin(a) * R), -x * Math.sin(turn)], 4, {
            colours: ['#ffd23c', '#ffffff', RAINBOW[i % 7]],
            speed: 4,
            fall: 3,
          });
        }
      }
      side = now;
      glad = Math.max(0, glad - dt * 0.8);
      const much = reduced ? 0 : Math.sin(glad * 22) * glad * 0.07;
      g.scale.set(1 + much, 1 - much, 1);
    };
  },
  // Windmills on sticks. The nearer he is, the faster they turn.
  pinwheels({ k, bit, on, next, below }) {
    const first = below(7),
      all = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU + next() * 0.5,
          r = i ? 2.1 + next() * 1.6 : 0,
          high = 1.7 + next() * 1.5,
          [x, z] = [Math.cos(a) * r, Math.sin(a) * r],
          colour = RAINBOW[(first + i) % 7];
        bit((g) => k.drum(g, 0.07, 0.09, high, '#ffffff', 0, high / 2, 0, 12), [x, 0, z]);
        const g = bit(
          (m) => {
            for (let j = 0; j < 4; j += 1) {
              const b = (j / 4) * TAU;
              k.egg(m, j % 2 ? '#ffffff' : colour, [Math.cos(b) * 0.5, Math.sin(b) * 0.5, 0.05], [0.95, 0.46, 0.13], b + 0.5);
            }
            k.ball(m, 0.15, '#ffd23c', 0, 0, 0.14);
          },
          [x, high, z + 0.12],
        );
        return { g, x, z, fast: 0.4 };
      });
    let quiet = 0;
    return (dt, clock, me) => {
      quiet -= dt;
      if (me.far < 4.5 && me.fast > 2 && quiet < 0) {
        quiet = 1.6;
        on('whirr');
      }
      for (const one of all) {
        const near = clamp(1 - Math.hypot(me.x - one.x, me.z - one.z) / 7);
        one.fast += (0.5 + near * 15 - one.fast) * Math.min(1, dt * (near ? 3 : 0.7));
        one.g.rotation.z -= one.fast * dt;
      }
    };
  },
};
