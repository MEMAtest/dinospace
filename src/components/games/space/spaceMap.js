import { Group, InstancedMesh, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry } from 'three';
import { MAP } from './spacePlan.js';
import { lerp } from './spaceTools.js';

const BIG = {
  mercury: 0.3,
  venus: 0.4,
  moon: 0.4,
  mars: 0.34,
  jupiter: 0.64,
  saturn: 0.42,
  uranus: 0.42,
  neptune: 0.42,
  pluto: 0.27,
};

// The map of the planets, where every trip begins.
export function makeMap({ S, scene, camera, reduced, tools, sky, ship }) {
  const { k, make, own, star, gold, ringMat, m4, q0, v3, v4 } = tools,
    { globe } = sky,
    { rocket, burn } = ship;
  const chart = new Group(),
    spots = new Map();
  scene.add(chart);
  const sunny = globe('sun');
  chart.add(sunny);
  // A present waits on every planet he has not been to: a new part for his rocket.
  const present = make((g) => {
    k.box(g, 1, 0.8, 1, '#a066f0', 0, 0, 0, 0.08);
    k.box(g, 0.24, 0.84, 1.04, '#ffd23c', 0, 0, 0, 0.03);
    k.box(g, 1.04, 0.84, 0.24, '#ffd23c', 0, 0, 0, 0.03);
    k.box(g, 1.14, 0.24, 1.14, '#8b4fe0', 0, 0.46, 0, 0.06);
    for (const s of [-1, 1]) k.hoop(g, 0.2, 0.08, '#ffd23c', s * 0.2, 0.74, 0).rotation.z = s * 0.5;
  });
  for (const id of MAP) {
    const g = new Group(),
      globe1 = globe(id === 'moon' ? 'moon' : id),
      badge = new Mesh(star, gold);
    g.add(globe1);
    if (id === 'moon') {
      const home = globe('earth');
      home.position.set(-0.62, 0.3, -0.6);
      home.scale.setScalar(0.92);
      globe1.scale.setScalar(0.52);
      globe1.position.set(0.62, -0.42, 0.5);
      g.add(home);
    }
    const gift = present.clone();
    badge.visible = false;
    g.add(badge, gift);
    chart.add(g);
    spots.set(id, { g, globe: globe1, badge, gift, size: 1 });
  }
  const paths = new InstancedMesh(own(new SphereGeometry(0.09, 6, 5)), own(new MeshBasicMaterial({ color: '#8f9bff' })), 90);
  paths.frustumCulled = false;
  chart.add(paths);
  function lay() {
    const tag = `${camera.aspect.toFixed(3)}`;
    if (S.laid === tag) return;
    S.laid = tag;
    const H = Math.tan((21 / 180) * Math.PI) * 40,
      W = H * camera.aspect,
      tall = camera.aspect < 1,
      step = tall ? W * 0.64 : (W * 1.66) / 8.6;
    MAP.forEach((id, i) => {
      const s = spots.get(id),
        row = Math.floor(i / 3),
        col = row % 2 ? 2 - (i % 3) : i % 3;
      if (tall) s.g.position.set((col - 1) * step, H * (0.42 - row * 0.44), 0);
      else s.g.position.set(-W * 0.8 + (i + 0.5) * step, H * (0.02 + (i % 2 ? -0.3 : 0.26)), 0);
      s.size = Math.min((tall ? ({ jupiter: 0.42, saturn: 0.25 }[id] ?? BIG[id] * 0.78) : BIG[id] * 1.02) * step, H * 0.34);
      s.g.scale.setScalar(s.size);
      s.badge.scale.setScalar((0.42 * Math.max(1, (step * 0.3) / s.size)) / star.boundingSphere.radius);
      s.badge.position.set(id === 'saturn' ? 0.9 : 0.8, 0.95, 1.4);
      s.gift.position.copy(s.badge.position);
      s.gift.scale.setScalar(0.36 * Math.max(1, (step * 0.3) / s.size));
      s.gift.rotation.set(0.3, -0.5, 0);
    });
    sunny.position.set(tall ? 0 : -W - H * 0.16, tall ? H * 1.32 : 0, -6);
    sunny.scale.setScalar(tall ? H * 0.5 : H * 0.42);
    let n = 0;
    for (let i = 0; i < 8; i += 1) {
      const a = spots.get(MAP[i]).g.position,
        b = spots.get(MAP[i + 1]).g.position;
      for (let j = 0; j < 11; j += 1)
        paths.setMatrixAt(n++, m4.compose(v3.lerpVectors(a, b, (j + 0.5) / 11).setZ(-3), q0, v4.setScalar(tall ? 0.8 : 1)));
    }
    while (n < 90) paths.setMatrixAt(n++, m4.compose(v3.set(0, 0, 0), q0, v4.setScalar(0.0001)));
    paths.instanceMatrix.needsUpdate = true;
  }
  const halo = new Mesh(own(new TorusGeometry(1.35, 0.07, 8, 44)), ringMat);
  halo.visible = false;
  chart.add(halo);

  function tick(dt) {
    spots.forEach((s, id) => {
      s.globe.children[0].rotation.y += dt * 0.18;
      const big = id === S.lit ? 1.12 + (reduced ? 0 : Math.sin(S.clock * 4) * 0.05) : 1;
      s.g.scale.setScalar(lerp(s.g.scale.x, s.size * big, Math.min(1, dt * 7)));
      s.globe.position.x = (id === 'moon' ? 0.62 : 0) + (shaking?.id === id ? Math.sin(shaking.t * 26) * 0.3 * shaking.t : 0);
      s.badge.rotation.y = reduced ? 0 : Math.sin(S.clock * 1.6 + s.g.position.x) * 0.6;
    });
    if (shaking && (shaking.t -= dt) <= 0) shaking = null;
    halo.visible = Boolean(S.lit);
    if (S.lit) {
      const s = spots.get(S.lit);
      halo.position.copy(s.g.position).setZ(1);
      halo.scale.setScalar(s.size * 1.06 * (1 + (reduced ? 0 : Math.sin(S.clock * 4) * 0.05)));
    }
    const home = spots.get(S.parked ?? 'moon'),
      r = 0.3 * Math.max(0.75, home.size / 2.4);
    rocket.scale.setScalar(r);
    rocket.position.set(home.g.position.x - home.size * 0.2, home.g.position.y + home.size * 1.02 + 0.3, 3);
    rocket.rotation.set(0, reduced ? 0 : Math.sin(S.clock) * 0.3, -0.35);
    burn(0.22, dt);
  }
  // The wrong planet shakes its head.
  let shaking = null;
  const no = (id) => {
    shaking = { id, t: 0.7 };
  };
  // The planet nearest his finger, if it is close enough. The Earth stands behind the Moon and is not a place to fly to.
  function pick(x, y, project) {
    const moon = spots.get('moon'),
      off = (part, r) => {
        const p = project(part.getWorldPosition(v3)),
          edge = project(v4.copy(v3).add({ x: moon.g.scale.x * r, y: 0, z: 0 }));
        return Math.hypot(p.x - x, p.y - y) - Math.abs(edge.x - p.x);
      };
    if (off(moon.g.children[1], 0.92) < 0 && off(moon.globe, 0.52) > 12) return 'earth';
    let best = null;
    spots.forEach((s, id) => {
      const p = project(s.g.position),
        edge = project(v3.copy(s.g.position).add(v4.set(s.size, 0, 0))),
        far = Math.hypot(p.x - x, p.y - y) - Math.abs(edge.x - p.x);
      if (!best || far < best.far) best = { id, far };
    });
    return best && best.far < 30 ? best.id : null;
  }
  const open = (done, at) => {
    S.parked = at;
    S.lit = null;
    S.laid = '';
    MAP.forEach((id) => {
      spots.get(id).badge.visible = Boolean(done[id]);
      spots.get(id).gift.visible = !done[id];
    });
  };
  return { chart, lay, tick, pick, no, open, at: (id) => spots.get(id).g.position, dispose: () => paths.dispose() };
}
