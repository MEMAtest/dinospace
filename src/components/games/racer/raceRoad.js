import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';
import { GATES, LANE, LENGTH, gateAt, trackOf } from './racePlan.js';
import { LOOKS, buildSide, roadStar } from './raceModels.js';
import { ground as grain } from '../../shared/texture.js';

export const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, low, high) => Math.min(high, Math.max(low, v)),
  smooth = (t) => t * t * (3 - 2 * t);
const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const FROM = -70,
  TO = LENGTH + 170;
export const CHUNK = 48,
  EDGE = LANE * 1.5 + 0.5,
  FINISH = gateAt(GATES - 1) + 66;
const RAINBOW = ['#ff5d6c', '#ff9f3d', '#ffe04a', '#5fe07a', '#4fc3ff', '#a77bff'];

// The sky, the road, everything beside it, the gates and the things on it.
export function makeRoad({ scene, air, sun, k, low, own, solid, glow, light }) {
  const skies = new Map(),
    sky = (id) => {
      if (skies.has(id)) return skies.get(id);
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 512;
      const g = c.getContext('2d'),
        paint = g.createLinearGradient(0, 0, 0, 512),
        [top, bottom] = LOOKS[id].sky;
      paint.addColorStop(0, top);
      paint.addColorStop(0.62, bottom);
      paint.addColorStop(1, bottom);
      g.fillStyle = paint;
      g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 90 && id === 'space'; i += 1) {
        g.fillStyle = ['#ffffff', '#ffe9a8', '#a8e4ff'][i % 3];
        g.globalAlpha = 0.4 + odd(i) * 0.6;
        g.fillRect(odd(i + 7) * 256, odd(i + 31) * 330, 1.6, 1.6);
      }
      const map = own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      skies.set(id, map);
      return map;
    };

  // ---- the road -----------------------------------------------------------------
  let road = null;
  const at = (s) => {
    const i = clamp(s - FROM, 0, road.frames.length - 1.001),
      a = Math.floor(i),
      f = i - a,
      p = road.frames[a],
      q = road.frames[a + 1];
    return {
      x: lerp(p.x, q.x, f),
      y: lerp(p.y, q.y, f),
      z: lerp(p.z, q.z, f),
      turn: lerp(p.turn, q.turn, f),
      tilt: lerp(p.tilt, q.tilt, f),
    };
  };
  const spot = (s, side = 0, up = 0, out = new Vector3()) => {
    const f = at(s);
    return out.set(f.x + Math.cos(f.turn) * side, f.y + up, f.z + Math.sin(f.turn) * side);
  };
  function layRoad(id) {
    const {
        bend: [turn, long, phase],
        hill: [high, wide],
      } = trackOf(id),
      list = [];
    let x = 0,
      z = 0;
    for (let s = FROM; s <= TO; s += 1) {
      const start = smooth(clamp(s / 60, 0, 1)),
        angle = turn * (Math.sin(s / long + phase) * 0.75 + Math.sin((s / long) * 2.3 + phase * 2) * 0.25) * start,
        y = high * Math.sin(s / wide + phase) * start;
      list.push({ x, y, z, turn: angle, tilt: 0 });
      x += Math.sin(angle);
      z -= Math.cos(angle);
    }
    list.forEach((f, i) => {
      f.tilt = Math.atan2((list[i + 1] ?? f).y - (list[i - 1] ?? f).y, 2);
    });
    return list;
  }
  // A long strip along the road. `sides` are distances from the middle.
  function strip(group, sides, step, up, colour, material) {
    const place = [],
      shade = [],
      index = [],
      rows = Math.floor((TO - FROM) / step),
      wide = sides.length,
      c = new Color(),
      p = new Vector3();
    for (let i = 0; i <= rows; i += 1)
      for (let j = 0; j < wide; j += 1) {
        const s = FROM + i * step;
        spot(s, sides[j], up(s, sides[j]), p);
        place.push(p.x, p.y, p.z);
        c.set(colour(i, j, s));
        shade.push(c.r, c.g, c.b);
      }
    for (let i = 0; i < rows; i += 1)
      for (let j = 0; j < wide - 1; j += 1) {
        const a = i * wide + j,
          b = a + 1,
          d = a + wide,
          e = d + 1;
        index.push(a, b, d, b, e, d);
      }
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
    shape.setAttribute('color', new BufferAttribute(new Float32Array(shade), 3));
    shape.setIndex(index);
    // Kerbs and dashes change colour sharply, so each piece keeps its own corners.
    const sharp = shape.toNonIndexed();
    shape.dispose();
    sharp.computeVertexNormals();
    const mesh = new Mesh(road.hold(sharp), material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  function build(id) {
    clear();
    const look = LOOKS[id],
      group = new Group(),
      kept = [];
    road = {
      id,
      look,
      group,
      kept,
      hold: (thing) => {
        kept.push(thing);
        return thing;
      },
      frames: layRoad(id),
      chunks: [],
      gates: [],
      things: [],
      movers: [],
    };
    scene.add(group);
    scene.background = sky(id);
    scene.fog = new Fog(look.fog, light ? 70 : 95, light ? 165 : 215);
    const [a, b, c] = look.air;
    air.color.set(a);
    air.groundColor.set(b);
    air.intensity = c;
    sun.color.set(look.sun[0]);
    sun.intensity = look.sun[1];
    const flat = grain(road.hold, road.hold(new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }))),
      plain = road.hold(new MeshBasicMaterial({ vertexColors: true }));
    const lump = (s, side) =>
      -0.12 - Math.max(0, Math.abs(side) - 8) * 0.05 + (Math.abs(side) > 9 ? Math.sin(s * 0.11 + side) * 0.5 : 0);
    strip(group, [-70, -40, -24, -14, -EDGE - 0.4], 4, lump, (i, j) => look.land[(i + j) % 2], flat);
    strip(group, [EDGE + 0.4, 14, 24, 40, 70], 4, lump, (i, j) => look.land[(i + j) % 2], flat);
    if (look.road === 'rainbow')
      strip(
        group,
        [-EDGE, -EDGE * 0.667, -EDGE * 0.333, 0, EDGE * 0.333, EDGE * 0.667, EDGE],
        2,
        () => 0,
        (i, j) => RAINBOW[Math.min(5, j)],
        flat,
      );
    else
      strip(
        group,
        [-EDGE, EDGE],
        2,
        () => 0,
        () => look.road,
        flat,
      );
    // Two dashed lines, so he can see three lanes.
    const dash = strip(
        group,
        [-LANE / 2 - 0.09, -LANE / 2 + 0.09, LANE / 2 - 0.09, LANE / 2 + 0.09],
        2,
        () => 0.03,
        () => '#ffffff',
        plain,
      ),
      cut = dash.geometry.attributes.position,
      corners = 6 * 3;
    for (let q = 0; q < cut.count / 6; q += 1) {
      const row = Math.floor(q / 3),
        col = q % 3;
      if (col === 1 || row % 4 > 1) for (let i = 0; i < 6; i += 1) cut.array.set([0, -90, 0], q * corners + i * 3);
    }
    for (const side of [-1, 1])
      strip(
        group,
        side < 0 ? [-EDGE - 0.75, -EDGE - 0.6, -EDGE] : [EDGE, EDGE + 0.6, EDGE + 0.75],
        2,
        (s, d) => (Math.abs(d) > EDGE + 0.7 ? -0.2 : Math.abs(d) > EDGE + 0.1 ? 0.22 : 0.02),
        (i) => look.edge[Math.floor(i / 2) % 2],
        look.road === 'rainbow' ? plain : flat,
      );
    // Everything beside the road, melted into one piece for each stretch.
    const made = new Map(),
      model = (name) => {
        if (!made.has(name)) made.set(name, buildSide(low, name));
        return made.get(name).clone();
      };
    const stand = (all, name, s, side, size, n, faceRoad = false) => {
      const one = model(name),
        f = at(s);
      spot(s, side, lump(s, side) - 0.05, one.position);
      one.scale.setScalar(size);
      one.rotation.y = faceRoad ? (side < 0 ? 0 : Math.PI) - f.turn : odd(n) * TAU;
      all.add(one);
    };
    for (let from = FROM, n = 0; from < TO; from += CHUNK, n += 1) {
      const all = new Group();
      let i = 0;
      for (let s = from; s < from + CHUNK; s += light ? 9.6 : 6.9, i += 1)
        for (const side of [-1, 1]) {
          const seed = n * 40 + i * 2 + (side > 0 ? 1 : 0);
          stand(
            all,
            look.near[Math.floor(odd(seed) * look.near.length)],
            s + odd(seed + 5) * 4,
            side * (8.2 + odd(seed + 9) * 4.4),
            0.85 + odd(seed + 3) * 0.5,
            seed,
          );
        }
      for (let s = from, j = 0; s < from + CHUNK; s += light ? 24 : 16, j += 1)
        for (const side of [-1, 1]) {
          const seed = n * 50 + j * 2 + (side > 0 ? 701 : 700),
            name = look.far[(n + j + (side > 0 ? 2 : 0)) % look.far.length],
            huge = ['volcano', 'planet', 'planet2'].includes(name);
          stand(
            all,
            name,
            s + odd(seed) * 8,
            side * (huge ? 42 + odd(seed) * 14 : 17 + odd(seed + 2) * 15),
            1.15 + odd(seed + 4) * 0.5,
            seed,
            ['house', 'longneck', 'igloo'].includes(name),
          );
        }
      bake(all, solid, glow);
      group.add(all);
      road.chunks.push({ from, all });
    }
    made.clear();
    for (let i = 0; i < 9 && id !== 'space'; i += 1) {
      const cloud = new Group(),
        white = low.paint('#ffffff', true);
      for (let j = 0; j < 4; j += 1) low.ball(cloud, 2.4, white, j * 2.6 - 4, Math.sin(j * 2) * 0.8, 0).scale.y = 0.6;
      const s = i * 90,
        side = (i % 2 ? 1 : -1) * (32 + odd(i) * 24);
      bake(cloud, solid, glow);
      spot(s, side, 24 + odd(i + 4) * 9, cloud.position);
      group.add(cloud);
    }
    // Gates, and the start and finish.
    for (let i = 0; i < GATES; i += 1) road.gates.push(makeGate(gateAt(i)));
    banner(2, '#2fb457');
    banner(FINISH, '#24305c');
  }
  const archShape = own(new TorusGeometry(1.42, 0.2, 8, 24, Math.PI)),
    boardShape = own(new PlaneGeometry(2.7, 2.7));
  function makeGate(s) {
    const group = new Group(),
      f = at(s),
      lanes = [];
    spot(s, 0, 0, group.position);
    group.rotation.y = -f.turn;
    group.visible = false;
    for (let i = 0; i < 3; i += 1) {
      const lane = new Group();
      lane.position.x = (i - 1) * LANE;
      const paint = road.hold(new MeshStandardMaterial({ color: '#4fc3ff', roughness: 0.4, emissive: '#000000' })),
        arch = new Mesh(archShape, paint);
      arch.scale.y = 1.75;
      arch.position.y = 0.1;
      const board = new Mesh(boardShape, road.hold(new MeshBasicMaterial({ transparent: true, fog: false })));
      board.position.set(0, 4.1, 0.12);
      lane.add(arch, board);
      group.add(lane);
      lanes.push({ lane, paint, board, map: null });
    }
    road.group.add(group);
    return { s, group, lanes, q: null, done: false, glow: null, joy: 0 };
  }
  function banner(s, colour) {
    const g = new Group(),
      f = at(s);
    for (const x of [-EDGE - 0.9, EDGE + 0.9]) {
      k.drum(g, 0.22, 0.28, 6.4, '#ffffff', x, 3.2, 0, 14);
      k.ball(g, 0.36, '#ffcf2e', x, 6.5, 0);
    }
    for (let i = 0; i < 16; i += 1)
      for (let j = 0; j < 2; j += 1)
        k.box(g, 0.86, 0.72, 0.24, (i + j) % 2 ? '#ffffff' : colour, -6.45 + i * 0.86, 5.3 + j * 0.72, 0, 0.02);
    for (let i = 0; i < 12; i += 1)
      for (let j = 0; j < 2; j += 1)
        k.pane(g, 0.9, 0.02, 0.9, (i + j) % 2 ? '#ffffff' : '#24305c', -4.95 + i * 0.9, 0.05, -0.45 + j * 0.9);
    bake(g, solid, glow);
    spot(s, 0, 0, g.position);
    g.rotation.order = 'YXZ';
    g.rotation.set(f.tilt, -f.turn, 0);
    road.group.add(g);
  }
  // Stars, cones, puddles, boosts and ramps.
  const THING = {
    star: (g) => {
      const m = k.put(g, roadStar(k), '#ffd21f', 0, 1.05, 0);
      m.scale.setScalar(1.5);
    },
    cone: (g) => {
      k.cone(g, 0.42, 1.05, '#ff7a1f', 0, 0.6, 0, 16);
      k.drum(g, 0.27, 0.33, 0.2, '#ffffff', 0, 0.62, 0, 16);
      k.box(g, 1, 0.12, 1, '#ff7a1f', 0, 0.08, 0, 0.04);
    },
    puddle: (g) => {
      for (const [x, z, r] of [
        [0, 0, 1.1],
        [0.7, 0.4, 0.62],
        [-0.65, -0.35, 0.66],
      ]) {
        const m = k.drum(g, r, r, 0.03, k.paint(road.id === 'candy' ? '#7a4a2c' : '#58b9ff', true), x, 0.05, z, 26);
        m.scale.z = 1.3;
      }
    },
    boost: (g) => {
      k.box(g, 2.3, 0.06, 3, '#24305c', 0, 0.05, 0, 0.02);
      for (let i = 0; i < 3; i += 1)
        for (const s of [-1, 1]) {
          const m = k.box(g, 1.1, 0.05, 0.3, k.paint('#7dff8a', true), s * 0.4, 0.1, 0.95 - i * 0.85, 0.01);
          m.rotation.y = s * -0.6;
        }
    },
    ramp: (g) => {
      const r = new Group();
      r.rotation.x = 0.27;
      r.position.set(0, 0.72, 0);
      g.add(r);
      k.box(r, LANE * 3, 0.24, 5.6, '#ffb52e', 0, 0, 0, 0.05);
      for (let i = 0; i < 3; i += 1)
        for (const s of [-1, 1])
          for (const x of [-1, 0, 1]) {
            const m = k.box(r, 1, 0.06, 0.28, '#ffffff', x * LANE + s * 0.36, 0.14, 1.6 - i * 1.4, 0.01);
            m.rotation.y = s * -0.6;
          }
    },
  };
  function addThing({ kind, s, lane }, up = 0) {
    const g = new Group(),
      f = at(s),
      body = new Group();
    THING[kind](body);
    bake(body, solid, glow);
    g.add(body);
    spot(s, (lane - 1) * LANE, up, g.position);
    g.rotation.order = 'YXZ';
    g.rotation.set(f.tilt, -f.turn, 0);
    g.visible = false;
    road.group.add(g);
    road.things.push({ kind, s, lane, up, g, body, gone: false, v: null });
  }
  const way = (s) => {
    const f = at(s);
    return new Vector3(Math.sin(f.turn), 0, -Math.cos(f.turn));
  };
  function clear() {
    if (!road) return;
    road.group.traverse((node) => {
      if (node.userData.baked) node.geometry.dispose();
    });
    road.gates.forEach(({ lanes }) => lanes.forEach(({ map }) => map?.dispose()));
    road.kept.forEach((thing) => thing.dispose());
    road.group.removeFromParent();
    road = null;
  }

  return {
    get road() {
      return road;
    },
    sky,
    at,
    spot,
    way,
    build,
    clear,
    addThing,
  };
}
