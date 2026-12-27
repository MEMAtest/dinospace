import { AdditiveBlending, BoxGeometry, CylinderGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { FIRES, buildRocket, wide } from './rocketBuild.js';
import { LOOK } from './spaceModels.js';
import { clamp, lerp, odd } from './spaceTools.js';

export const LONG = 330,
  GEMS = 15;
const FIRE = ['#ffd23c', '#ff8a2e', '#ffffff'];

// His rocket and its fire. Every part of the trip uses the same one, and `wear` makes it again with other parts.
export function makeShip({ S, scene, reduced, tools }) {
  const { k, own, solid, glow } = tools;
  const rocket = new Group(),
    hull = new Group(),
    flame = new Group(),
    shapes = [
      [0.52, 2.6],
      [0.34, 1.9],
      [0.16, 1.2],
    ].map(([r, h]) => own(new CylinderGeometry(r, 0.02, h, 16))),
    paints = new Map();
  const paint = (c) => {
    if (!paints.has(c)) paints.set(c, own(new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92 })));
    return paints.get(c);
  };
  flame.position.y = 0.72;
  rocket.add(hull, flame);
  scene.add(rocket);
  let worn = null,
    fans = [];
  const wear = (design) => {
    if (worn) {
      unbake(worn);
      worn.removeFromParent();
    }
    const shape = buildRocket(k, new Group(), design);
    fans = (shape.userData.wheels ?? []).filter((one) => one.userData.fan);
    worn = bake(shape, solid, glow);
    hull.add(worn);
    flame.clear();
    const { at, colours } = FIRES[design.engine] ?? FIRES.one,
      side = design.wings === 'boosters' ? wide(design.body, 2.3) + 0.36 : 0,
      all = side ? [...at, [-side, 0, 0.5, 0.25], [side, 0, 0.5, 0.25]] : at;
    for (const [x, z, w, up = 0] of all)
      colours.forEach((c, i) => {
        const f = new Mesh(shapes[i], paint(c));
        f.scale.set(w, 1, w);
        f.position.set(x, up - [1.3, 0.95, 0.6][i], z);
        flame.add(f);
      });
  };
  let fire = 0;
  const burn = (want, dt) => {
    fire = lerp(fire, want, Math.min(1, dt * 7));
    flame.visible = fire > 0.03;
    flame.scale.set(1, fire * (0.86 + (reduced ? 0.1 : Math.sin(S.clock * 43) * 0.14)), 1);
  };

  // A windmill nose turns with the wind of the flight.
  const spin = (by) => fans.forEach((one) => (one.rotation.y += by));
  return { rocket, hull, flame, burn, wear, spin };
}

