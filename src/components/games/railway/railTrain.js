import { Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { behind } from './railMap.js';
import { ENGINES, WAGONS, buildVehicle } from './trainModels.js';

// Which vehicles make up a train. A fast train, a metro and a sky train are one long thing: they bring their own carriages.
export function makeUp({ kind, cars }) {
  const { tail, own } = ENGINES[kind];
  return [kind, ...(tail ? [tail] : []), ...(own ? [own, own, own] : cars)];
}
export const longOf = (train) => makeUp(train).reduce((sum, id) => sum + (ENGINES[id] ?? WAGONS[id]).long, 0);

const PUFFS = 26;
// His train on the line: every vehicle stands on the rails by itself, so that the train bends round a corner.
export function makeTrain(stage) {
  const { k, solid, glow, scene, own, reduced } = stage,
    root = new Group(),
    ball = own(new SphereGeometry(1, 12, 9)),
    smoke = Array.from({ length: PUFFS }, () => {
      const m = new Mesh(
        ball,
        own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })),
      );
      m.visible = false;
      scene.add(m);
      return { m, t: 9, life: 1, v: new Vector3(), size: 1 };
    }),
    a = {},
    b = {};
  let units = [],
    long = 0,
    kind = null,
    turned = 0,
    since = 0,
    nextPuff = 0;
  scene.add(root);
  const drop = () => {
    units.forEach(({ g }) => {
      unbake(g);
      g.removeFromParent();
    });
    units = [];
  };
  function set(train) {
    drop();
    kind = train.kind;
    long = 0;
    makeUp(train).forEach((id) => {
      const one = ENGINES[id] ?? WAGONS[id],
        g = bake(buildVehicle(k, id, train.colour), solid, glow);
      root.add(g);
      g.rotation.order = 'YXZ';
      units.push({ id, g, long: one.long, mid: long + one.long / 2 });
      long += one.long;
    });
  }
  // One cloud from the chimney.
  function puff(strong = 1) {
    const engine = units[0]?.g,
      from = engine?.userData.puff;
    if (!from) return;
    const one = smoke[nextPuff];
    nextPuff = (nextPuff + 1) % PUFFS;
    one.t = 0;
    one.life = kind === 'steam' ? 2.1 : 1;
    one.size = (kind === 'steam' ? 0.78 : 0.36) * strong;
    one.m.material.color.set(kind === 'steam' ? '#ffffff' : '#c9ced9');
    one.m.position.set(...from);
    engine.updateMatrixWorld();
    one.m.position.applyMatrix4(engine.matrixWorld);
    one.v.set((Math.random() - 0.5) * 0.5, 2.4 * strong, (Math.random() - 0.5) * 0.5);
  }
  return {
    set,
    puff,
    long: () => long,
    kind: () => kind,
    units: () => units,
    // Where somebody can get in: the door of the last vehicle, or the engine itself.
    door: () => units[Math.min(units.length - 1, 2)]?.g.position.clone() ?? null,
    // `onChuff`: a steam engine breathes twice for each turn of its wheels.
    tick(dt, clock, way, speed, onChuff) {
      turned += (speed * dt) / 0.62;
      since += speed * dt;
      const beat = kind === 'steam' ? 1.95 : 5;
      if (since > beat) {
        since %= beat;
        puff();
        onChuff?.();
      }
      units.forEach(({ g, mid, long: size }) => {
        behind(way, mid - size * 0.3, 0, 0, a);
        behind(way, mid + size * 0.3, 0, 0, b);
        const flat = Math.hypot(a.x - b.x, a.z - b.z) || 1;
        g.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        // The sky train floats: a little up and down, never a bump.
        if (kind === 'maglev') g.position.y += 0.12 + (reduced ? 0 : Math.sin(clock * 2.2 + mid) * 0.03);
        g.rotation.y = Math.atan2(b.z - a.z, a.x - b.x);
        g.rotation.z = Math.atan2(a.y - b.y, flat);
        g.userData.wheels?.forEach((part) => {
          const { roll, rod, fan } = part.userData;
          if (roll) part.rotation.z = -(turned * 0.62) / roll;
          if (fan) part.rotation.y = clock * (3 + speed * 1.4);
          if (rod) {
            const q = -turned + (rod > 0 ? 0 : Math.PI / 2);
            part.position.set(-0.05 + Math.cos(q) * 0.36, 0.62 + Math.sin(q) * 0.36, rod * 0.92);
          }
        });
      });
      smoke.forEach((one) => {
        one.t += dt;
        const left = 1 - one.t / one.life;
        one.m.visible = left > 0;
        if (left <= 0) return;
        one.v.multiplyScalar(1 - dt * 0.7);
        one.m.position.addScaledVector(one.v, dt);
        one.m.scale.setScalar(one.size * (0.4 + (1 - left) * 1.5));
        one.m.material.opacity = Math.min(1, left * 1.7) * 0.86;
      });
    },
    dispose: drop,
  };
}
