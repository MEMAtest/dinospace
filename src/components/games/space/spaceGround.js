import {
  BufferAttribute,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { CAMP } from './camp/campPlan.js';
import { FITS, LOOK, UP } from './spaceModels.js';
import { clamp, odd } from './spaceTools.js';

// How high the ground is at any spot: nearly flat round the rocket, hills far out.
const wave = (x, z) => Math.sin(x * 0.31 + 1.7) * Math.cos(z * 0.27) + Math.sin(x * 0.11 - z * 0.17) * 1.2;
export const tall0 = (x, z) => {
  const r = Math.hypot(x, z),
    out = Math.max(0, r - 23);
  return (
    wave(x, z) * 0.1 * Math.min(1, Math.max(0, r - 4) / 5) +
    Math.min(13, out * 0.28) * (0.62 + 0.38 * Math.sin(Math.atan2(z, x) * 5 + 1)) +
    (out > 0 ? wave(x * 1.7, z * 1.7) * Math.min(1.5, out * 0.08) : 0)
  );
};

// The place he lands on, the things standing there, and the job to do.
export function makeGround({ S, scene, camera, reduced, light, on, go, walk, hand, tools, sky, ship }) {
  const { low, own, solid, glow, prop, star, gold, tint, v4, burst } = tools,
    { globe } = sky,
    { rocket } = ship;
  const land = new Group();
  scene.add(land);
  let hillsOf = null;
  function clearLand() {
    land.traverse((m) => {
      if (m.userData.own) {
        m.geometry.dispose();
        m.material.dispose();
      }
    });
    if (hillsOf) unbake(hillsOf);
    land.clear();
    S.things = [];
    S.machine = null;
    hillsOf = null;
    S.skyThing = null;
  }
  const beamMat = own(
      new MeshBasicMaterial({ color: '#ffc21a', transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false }),
    ),
    beam = own(new CylinderGeometry(0.7, 0.9, 7, 20, 1, true));
  function dress(p) {
    clearLand();
    S.place = p.id;
    S.plan = p;
    const c = LOOK[p.id],
      shape = new PlaneGeometry(170, 170, light ? 64 : 96, light ? 64 : 96);
    shape.rotateX(-Math.PI / 2);
    const at = shape.attributes.position,
      colours = new Float32Array(at.count * 3),
      a = new Color(c.soil),
      b = new Color(c.dark);
    for (let i = 0; i < at.count; i += 1) {
      const x = at.getX(i),
        z = at.getZ(i);
      at.setY(i, tall0(x, z));
      tint
        .copy(a)
        .lerp(
          b,
          clamp(0.28 + wave(x * 2.1, z * 2.1) * 0.17 + (odd(i) - 0.5) * 0.16 + Math.max(0, Math.hypot(x, z) - 26) * 0.012, 0, 1),
        );
      tint.toArray(colours, i * 3);
    }
    shape.setAttribute('color', new BufferAttribute(colours, 3));
    shape.computeVertexNormals();
    const floor = new Mesh(shape, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    floor.receiveShadow = true;
    floor.userData.own = true;
    land.add(floor);
    const used = [[0, 0], ...p.finds.map((f) => f.at), ...p.items.map((i) => i.at), ...(p.machineAt ? [p.machineAt] : [])],
      wild = new Group();
    for (let i = 0; i < 70; i += 1) {
      const g = i * 2.39996,
        r = 5 + odd(i) * 36,
        x = Math.cos(g) * r,
        z = Math.sin(g) * r;
      if (used.some(([u, v]) => Math.hypot(u - x, v - z) < 2.6)) continue;
      // Nothing stands on the place of the aliens, nor between it and the camera.
      if (p.camp && Math.hypot(CAMP[0] - x, Math.max(0, CAMP[1] - z)) < 9.5) continue;
      const s = 0.16 + odd(i + 3) ** 2 * (r > 20 ? 1.9 : 0.6),
        m = low.ball(wild, s, i % 3 ? c.rock : c.dark, x, tall0(x, z) + s * 0.3, z);
      m.scale.set(1.2, 0.8, 1);
      m.rotation.y = i;
    }
    hillsOf = bake(wild, solid, glow);
    land.add(hillsOf);
    if (c.up) {
      const [id, size, x, y, z] = c.up;
      S.skyThing = globe(id === 'star' ? 'star' : id);
      S.skyThing.position.set(x, y, z);
      S.skyThing.scale.setScalar(size);
      land.add(S.skyThing);
    }
    const add = (type, id, [x, z], extra) => {
      const g = prop(id),
        y = tall0(x, z);
      g.position.set(x, y, z);
      if (id === 'scope') g.rotation.y = c.up ? Math.atan2(c.up[2] - x, c.up[4] - z) + Math.PI : 0;
      else if (type !== 'item') g.rotation.y = Math.atan2(-x, -z);
      land.add(g);
      const one = { type, id, g, x, y, z, on: true, near: false, t: 0, ...extra };
      S.things.push(one);
      return one;
    };
    p.finds.forEach(({ kind, at: spot }) => {
      const one = add('find', UP.has(kind) ? 'scope' : kind, spot, { kind }),
        m = new Mesh(star, gold);
      m.scale.setScalar(0.42 / star.boundingSphere.radius);
      m.position.set(one.x, one.y + (kind === 'cliff' ? 5.5 : 3.4), one.z);
      land.add(m);
      one.mark = m;
    });
    p.items.forEach(({ i, at: spot }) => {
      const one = add('item', p.part, spot, { i }),
        m = new Mesh(beam, beamMat);
      m.position.set(one.x, one.y + 3.4, one.z);
      land.add(m);
      one.mark = m;
      if (p.job === 'drill') {
        one.bit = prop('bit');
        one.bit.position.set(one.x, one.y, one.z);
        land.add(one.bit);
        one.deep = 0;
      }
    });
    if (p.machineAt) {
      S.machine = add('machine', p.machine, p.machineAt, { on: false, parts: [], run: 0 });
      const m = new Mesh(beam, beamMat);
      m.position.set(S.machine.x, S.machine.y + 3.4, S.machine.z);
      m.visible = false;
      land.add(m);
      S.machine.mark = m;
    }
    S.things.push({ type: 'rocket', id: 'rocket', g: rocket, x: 0, y: 0, z: 0, on: false, near: true, t: 0, mark: null });
    S.lamps = p.id === 'uranus' ? 0 : 3;
  }

  // ---- every frame: things that spin, bob, float away or gush
  function props(dt) {
    beamMat.opacity = 0.24 + (reduced ? 0 : Math.sin(S.clock * 3) * 0.08);
    for (const t of S.things) {
      t.t += dt;
      if (t.mark && t.type === 'find') {
        t.mark.rotation.y += dt * 1.6;
        t.mark.visible = t.on;
      } else if (t.mark) t.mark.visible = t.on && Math.hypot(camera.position.x - t.x, camera.position.z - t.z) > 6.5;
      if (t.type === 'item' && t.on && ['gather', 'fix'].includes(S.plan.job)) {
        t.g.position.y = t.y + 0.25 + (reduced ? 0 : Math.sin(S.clock * 2.4 + t.x) * 0.16);
        t.g.rotation.y += dt * 0.8;
      }
      if (t.fly) {
        t.g.position.y += dt * t.fly;
        t.g.position.x += dt * 0.5;
        if (t.g.position.y > 60) t.g.visible = false;
      }
      if (t.kind === 'fountain' && !reduced && Math.random() < dt * 22)
        burst(v4.set(t.x, t.y + 0.8, t.z), 1, {
          colours: ['#ffffff', '#cfefff', '#8fdcff'],
          speed: 9,
          up: 1.6,
          fall: 5,
          life: 2.2,
          size: 1.6,
        });
      if (t.kind === 'dust' && !reduced) {
        t.g.rotation.y += dt * 5;
      }
      if (t.water && Math.random() < dt * 40)
        burst(v4.set(t.x, t.y + 0.4, t.z), 1, {
          colours: ['#4fc3ee', '#8fdcff', '#ffffff'],
          speed: 5,
          up: 2,
          fall: 7,
          life: 1.5,
          size: 1,
        });
    }
    if (S.machine?.run > 0) {
      S.machine.run += dt;
      if (S.plan.machine === 'rover') {
        const a = Math.min(S.machine.run, 60) * 0.5,
          x = S.machine.x + Math.sin(a) * 2.2,
          z = S.machine.z + (1 - Math.cos(a)) * 2.2;
        S.machine.g.position.set(x, tall0(x, z), z);
        S.machine.g.rotation.y = -a;
      } else if (S.plan.machine === 'station')
        S.machine.parts.forEach((p) => {
          p.rotation.y += dt * 9;
        });
      else S.machine.g.position.y = S.machine.y + (S.machine.run < 4 && !reduced ? Math.abs(Math.sin(S.clock * 6)) * 0.4 : 0);
    }
    if (S.skyThing) S.skyThing.children[0].rotation.y += dt * 0.04;
  }

  function drill(dt) {
    const one = S.things.find((t) => t.bit);
    if (!one || one.deep >= 1 || S.mode !== 'drill') return;
    if (go.held) {
      one.deep = Math.min(1, one.deep + dt / 3.4);
      one.bit.rotation.y += dt * 16;
      one.bit.position.y = one.y - one.deep * 1.3;
      S.shake = Math.max(S.shake, 0.16);
      if (Math.random() < dt * 24)
        burst(v4.set(one.x, one.y + 0.2, one.z), 2, { colours: ['#ffffff', '#cfe4f4'], speed: 4, life: 0.6 });
      on('drilling', one.deep);
      if (one.deep >= 1) {
        one.water = true;
        one.on = false;
        S.mode = 'walk';
        burst(v4.set(one.x, one.y + 0.6, one.z), 50, {
          colours: ['#4fc3ee', '#8fdcff', '#ffffff'],
          speed: 8,
          up: 1.9,
          life: 1.5,
          size: 1.2,
        });
        on('water');
      }
    }
  }

  // ---- the job: picking up, carrying, fixing, lighting and finding
  function take(i) {
    const one = S.things.find((t) => t.type === 'item' && t.i === i);
    if (!one?.on) return false;
    one.on = false;
    burst(v4.set(one.x, one.y + 1, one.z), 20, { speed: 5 });
    if (S.plan.part === 'balloon') one.fly = 3.4;
    else one.g.visible = false;
    return true;
  }
  function carry(i) {
    const one = S.things.find((t) => t.type === 'item' && t.i === i);
    if (!one?.on || S.carried) return false;
    one.on = false;
    one.g.visible = false;
    S.carried = prop(S.plan.part);
    S.carried.scale.setScalar(0.85);
    hand.add(S.carried);
    S.things.forEach((t) => {
      if (t.type === 'item') t.on = false;
    });
    S.machine.on = true;
    S.machine.near = false;
    burst(v4.set(one.x, one.y + 1, one.z), 14, { speed: 4 });
    return true;
  }
  function fit() {
    if (!S.carried) return -1;
    const n = S.machine.parts.length,
      [x, y, z] = FITS[S.plan.machine][n],
      p = prop(S.plan.part);
    p.position.set(x, y, z);
    if (S.plan.machine === 'rover') p.scale.setScalar(0.78);
    else if (S.plan.machine === 'probe') p.scale.setScalar(0.8);
    S.machine.g.add(p);
    S.machine.parts.push(p);
    S.carried.removeFromParent();
    S.carried = null;
    S.machine.on = false;
    const left = S.plan.many - n - 1;
    S.things.forEach((t) => {
      if (t.type === 'item' && t.g.visible) {
        t.on = true;
        t.near = false;
      }
    });
    burst(v4.set(S.machine.x, S.machine.y + 1.4, S.machine.z), 24, { speed: 6 });
    return left;
  }
  function turnOn(i) {
    const one = S.things.find((t) => t.type === 'item' && t.i === i);
    if (!one?.on) return false;
    one.on = false;
    one.g.removeFromParent();
    one.g = prop(`${S.plan.part}on`);
    one.g.position.set(one.x, one.y, one.z);
    land.add(one.g);
    S.lamps += 3 / S.plan.many;
    burst(v4.set(one.x, one.y + 2, one.z), 24, { speed: 5 });
    return true;
  }
  function found(kind) {
    const one = S.things.find((t) => t.kind === kind);
    if (!one) return;
    one.on = false;
    burst(v4.set(one.x, one.y + 2.6, one.z), 18, { speed: 5 });
    if (UP.has(kind)) {
      S.gaze = 5.2;
      walk.goal = null;
    }
  }
  // What he can find is out of the picture while he plays with the aliens.
  function aside(yes) {
    S.things.forEach((t) => {
      if (t.type !== 'find') return;
      t.g.visible = !yes;
      if (t.mark) t.mark.scale.setScalar(yes ? 0.0001 : 0.42 / star.boundingSphere.radius);
    });
  }
  const empty = () => {
    hand.clear();
    S.carried = null;
  };
  return { land, dress, clear: clearLand, props, drill, take, carry, fit, turnOn, found, aside, empty };
}