// Flying there, landing and taking off. It only ever moves while he holds the screen.
export function makeFlight({ S, scene, reduced, on, go, tools, sky, ship }) {
  const { own, low, make, star, gold, m4, q0, v3, v4, burst } = tools,
    { rocket, hull, flame, burn } = ship;
  const lane = new Group(),
    gems = [],
    stones = new Group(),
    LINES = 70,
    lines = new InstancedMesh(
      own(new BoxGeometry(0.05, 0.05, 1)),
      own(new MeshBasicMaterial({ color: '#cfd8ff', transparent: true, opacity: 0.7, blending: AdditiveBlending })),
      LINES,
    );
  lines.frustumCulled = false;
  scene.add(lane);
  lane.add(stones, lines);
  for (let i = 0; i < GEMS; i += 1) {
    const m = new Mesh(star, gold);
    m.scale.setScalar(0.95 / star.boundingSphere.radius);
    lane.add(m);
    gems.push({ m, d: 46 + i * 17.5, x: Math.sin(i * 0.85) * 5.6, y: Math.cos(i * 0.6) * 2.6, got: false });
  }
  const pebble = make((g) => {
    low.ball(g, 1, '#8d86a8', 0, 0, 0).scale.set(1.2, 0.85, 1);
    low.ball(g, 0.6, '#a49dbd', 0.7, 0.3, 0.2);
  });
  for (let i = 0; i < 34; i += 1) {
    const one = pebble.clone(),
      a = odd(i) * TAU,
      r = 13 + odd(i + 50) * 16;
    one.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.7, -i * 11);
    one.scale.setScalar(0.5 + odd(i + 9) * 1.3);
    one.userData.d = 20 + i * 10;
    stones.add(one);
  }

  function flight(dt) {
    go.speed = lerp(go.speed, go.held ? 36 : 0, Math.min(1, dt * (go.held ? 1.5 : 1.9)));
    if (!go.held && go.speed < 0.15) go.speed = 0;
    const was = go.s;
    go.s = Math.min(LONG, go.s + go.speed * dt);
    if (go.held) {
      go.x = lerp(go.x, go.tx, Math.min(1, dt * 3));
      go.y = lerp(go.y, go.ty, Math.min(1, dt * 3));
    }
    burn(0.18 + go.speed / 30, dt);
    ship.spin(dt * go.speed * 0.5);
    rocket.position.set(go.x, go.y + (reduced ? 0 : Math.sin(S.clock * 1.7) * 0.1), 0);
    rocket.rotation.set(-Math.PI / 2 + (go.ty - go.y) * (go.held ? 0.07 : 0), 0, (go.x - go.tx) * (go.held ? 0.09 : 0));
    rocket.scale.setScalar(0.82);
    hull.position.y = flame.position.y - 0.72;
    for (const g of gems) {
      const z = go.s - g.d;
      g.m.visible = !g.got && z > -150 && z < 12;
      if (!g.m.visible) continue;
      g.m.position.set(g.x, g.y, z);
      g.m.rotation.y += dt * 2.4;
      if (z > -2.4 && z < 3 && Math.hypot(g.x - go.x, g.y - go.y) < 3) {
        g.got = true;
        go.got += 1;
        burst(g.m.position, 14, { speed: 6, fall: 1 });
        on('gem', go.got);
      }
    }
    stones.children.forEach((one) => {
      const z = go.s * 1.1 - one.userData.d * 1.2;
      one.position.z = z > 16 ? z - 380 : z;
      one.rotation.x += dt * 0.3;
    });
    const quick = go.speed / 36;
    lines.visible = quick > 0.05;
    for (let i = 0; i < LINES; i += 1) {
      const a = odd(i) * TAU,
        r = 5 + odd(i + 70) * 15,
        z = ((go.s * 2.4 + odd(i + 140) * 130) % 130) - 112;
      lines.setMatrixAt(i, m4.compose(v3.set(Math.cos(a) * r, Math.sin(a) * r, z), q0, v4.set(1, 1, 0.4 + quick * 7)));
    }
    lines.instanceMatrix.needsUpdate = true;
    if (S.target) {
      S.target.position.set(0, 7, -(LONG - go.s) * 0.85 - 48);
      S.target.children[0].rotation.y += dt * 0.08;
    }
    if (was < LONG && go.s >= LONG) on('arrive');
  }
  function landing(dt) {
    if (S.mode === 'leave') {
      S.drop += dt * (2 + S.drop * 1.7);
      burn(1.2, dt);
      if (S.drop < 6) burst(v4.set(0, 0.3, 0), 2, { colours: FIRE, speed: 7, up: 0.3, life: 0.6, size: 2 });
      if (S.drop > 60) {
        S.mode = 'gone';
        on('gone');
      }
    } else {
      const fast = go.held ? lerp(2.2, 6.4, clamp(S.drop / 14, 0, 1)) : 0;
      S.drop = Math.max(0, S.drop - fast * dt);
      burn(go.held ? 1.15 : 0.55, dt);
      if (S.drop < 7 && go.held)
        burst(v4.set((Math.random() - 0.5) * 2, 0.2, (Math.random() - 0.5) * 2), 2, {
          colours: [LOOK[S.place].soil, LOOK[S.place].dark, '#ffffff'],
          speed: 7,
          up: 0.3,
          life: 0.8,
          size: 2.2,
          fall: 1,
        });
      if (S.drop <= 0) {
        S.mode = 'landed';
        S.shake = 0.7;
        burst(v4.set(0, 0.2, 0), 40, {
          colours: [LOOK[S.place].soil, LOOK[S.place].dark],
          speed: 9,
          up: 0.35,
          life: 1.1,
          size: 2.6,
          fall: 2,
        });
        on('down');
      }
    }
    rocket.position.set(0, S.drop + (S.mode === 'land' && !go.held && !reduced ? Math.sin(S.clock * 2) * 0.12 : 0), 0);
    rocket.rotation.set(0, 0.4, 0);
  }
  function start(id) {
    Object.assign(go, { s: 0, speed: 0, x: 0, y: 0, tx: 0, ty: 0, held: false, got: 0 });
    gems.forEach((g) => {
      g.got = false;
    });
    if (S.target) S.target.removeFromParent();
    S.target = sky.globe(id);
    S.target.scale.setScalar(id === 'saturn' ? 13 : 17);
    lane.add(S.target);
    rocket.position.set(0, 0, 0);
    S.lens = 48;
  }
  function hold(v, x, y) {
    go.held = v;
    if (v && S.mode === 'fly') {
      go.tx = clamp((x / S.width - 0.5) * 17, -7.4, 7.4);
      go.ty = clamp((0.56 - y / S.height) * 11, -4, 4.4);
    }
  }
  const nextGem = () => gems.find((one) => !one.got && one.d > go.s + 3);
  return { lane, flight, landing, start, hold, nextGem, dispose: () => lines.dispose() };
}
