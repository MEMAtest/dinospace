import { Color, Group, LatheGeometry, Mesh, MeshBasicMaterial, Sprite, SpriteMaterial, Vector2 } from 'three';
import { FIRES } from './rocketBuild.js';
import { softRound } from './spaceArt.js';

// One tongue of fire: round where it leaves the engine, then full, then a thin end.
const tongue = (r, h) =>
  new LatheGeometry(
    [
      [0, 0],
      [0.62, 0],
      [0.9, 0.12],
      [1, 0.28],
      [0.84, 0.5],
      [0.5, 0.74],
      [0.2, 0.92],
      [0, 1],
    ].map(([x, y]) => new Vector2(x * r, -y * h)),
    24,
  );

// The fire of the engines. The bright middle is drawn on top, so that all three colours show.
export function makeFire(own) {
  const flame = new Group(),
    shapes = [
      [0.6, 2.9],
      [0.42, 2.1],
      [0.22, 1.2],
    ].map(([r, h]) => own(tongue(r, h))),
    paints = new Map(),
    glow = own(softRound());
  const paint = (c) => {
    if (!paints.has(c))
      paints.set(c, own(new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.94, depthWrite: false })));
    return paints.get(c);
  };
  const halo = own(new SpriteMaterial({ map: glow, color: '#ffa53c', transparent: true, opacity: 0.55, depthWrite: false }));
  return {
    flame,
    // Fire for this engine, and small fires for two boosters `side` away from the middle.
    light(engine, side) {
      flame.clear();
      const { at, colours } = FIRES[engine] ?? FIRES.one,
        all = side ? [...at, [-side, 0, 0.5, 0.25], [side, 0, 0.5, 0.25]] : at;
      for (const [x, z, w, up = 0] of all) {
        const shine = new Sprite(halo);
        shine.position.set(x, up - 1, z - 0.4);
        shine.scale.set(3.4 * w, 4.6, 1);
        shine.renderOrder = 1;
        flame.add(shine);
        colours.forEach((c, i) => {
          const f = new Mesh(shapes[i], paint(c));
          f.scale.set(w, 1, w);
          f.position.set(x, up, z);
          f.renderOrder = 2 + i;
          flame.add(f);
        });
      }
    },
  };
}

// Big soft clouds that roll away from under the rocket.
export function makeSmoke(scene, own, reduced) {
  const N = 46,
    map = own(softRound(0.2)),
    tint = new Color(),
    puffs = Array.from({ length: N }, () => {
      const one = new Sprite(own(new SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })));
      one.visible = false;
      scene.add(one);
      return { one, t: 9, life: 1, vx: 0, vy: 0, vz: 0, size: 1, low: 0 };
    });
  let next = 0,
    owed = 0;
  return {
    // `many` puffs a second, round the middle of the ground.
    puff(many, dt, colours, { y = 0.1, strong = 1 } = {}) {
      owed = Math.min(20, owed + many * dt * (reduced ? 0.3 : 1));
      for (; owed >= 1; owed -= 1) {
        const p = puffs[next],
          a = Math.random() * Math.PI * 2,
          fast = (1.6 + Math.random() * 2.6) * strong;
        next = (next + 1) % N;
        Object.assign(p, { t: 0, life: 1.1 + Math.random() * 0.9, size: (1.3 + Math.random() * 1.3) * strong, low: y });
        Object.assign(p, { vx: Math.cos(a) * fast, vy: 0.5 + Math.random() * 0.7, vz: Math.sin(a) * fast * 0.8 });
        p.one.position.set(Math.cos(a) * 0.6, y, Math.sin(a) * 0.6);
        p.one.material.color.copy(tint.set(colours[next % colours.length]));
        p.one.material.rotation = a;
        p.one.visible = true;
      }
    },
    tick(dt) {
      for (const p of puffs) {
        if (!p.one.visible) continue;
        p.t += dt;
        const k = p.t / p.life;
        if (k >= 1) {
          p.one.visible = false;
          continue;
        }
        const slow = Math.exp(-dt * 1.4);
        p.vx *= slow;
        p.vz *= slow;
        p.one.position.x += p.vx * dt;
        p.one.position.y += p.vy * dt;
        p.one.position.z += p.vz * dt;
        const big = p.size * (0.5 + k * 1.7);
        p.one.scale.setScalar(big);
        // It never sinks into the ground: that would be a hard line.
        p.one.position.y = Math.max(p.one.position.y, p.low + big * 0.4);
        p.one.material.opacity = Math.min(1, k * 7) * (1 - k) * 0.95;
      }
    },
    clear: () => puffs.forEach((p) => (p.one.visible = false)),
  };
}
export const STEAM = ['#ffffff', '#fff1dc', '#ffd9b0', '#e9e4ff'];
