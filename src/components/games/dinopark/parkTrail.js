import { Box3, CircleGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { InstancedMesh, BufferAttribute, BufferGeometry, Color } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { buildDino } from '../dinos/dinos.js';
import { DINO_SIZE, createDino } from '../dinos/dinoActor.js';
import { clamp, smooth } from '../dinos/stage.js';
import { PRINTS } from './parkList.js';

const DARK = '#25324a',
  // How big each shadow is drawn, so that all of them are about as long and only their shape tells.
  SHADOW = { raptor: 1.5, pachy: 1.6, babyrex: 1.35, trike: 1.45, brachio: 1.3, ptero: 1.5, para: 1.35, ankylo: 1.4 };
// All the ovals of one footprint as one flat shape, toes to -z.
function printShape(ovals) {
  const at = [],
    index = [];
  for (const [x, y, rx, ry, turn] of ovals) {
    const first = at.length / 3,
      n = 18;
    at.push(x, 0, -y);
    for (let i = 0; i <= n; i += 1) {
      const a = (i / n) * Math.PI * 2,
        u = Math.cos(a) * rx,
        v = Math.sin(a) * ry,
        c = Math.cos(turn),
        s = Math.sin(turn);
      at.push(x + u * c - v * s, 0, -(y + u * s + v * c));
      if (i) index.push(first, first + i, first + i + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  return g;
}

// Where the footprints part, as steps from the last place: left, middle and right.
const WAYS = [
  [-14, -13],
  [0, -17],
  [14, -13],
];
const slots = (n) => (n === 2 ? [WAYS[0], WAYS[2]] : WAYS);
export const REACH = 4.2; // how near he must ride to the end of a trail
const CHOOSE = 9, // so near to a fork he looks for himself
  BESIDE = 6.5; // so far from a trail he is still on it
const MUD = new Color('#5c4326'),
  SHINE = new Color('#ffcf3f');
// How far a place is from a trail.
const beside = ({ from, to }, x, z) => {
  const dx = to[0] - from[0],
    dz = to[1] - from[1],
    t = clamp(((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(from[0] + dx * t - x, from[1] + dz * t - z);
};

// The footprints on the ground, the bushes at their ends, and the shadows in the mist.
export function makeTrail(stage, start, first) {
  const { k, solid, glow, scene, own, burst } = stage,
    paint = own(
      new MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    ),
    MANY = 64,
    beds = Object.fromEntries(
      Object.entries(PRINTS).map(([id, ovals]) => {
        const m = new InstancedMesh(own(printShape(ovals)), paint, MANY);
        m.frustumCulled = false;
        m.count = 0;
        m.renderOrder = 1;
        scene.add(m);
        return [id, m];
      }),
    ),
    m4 = new Matrix4(),
    q = new Quaternion(),
    UP = new Vector3(0, 1, 0),
    size = new Vector3(),
    tint = new Color(),
    p = new Vector3();
  let legs = [], // every trail now on the ground: { kind, from, to, fork, gone }
    bushes = [],
    frog = null,
    help = false; // the right trail stays bright
  function draw(clock) {
    const n = Object.fromEntries(Object.keys(beds).map((id) => [id, 0]));
    for (const leg of legs) {
      const dx = leg.to[0] - leg.from[0],
        dz = leg.to[1] - leg.from[1],
        long = Math.hypot(dx, dz),
        turn = Math.atan2(-dx, -dz),
        many = Math.floor((long - 3) / 2.15),
        age = clock - leg.since,
        fade = leg.gone ? 1 - clamp((clock - leg.gone) / 0.6, 0, 1) : 1;
      for (let i = 0; i < many; i += 1) {
        const t = (2.7 + i * 2.15) / long,
          s = (i % 2 ? 1 : -1) * 0.8,
          pop = smooth(clamp(age * 5 - i * 0.5, 0, 1)) * fade;
        if (pop <= 0.01 || n[leg.kind] >= MANY) continue;
        p.set(leg.from[0] + dx * t + (dz / long) * s, 0.07, leg.from[1] + dz * t - (dx / long) * s);
        q.setFromAxisAngle(UP, turn);
        // A light runs along every trail, the way the dinosaur went.
        const wave = stage.reduced ? 0 : Math.max(0, Math.sin(clock * 3.2 - i * 0.75) - 0.35) / 0.65,
          bright = help && leg.right && leg.fork >= 0 && !leg.done ? 0.6 + wave * 0.4 : leg.done ? 0 : wave * 0.75;
        m4.compose(p, q, size.setScalar((1.45 + bright * 0.22) * pop));
        beds[leg.kind].setColorAt(n[leg.kind], tint.copy(MUD).lerp(SHINE, bright));
        beds[leg.kind].setMatrixAt(n[leg.kind], m4);
        n[leg.kind] += 1;
      }
    }
    for (const [id, m] of Object.entries(beds)) {
      m.count = n[id];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  const bushAt = ([x, z]) => {
    const g = new Group();
    for (const [a, b, c, s, colour] of [
      [0, 0.75, 0, 1.9, '#3f9f4b'],
      [-1, 0.55, 0.2, 1.35, '#56b956'],
      [1, 0.55, 0.15, 1.4, '#4aae50'],
      [0.35, 1.3, -0.1, 1.3, '#66c661'],
      [-0.5, 0.5, 0.7, 1.1, '#5fc05c'],
    ])
      k.egg(g, colour, [a, b, c], [s * 1.2, s, s]);
    for (const [a, b, c] of [
      [0.5, 1.1, 0.65],
      [-0.7, 0.9, 0.8],
      [1.2, 0.8, 0.6],
    ])
      k.ball(g, 0.13, '#ff5d8f', a, b, c);
    bake(g, solid, glow);
    g.position.set(x, 0, z);
    scene.add(g);
    return { g, x, z, shake: 0 };
  };
  const drop = (g) => {
    g.traverse((m) => m.userData.baked && m.geometry.dispose());
    g.removeFromParent();
  };
  function clear() {
    legs = [];
    bushes.forEach(({ g }) => drop(g));
    bushes = [];
    if (frog) drop(frog.g);
    frog = null;
  }
  let plan = null,
    at = null;
  // The next place where the footprints part.
  function open(i, clock) {
    const kinds = plan.forks[i];
    slots(kinds.length).forEach(([dx, dz], j) => {
      const to = [at[0] + dx, at[1] + dz];
      legs.push({ kind: kinds[j], from: at, to, fork: i, since: clock, gone: 0, right: kinds[j] === plan.right });
      if (kinds[j] !== plan.right) bushes.push({ ...bushAt([to[0], to[1] - 2.6]), kind: kinds[j] });
    });
  }

  // ---- the shadows ----------------------------------------------------------------------------
  const hollow = new Group(),
    mist = own(new MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.92 })),
    round = own(new CircleGeometry(1, 40)),
    night = own(new MeshBasicMaterial({ color: DARK }));
  let shades = [];
  scene.add(hollow);
  function leaveShades() {
    shades.forEach(({ one, moon, stand }) => {
      one.leave();
      stand.removeFromParent();
      moon.removeFromParent();
    });
    shades = [];
  }
  const coats = new Map();
  const darken = (one, dark) =>
    one.body.traverse((m) => {
      if (!m.isMesh) return;
      if (!coats.has(m)) coats.set(m, m.material);
      m.material = dark ? night : coats.get(m);
      m.castShadow = !dark;
    });

  return {
    clear() {
      clear();
      leaveShades();
      coats.clear();
      plan = null;
      draw(0);
    },
    // `way` is how many right turns he has taken before, on an earlier visit.
    begin({ forks, right, way = 0 }, clock) {
      clear();
      leaveShades();
      plan = { forks, right };
      at = first;
      for (const kinds of forks.slice(0, way)) {
        const [dx, dz] = slots(kinds.length)[kinds.indexOf(right)];
        at = [at[0] + dx, at[1] + dz];
      }
      if (!way) legs.push({ kind: right, from: start, to: first, fork: -1, since: clock, gone: 0, right: true });
      if (way < forks.length) open(way, clock);
    },
    at: () => at,
    help: (on) => (help = on),
    // Where the arrow points. Along a trail it goes with him, also along a wrong one: finding that out is the game.
    // Beside the trails it always brings him back to where they part.
    way(x, z) {
      if (!plan || !at) return null;
      const far = Math.hypot(at[0] - x, at[1] - z);
      if (far < CHOOSE) return null;
      const on = legs
        .filter((leg) => leg.fork >= 0 && !leg.gone && !leg.done)
        .map((leg) => ({ leg, off: beside(leg, x, z) }))
        .sort((a, b) => a.off - b.off)[0];
      return on && on.off < BESIDE ? on.leg.to : at;
    },
    // How far he is from every trail.
    astray: (x, z) => (plan ? Math.min(...legs.filter(({ gone }) => !gone).map((leg) => beside(leg, x, z))) : 0),
    rightEnd: () => legs.find((leg) => leg.fork >= 0 && leg.right && !leg.done)?.to ?? null,
    // Which trail he has come to the end of.
    reached(x, z) {
      return (
        legs.find((leg) => leg.fork >= 0 && !leg.gone && !leg.done && Math.hypot(leg.to[0] - x, leg.to[1] - z) < REACH) ?? null
      );
    },
    wrong(leg, clock, riderX = 0) {
      leg.done = true;
      leg.gone = clock + 1.2;
      const bush = bushes.find(({ kind, x }) => kind === leg.kind && x === leg.to[0]);
      if (bush) bush.shake = 1.4;
      if (frog) drop(frog.g);
      const g = bake(buildAny(k, 'frog'), solid, glow);
      g.scale.setScalar(1.25);
      scene.add(g);
      frog = { g, x: leg.to[0], z: leg.to[1] - 2.2, way: riderX > leg.to[0] ? -1 : 1, t: 0 };
      burst(new Vector3(leg.to[0], 1.5, leg.to[1] - 2), 16, { colours: ['#56b956', '#8ad95f'], speed: 4 });
    },
    // The right trail: the others at this place go away and the next part of the way opens.
    right(leg, clock) {
      legs.forEach((one) => {
        if (one.fork === leg.fork && one !== leg) one.gone ||= clock;
      });
      leg.done = true;
      at = leg.to;
      if (leg.fork + 1 < plan.forks.length) open(leg.fork + 1, clock);
      return leg.fork + 1;
    },
    // Dark shapes in front of pale mist, side by side.
    shadows(list) {
      leaveShades();
      const [x, z] = at,
        gap = 7;
      shades = list.map((id, i) => {
        const one = createDino(stage, id, { size: (SHADOW[id] ?? 1.28) / DINO_SIZE[id], seed: i * 2 }),
          moon = new Mesh(round, mist);
        one.turn = one.face = 0;
        one.wait = 999;
        // How much room it takes, wings and tail and all, so that it stands in the middle of its light.
        const room = new Box3(),
          pose = new Box3();
        for (let t = 0; t < 8; t += 1) {
          one.tick(0.12, t * 0.12);
          one.body.updateMatrixWorld(true);
          room.union(pose.setFromObject(one.body));
        }
        const small = Math.min(1, 5.8 / (room.max.x - room.min.x), 5.4 / (room.max.y - room.min.y)),
          mid = x + (i - (list.length - 1) / 2) * gap,
          stand = new Group();
        stand.scale.setScalar(small);
        stand.position.set(
          mid - ((room.max.x + room.min.x) / 2) * small,
          id === 'ptero' ? 2.3 - ((room.max.y + room.min.y) / 2) * small : 0,
          z - 9,
        );
        stand.add(one.body);
        moon.position.set(mid, 2.3, z - 11.4);
        moon.scale.set(3.15, 3.15, 1);
        hollow.add(moon, stand);
        darken(one, true);
        return { id, one, moon, stand, mid: new Vector3(mid, 0, z - 9) };
      });
      return shades.map(({ mid }) => [mid.x, mid.z]);
    },
    boxes: () =>
      shades
        .filter(({ out }) => !out)
        .map(({ id, mid }) => ({
          id,
          points: [
            [-3, -0.4],
            [3, -0.4],
            [-3, 5.2],
            [3, 5.2],
          ].map(([a, b]) => new Vector3(mid.x + a, b, mid.z)),
        })),
    corners: () =>
      shades.length
        ? shades.flatMap(({ mid }) =>
            [
              [-3.3, -0.6],
              [3.3, -0.6],
              [-3.3, 5.5],
              [3.3, 5.5],
            ].map(([a, b]) => new Vector3(mid.x + a, b, mid.z)),
          )
        : [],
    // The light comes on, and he can see who it is.
    reveal(id, right) {
      const it = shades.find((one) => one.id === id);
      if (!it) return;
      darken(it.one, false);
      it.out = !right;
      it.one.joy = right ? 3 : 0.8;
      it.one.roar = 1.4;
      burst(new Vector3(it.mid.x, 2.6, it.mid.z + 1), right ? 34 : 10, { speed: right ? 7 : 3 });
      if (right) shades.forEach((one) => one !== it && darken(one.one, false));
    },
    tick(dt, clock) {
      if (plan) draw(clock);
      bushes.forEach((one) => {
        one.shake = Math.max(0, one.shake - dt);
        one.g.rotation.z = stage.reduced ? 0 : Math.sin(clock * 34) * 0.07 * one.shake;
      });
      if (frog) {
        frog.t += dt;
        const f = clamp(frog.t / 0.9, 0, 1);
        // It jumps out to the side where he is not.
        frog.g.position.set(frog.x + frog.way * f * 4.6, Math.sin(f * Math.PI) * 2.6, frog.z + f * 1.4);
        frog.g.rotation.y = -Math.PI / 2 + frog.way * 0.5;
        if (frog.t > 3.4) {
          drop(frog.g);
          frog = null;
        }
      }
      shades.forEach(({ one }) => one.tick(dt, clock));
    },
  };
}
export const dinoPicture = (k, id) => {
  const g = new Group();
  buildDino(k, id, g);
  // From the side its wings are only a line.
  if (id === 'ptero') g.children.forEach((one) => one.rotation.set(0.9, 0.6, 0));
  return g;
};
