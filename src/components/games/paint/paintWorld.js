import { Group, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { clamp, createStage, fitView, lerp, smooth } from '../dinos/stage.js';
import { hexOf } from '../art/paintMixer.js';
import { createToy } from './paintToys.js';
import {
  SHELVES,
  STAND,
  TABLE,
  WALL,
  buildPot,
  buildRoom,
  buildSpoon,
  buildStand,
  buildTable,
  createBowl,
  createBrush,
  createDrop,
} from './paintProps.js';

const LIGHT = { top: '#fff0cf', low: '#fff0cf', fog: '#fff0cf', air: ['#ffffff', '#e6c9a0', 1.75], sun: ['#fff2d6', 2.3] },
  STIRS = 7, // how far the spoon must go round
  ENOUGH = 0.84, // so much paint, and the rest paints itself
  SPEED = 0.75, // seconds for a drop
  FRIENDS = new Set(['cat', 'frog', 'fox', 'pig']);

// The paint shop. It shows things and tells what the finger did; paintGame.js decides what it means.
export function createPaintWorld(canvas, { reduced = false, onLost, on } = {}) {
  let mode = 'pots', // pots, pouring, stir, oops, paint, party
    toy = null,
    job = null,
    old = [],
    pots = [],
    flying = null,
    stirred = 0,
    spoonAt = null,
    brushAt = null,
    resting = 0,
    joy = 0,
    shake = 0,
    came = 1, // how far the toy has come in
    wash = 0,
    views = new Map(),
    room = {},
    face = 0,
    aside = 0, // on an upright screen the bowl moves away while he paints
    last = null, // where the finger was
    shown = '';
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 13 }),
    { scene, size, camera, k, solid, glow, burst } = stage,
    put = (build, ...rest) => {
      const g = bake(build(k, ...rest), solid, glow);
      scene.add(g);
      return g;
    },
    ray = new Raycaster(),
    plane = new Plane(),
    p = new Vector3(),
    q = new Vector3(),
    spot = new Vector2();
  stage.sky('paint', LIGHT);
  scene.fog.near = 90;
  put(buildRoom);
  const stand = put(buildStand),
    table = put(buildTable),
    spoon = put(buildSpoon),
    bowl = createBowl(stage),
    brush = createBrush(stage),
    drop = createDrop(stage),
    holder = new Group();
  scene.add(bowl.g, brush.g, drop.g, holder);
  brush.g.visible = false;

  const tall = () => size.width < size.height;
  const TOY = new Vector3(),
    BOWL = new Vector3();
  const potSpot = (i, out) => {
    const n = pots.length;
    if (!tall()) return out.set((i - (n - 1) / 2) * Math.min(1.5, 11 / n), 0, 4.2);
    const rows = n > 4 ? 2 : 1,
      each = Math.ceil(n / rows),
      row = Math.floor(i / each),
      many = row ? n - each : each;
    return out.set(((i % each) - (many - 1) / 2) * 1.55, 0, 5 + row * 1.5);
  };
  function lay() {
    const up = tall();
    TOY.set(up ? 0 : 2.7, 0, up ? -1.9 : 0);
    BOWL.set(up ? 0 : -2.9, TABLE, up ? 2.3 : 0.9);
    stand.position.copy(TOY);
    table.position.copy(BOWL).setY(0);
    bowl.g.position.copy(BOWL);
    pots.forEach((pot, i) => pot.home.copy(potSpot(i, p)));
    // The newest stand on the lower shelf, where he sees them best. Each toy keeps its own place along the shelf.
    const each = up ? 3 : 4;
    old.forEach((one, i) => {
      const row = Math.floor((old.length - 1 - i) / each),
        at = (((job.n - old.length + i) % each) + each) % each;
      one.box.visible = row < 2;
      // On a wide screen a little to the left, clear of the toy on the stand
      one.box.position.set((at - (each - 1) / 2) * (up ? 1.9 : 2.15) - (up ? 0 : 0.8), SHELVES[row % 2], WALL + 0.72);
    });
    views = new Map();
  }
  const leave = (one) => {
    unbake(one.toy.g);
    one.box.removeFromParent();
  };
  function open({ job: next, shelf }) {
    if (toy) {
      unbake(toy.g);
      toy.g.removeFromParent();
    }
    pots.forEach(({ g }) => {
      unbake(g);
      g.removeFromParent();
    });
    // The toys he painted before stand on the shelves. The ones that are there already stay.
    const want = stage.light ? shelf.slice(-4) : shelf,
      keep = new Map(old.map((one) => [one.key, one]));
    old = want.map(([id, hex], i) => {
      const key = `${id}${hex}${want.length - i}`;
      const was = [...keep.values()].find((one) => one.id === id && one.hex === hex);
      if (was) {
        keep.delete(was.key);
        was.key = key;
        return was;
      }
      const made = createToy(stage, id),
        box = new Group();
      made.whole(hex);
      made.tick(0);
      box.add(made.g);
      box.scale.setScalar(0.5);
      box.rotation.y = -Math.PI / 2 + 0.75;
      scene.add(box);
      return { key, id, hex, toy: made, box };
    });
    keep.forEach(leave);
    job = next;
    toy = createToy(stage, job.toy);
    holder.add(toy.g);
    face = FRIENDS.has(job.toy) ? -1.12 : -0.62;
    holder.rotation.y = face;
    pots = job.pots.map((name) => ({ name, hex: hexOf(name), g: put(buildPot, hexOf(name)), home: new Vector3(), hop: 0 }));
    mode = 'pots';
    came = reduced ? 1 : 0;
    flying = null;
    stirred = joy = shake = wash = 0;
    spoonAt = brushAt = null;
    brush.g.visible = false;
    bowl.clear();
    lay();
    pots.forEach((pot) => pot.g.position.copy(pot.home));
  }

  // ---- what the game asks for -----------------------------------------------------------------------------
  function pour(i, second, result) {
    const pot = pots[i];
    pot.hop = 1;
    drop.dip(pot.hex);
    drop.g.visible = true;
    flying = { pot, second, t: 0, result };
    mode = 'pouring';
  }
  const land = () => {
    const { pot, second, result } = flying;
    flying = null;
    drop.g.visible = false;
    bowl.add(pot.hex, second);
    if (second) {
      bowl.will(result);
      stirred = 0;
    }
    burst(p.copy(BOWL).setY(BOWL.y + 1), 14, { speed: 3, colours: [pot.hex], life: 0.6, size: 0.9 });
    mode = second ? 'stir' : 'pots';
    on('landed', { second });
  };
  const oops = () => {
    mode = 'oops';
    shake = 1;
    wash = 1.5;
  };
  // Only tipped out: the toy has not said no.
  const tip = () => {
    mode = 'oops';
    wash = 0.9;
  };
  const load = (hex) => {
    mode = 'paint';
    last = null; // the finger that stirred does not paint; he takes the brush himself
    toy.dip(hex);
    brush.dip(hex);
    brush.g.visible = true;
    brushAt = null;
  };
  const party = () => {
    mode = 'party';
    joy = 3.4;
    brush.g.visible = false;
    burst(p.copy(TOY).setY(3), 60, { speed: 7, life: 1.3 });
  };

  // ---- the finger -----------------------------------------------------------------------------------------
  const aim = (x, y) => ray.setFromCamera(spot.set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera);
  function stirTo(x, y, tap) {
    aim(x, y);
    plane.set(q.set(0, 1, 0), -(BOWL.y + bowl.level));
    if (!ray.ray.intersectPlane(plane, p)) return;
    p.sub(BOWL);
    const far = Math.hypot(p.x, p.z),
      most = 0.82;
    if (far > most) p.multiplyScalar(most / far);
    const was = spoonAt;
    spoonAt = new Vector3(p.x, 0, p.z);
    if (!was) return;
    // A tap moves the spoon too, but stirring is what does it.
    const moved = Math.min(tap ? 0.25 : 0.9, was.distanceTo(spoonAt));
    if (!moved) return;
    stirred += moved;
    bowl.stir(moved * 1.5, Math.min(1, Math.max(0, stirred / STIRS - 0.12) * 1.14));
    on('stirring', moved);
    if (stirred >= STIRS) {
      mode = 'busy';
      burst(p.copy(BOWL).setY(BOWL.y + 1.1), 26, { speed: 4 });
      on('stirred');
    }
  }
  function paintTo(x, y, from) {
    const steps = from ? Math.min(12, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (size.height * 0.035))) : 1;
    let more = 0;
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      aim(from ? lerp(from[0], x, t) : x, from ? lerp(from[1], y, t) : y);
      more += toy.brush(ray.ray, 0.62);
    }
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(q).negate(), p.copy(TOY).setY(1.9).addScaledVector(q, 1.5));
    if (ray.ray.intersectPlane(plane, p)) brushAt = p.clone();
    if (more) on('painting', more);
    if (toy.done() >= ENOUGH) {
      toy.fill();
      mode = 'busy';
      on('painted');
    }
  }
  const down = (x, y) => {
    last = [x, y];
    if (mode === 'stir') stirTo(x, y, true);
    if (mode === 'paint') paintTo(x, y, null);
  };
  const move = (x, y) => {
    if (!last) return;
    if (mode === 'stir') stirTo(x, y);
    else if (mode === 'paint') paintTo(x, y, last);
    last = [x, y];
  };
  const up = () => {
    last = null;
  };
  // One press of a keyboard or a switch does a good part of the work.
  function step() {
    if (mode === 'stir') {
      const a = stirred * 1.3;
      for (let i = 1; i < 6 && mode === 'stir'; i += 1) {
        const at = stage.project(p.set(BOWL.x + Math.cos(a + i) * 0.7, BOWL.y + bowl.level, BOWL.z + Math.sin(a + i) * 0.7));
        stirTo(at.x, at.y);
      }
    } else if (mode === 'paint')
      for (let i = 0; i < 5 && mode === 'paint'; i += 1) {
        const at = toy.bare(q);
        if (!at) break;
        const s = stage.project(at);
        paintTo(s.x, s.y, null);
      }
  }

  // ---- the camera -----------------------------------------------------------------------------------------
  const corner = (x0, x1, y0, y1, z0, z1) =>
    [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => new Vector3(x, y, z))));
  const near = () => mode === 'paint' || mode === 'party' || (mode === 'busy' && brush.g.visible);
  function wanted() {
    const close = near(),
      key = `${close}-${size.width}x${size.height}-${JSON.stringify(room)}`;
    if (!views.has(key)) {
      const up = tall(),
        free = { top: room.top ?? 0.04, bottom: room.bottom ?? 0.03, left: 0.02, right: 0.02 },
        ends = pots.map(({ home }) => home),
        back = Math.max(...ends.map(({ z }) => z)),
        side = Math.max(...ends.map(({ x }) => x)) + 0.62;
      const points = close
        ? corner(TOY.x - 2.3, TOY.x + 2.3, 0.3, 4.2, -0.6 + TOY.z, 1.6 + TOY.z)
        : [
            ...corner(-side, side, 0, 1.15, back - 0.4, back + 0.5),
            ...corner(TOY.x - 2.2, TOY.x + 2.2, 0.4, 3.9, TOY.z, TOY.z),
            // The toys on the lower shelf
            ...corner(up ? -2.5 : -4.4, up ? 2.5 : 4.4, SHELVES[0], SHELVES[0] + 1.45, WALL + 0.72, WALL + 0.72),
            ...corner(BOWL.x - 1.9, BOWL.x + 1.9, 0.4, 2, BOWL.z, BOWL.z),
          ];
      views.set(
        key,
        fitView({
          points,
          mid: close ? p.copy(TOY).setY(2).clone() : new Vector3(0, 1.6, 1),
          way: 0,
          lean: close ? 0.2 : up ? 0.6 : 0.36,
          fov: camera.fov,
          aspect: size.width / size.height,
          free,
          from: 6,
        }),
      );
    }
    return views.get(key);
  }
  let form = '';
  function tick(dt, clock) {
    if (!toy) return;
    const now = `${size.width}x${size.height}`;
    if (now !== form) {
      form = now;
      lay();
    }
    const calm = reduced ? 0 : 1;
    came = Math.min(1, came + dt / 0.9);
    joy = Math.max(0, joy - dt);
    shake = Math.max(0, shake - dt);
    const inside = smooth(came),
      jump = joy > 0 ? Math.abs(Math.sin(joy * 5.2)) * 0.5 * Math.min(1, joy) * calm : 0;
    holder.position.set(TOY.x + (1 - inside) * 9, STAND + jump + Math.sin(inside * Math.PI) * 0.5, TOY.z);
    const turn = face + (mode === 'party' ? smooth(1 - clamp(joy / 3.4, 0, 1)) * Math.PI * 2 * calm : 0);
    holder.rotation.y = turn + Math.sin(shake * 22) * 0.22 * shake * calm;
    const lively = mode === 'party' ? 1.5 : 0.5;
    toy.parts.forEach((part) => {
      const { swing: s, roll, arm } = part.userData;
      if (roll || !s) {
        if (roll) part.rotation.z = -clock * (mode === 'party' ? 7 : came < 1 ? 8 : 0) * calm;
      } else if (mode === 'party' && arm) part.rotation.x = -arm * (2.2 + Math.sin(clock * 8 + arm) * 0.35);
      else part.rotation[s[0]] = Math.sin(clock * s[2] * lively + s[3]) * s[1] * (mode === 'party' ? 0.55 : 0.4) * calm;
    });
    toy.tick(dt);
    pots.forEach((pot, i) => {
      pot.hop = Math.max(0, pot.hop - dt * 2.4);
      const ask = pot.ask ? Math.abs(Math.sin(clock * 3.4)) * 0.24 * calm : 0;
      pot.g.position.copy(pot.home);
      pot.g.position.y += Math.sin(pot.hop * Math.PI) * 0.5 + ask;
      pot.g.rotation.y = Math.sin(clock * 0.7 + i) * 0.06 * calm;
      pot.g.rotation.z = -Math.sin(pot.hop * Math.PI) * 0.3 * Math.sign(BOWL.x - pot.home.x || 1);
    });
    if (flying) {
      flying.t += dt / (reduced ? 0.1 : SPEED);
      const from = flying.pot.home;
      drop.parts.forEach((m, i) => {
        const t = clamp(flying.t - i * 0.07, 0, 1);
        m.position.set(
          lerp(from.x, BOWL.x, t),
          lerp(1.1, BOWL.y + 0.5, t) + Math.sin(t * Math.PI) * 2.2,
          lerp(from.z, BOWL.z, t),
        );
      });
      if (flying.t >= 1) land();
    }
    if (wash) {
      wash = Math.max(0, wash - dt);
      if (wash < 0.7) bowl.empty();
      if (!wash) {
        mode = 'pots';
        on('washed');
      }
    }
    aside = clamp(aside + (near() && tall() ? dt : -dt) / (reduced ? 0.01 : 0.9), 0, 1);
    const gone = smooth(aside) * 9;
    table.position.x = bowl.g.position.x = BOWL.x - gone;
    bowl.tick(dt, clock);
    // The spoon leans in the bowl, and goes where the finger goes.
    const busy = mode === 'stir' || (mode === 'busy' && !brush.g.visible);
    const rest = busy ? spoonAt : null;
    q.copy(BOWL).add(p.set((rest?.x ?? 0.5) - gone, 0.12, rest?.z ?? -0.3));
    spoon.position.lerp(q, aside ? 1 : Math.min(1, dt * 16));
    spoon.rotation.z = lerp(spoon.rotation.z, rest ? -rest.x * 0.35 : -0.5, Math.min(1, dt * 8));
    spoon.rotation.x = lerp(spoon.rotation.x, rest ? rest.z * 0.3 : -0.16, Math.min(1, dt * 8));
    if (brush.g.visible) {
      resting = brushAt && last ? 0 : resting + dt;
      if (brushAt && resting < 1.4) q.copy(brushAt);
      else q.set(TOY.x + (tall() ? 1.5 : 2.5), 0.8 + Math.sin(clock * 2) * 0.08 * calm, TOY.z + 2);
      brush.g.position.lerp(q, Math.min(1, dt * 18));
    }
    const view = wanted();
    stage.look(`${near()}-${now}`, view.p, view.l, dt, { seconds: 1, lift: 0.2 });
    stage.shine(p.set(0, 0, 0));
    // Where the pots are on the screen, for the buttons that lie over them.
    const ready = stage.settled() && came >= 1,
      key = `${ready}-${mode}-${now}-${JSON.stringify(room)}-${job.n}`;
    if (key !== shown) {
      shown = key;
      on('places', ready && !near() ? places() : []);
    }
  }
  const places = () =>
    [...pots, { name: 'Bowl', home: BOWL }].map(({ name, home }) => {
      const a = stage.project(p.copy(home)),
        b = stage.project(p.copy(home).setY(home.y + 1.25)),
        w = stage.project(p.copy(home).setX(home.x + (home === BOWL ? 1.3 : 0.62)));
      return { name, x: a.x, y: (a.y + b.y) / 2, high: Math.abs(a.y - b.y) * 1.15, wide: Math.abs(w.x - a.x) * 2.1 };
    });
  return {
    open,
    pour,
    oops,
    tip,
    load,
    party,
    down,
    move,
    up,
    step,
    ask: (name) => pots.forEach((pot) => (pot.ask = pot.name === name)),
    target() {
      if (mode === 'stir') {
        const a = stage.project(p.copy(BOWL).add(q.set(-0.8, bowl.level, 0.1))),
          b = stage.project(p.copy(BOWL).add(q.set(0.8, bowl.level, 0.1)));
        return { ...a, to: b };
      }
      const at = mode === 'paint' && toy.bare(q);
      if (!at) return null;
      const a = stage.project(at),
        mid = stage.project(p.copy(TOY).setY(STAND + toy.high / 2));
      return { ...a, to: { x: lerp(a.x, mid.x, 0.8) + 30, y: lerp(a.y, mid.y, 0.8) } };
    },
    under(next) {
      room = next;
      views = new Map();
    },
    settled: () => stage.settled() && came >= 1,
    state: () => ({ mode, done: toy?.done(), stirred, level: bowl.level, shelf: old.length, calls: stage.renderer.info.render }),
    bare: () => {
      const at = toy.bare(q);
      return at && stage.project(at);
    },
    dispose() {
      old.forEach(leave);
      stage.dispose();
    },
  };
}
