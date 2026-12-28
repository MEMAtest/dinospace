// Pip's islands in the sea: all of them together, or one of them with a board beside it.
import { Group, Raycaster, Vector2, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { TAU } from '../worldquest/questKit.js';
import { createDino } from '../dinos/dinoActor.js';
import { buildKid } from '../worldquest/crewModels.js';
import { snapThing } from '../worldquest/questModels.js';
import { disc, plant, water } from '../dinos/jungle.js';
import { createStage, fitView, odd, smooth } from '../dinos/stage.js';
import { CELL, DRY, createBoard } from './pipBoard.js';
import { createMachine } from './pipMachines.js';
import { BLOCKS, HATS, LANDS, MAZE_LAND, buildBattery, buildBot, buildPlug } from './pipModels.js';
import { EACH, ISLES } from './pipPlan.js';

const APART = 11.4,
  LAND = 0.5, // how high an island is
  MACHINE = 0.72; // beside a board the machine is smaller, so that the board can be big
export const SPOTS = [...ISLES, 'maze'];
const SKY = ['day', 'sunset', 'night'],
  SEA = { day: '#37b6e6', sunset: '#2fbaff', night: '#3588c4' };
// Somebody comes to watch. It is another one each time.
const GUESTS = ['duck', 'cat', 'frog', 'lion', 'elephant', 'sheep', 'dinosaur', 'zebra', 'bee', 'giraffe'];

export function createPipWorld(canvas, { reduced = false, onLost } = {}) {
  const stage = createStage(canvas, { reduced, onLost, reach: 17, tick: (dt, clock) => tick(dt, clock) }),
    { scene, camera, k, solid, glow } = stage,
    board = createBoard(stage),
    free = { bottom: 0.03, top: 0.03, left: 0.02, right: 0.02 };
  let open = null,
    shape = '',
    view = null,
    next = null, // the island where Pip is waiting
    closed = [],
    guest = null;

  // ---- the sea ---------------------------------------------------------------------------------------------
  stage.sky('day');
  const sea = water(stage);
  sea.color.set('#37b6e6');
  const light = (name) => {
    stage.sky(name);
    sea.color.set(SEA[name]);
  };
  const deep = disc(stage, '#37b6e6', 0, -0.02, 0, 330);
  deep.material.dispose();
  deep.material = sea;
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * TAU + 0.1;
    stage.low.egg(
      scene,
      ['#4fa858', '#3f9a5a', '#63b85a'][i % 3],
      [Math.cos(a) * 170, -9, Math.sin(a) * 170],
      [70, 26 + odd(i) * 26, 70],
    ).castShadow = false;
  }
  const waves = Array.from({ length: 18 }, (_, i) =>
    disc(stage, '#8fdcf6', (odd(i) - 0.5) * 90, 0.0 + (i % 4) * 0.003, (odd(i + 40) - 0.5) * 90, 1.6 + odd(i + 9) * 1.4, 0.12),
  );

  // ---- the islands -------------------------------------------------------------------------------------------
  const isles = SPOTS.map((id, i) => {
    const root = new Group(),
      ground = new Group(),
      look = LANDS[i] ?? MAZE_LAND;
    k.drum(ground, 4.9, 5.5, 0.5, '#f6dfa4', 0, 0.08, 0, 44);
    k.drum(ground, 4.3, 4.6, 0.36, look.tiles[1], 0, 0.32, 0, 44);
    k.drum(ground, 5.75, 5.75, 0.02, '#a9e8fa', 0, 0.03, 0, 44).castShadow = false;
    bake(ground, solid, glow);
    root.add(ground);
    scene.add(root);
    const one = { id, root, look, shown: 1, size: 1, want: 1, lit: 0, cells: [], cloud: null, machine: null, at: new Vector3() };
    if (id === 'maze') {
      // A little board of his own, with a big pencil.
      const g = new Group();
      for (let c = 0; c < 9; c += 1) {
        if (c === 1 || c === 5) continue;
        k.box(g, 1.6, 0.5, 1.6, MAZE_LAND.tiles[c % 2], ((c % 3) - 1) * 1.7, 0.75, (Math.floor(c / 3) - 1) * 1.7, 0.14);
      }
      const pencil = new Group();
      k.drum(pencil, 0.38, 0.38, 3.6, '#ffc928', 0, 2.3, 0, 6);
      k.cone(pencil, 0.38, 0.8, '#ffe3b0', 0, 0.1, 0, 6).rotation.x = Math.PI;
      k.cone(pencil, 0.16, 0.34, '#24305c', 0, -0.14, 0, 8).rotation.x = Math.PI;
      k.drum(pencil, 0.4, 0.4, 0.5, '#ff7ab0', 0, 4.3, 0, 14);
      pencil.rotation.set(0.25, 0, -0.5);
      pencil.position.set(0.1, 1.3, 0.2);
      g.add(pencil);
      root.add(bake(g, solid, glow));
      return one;
    }
    one.machine = createMachine(stage, id);
    one.machine.root.position.y = LAND;
    root.add(one.machine.root);
    // Three places for the batteries, in front.
    const rack = new Group();
    k.box(rack, 3.1, 0.34, 1, '#24305c', 0, 0.17, 0, 0.12);
    for (let j = 0; j < EACH; j += 1) k.drum(rack, 0.42, 0.42, 0.06, '#55628f', (j - 1) * 0.98, 0.36, 0, 24);
    rack.position.set(0, LAND, 3.75);
    root.add(bake(rack, solid, glow));
    for (let j = 0; j < EACH; j += 1) {
      const cell = new Group();
      cell.add(buildBattery(k));
      bake(cell, solid, glow);
      cell.position.set((j - 1) * 0.98, LAND + 0.36, 3.75);
      cell.visible = false;
      root.add(cell);
      one.cells.push({ g: cell, pop: 1 });
    }
    // An island that is still closed sleeps under a cloud.
    const cloud = new Group();
    for (let j = 0; j < 9; j += 1)
      k.egg(
        cloud,
        j % 2 ? '#ffffff' : '#eef4ff',
        [Math.cos(j * 0.7) * 2.6, 2.4 + (j % 3) * 1.1, Math.sin(j * 0.7) * 2.3],
        [4, 2.8, 3.6],
      );
    root.add(bake(cloud, solid, glow));
    one.cloud = cloud;
    return one;
  });
  // Buoys show the way from one island to the next.
  const buoys = Array.from({ length: 24 }, (_, i) => {
    const g = new Group();
    k.ball(g, 0.3, i % 2 ? '#ff5d5d' : '#ffffff', 0, 0.12, 0);
    scene.add(bake(g, solid, glow));
    return g;
  });
  // A few green islets far away, so that the sea is not empty.
  plant(
    stage,
    Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * TAU,
        r = 62 + odd(i) * 26;
      return ['palm', Math.cos(a) * r, Math.sin(a) * r - 8, 1.3, i];
    }),
  );
  Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * TAU,
      r = 62 + odd(i) * 26;
    return disc(stage, '#f6dfa4', Math.cos(a) * r, 0.05, Math.sin(a) * r - 8, 5);
  });

  // ---- who comes to watch -----------------------------------------------------------------------------------------
  const guests = new Map(),
    stands = { t: 0, joy: 0 };
  function visit(n) {
    const id = GUESTS[n % GUESTS.length];
    if (!guests.has(id)) {
      const g = new Group();
      let one = null;
      if (id === 'dinosaur') {
        one = createDino(stage, 'babyrex', { size: 2, seed: 4 });
        one.rex = true;
        scene.add(one.body);
      } else {
        const body = buildAny(k, id);
        body.scale.multiplyScalar(1.35);
        g.add(bake(body, solid, glow));
        scene.add(g);
        one = { g };
      }
      guests.set(id, one);
    }
    guest = guests.get(id);
    stands.t = 0;
  }

  // ---- where everything is --------------------------------------------------------------------------------------
  const tall = () => stage.size.height > stage.size.width * 1.02;
  // On a telephone lying on its side there is little room, and the board matters more.
  const small = () => (!tall() && stage.size.height < 440 ? 0.5 : MACHINE);
  function layout() {
    const { width, height } = stage.size,
      aspect = width / height,
      cols = aspect > 1.95 ? 5 : aspect > 0.72 ? 3 : 2;
    isles.forEach((one, i) => {
      const row = Math.floor(i / cols),
        inRow = Math.min(cols, isles.length - row * cols),
        rows = Math.ceil(isles.length / cols),
        // Far enough apart that no machine hides the batteries of the one behind it.
        deep = APART + (cols === 2 ? 4.4 : 2.6);
      one.at.set((i % cols) * APART - ((inRow - 1) * APART) / 2, 0, (row - (rows - 1) / 2) * deep);
      one.root.position.copy(one.at);
    });
    let b = 0;
    isles.slice(0, -1).forEach((one, i) => {
      const to = isles[i + 1].at;
      for (let j = 1; j <= 3; j += 1, b += 1) {
        const t = j / 4;
        buoys[b].position.set(one.at.x + (to.x - one.at.x) * t, 0, one.at.z + (to.z - one.at.z) * t);
        buoys[b].there = isles.every(({ at }) => at.distanceTo(buoys[b].position) > 5.4);
      }
    });
    if (open === null) {
      const { at } = isles[next ?? isles.length - 1];
      board.root.position.set(at.x + 3.3, -0.05, at.z + 3.2);
      return;
    }
    // On a wide screen the machine stands beside the board, on a tall one behind it.
    const { at } = isles[open],
      p = board.puzzle();
    if (!p) return;
    if (open === isles.length - 1) board.root.position.copy(at);
    else if (tall()) board.root.position.set(at.x, 0, at.z + 5 + (p.h * CELL) / 2);
    else board.root.position.set(at.x + 1.6 + 4.7 * small() + (p.w * CELL) / 2, 0, at.z + 0.6);
  }
  function aim() {
    const { width, height } = stage.size,
      p = board.puzzle(),
      now = [width, height, open, p?.w, p?.h, ...Object.values(free)].join();
    if (now === shape) return;
    shape = now;
    layout();
    const points = [];
    let mid = new Vector3(),
      lean = 0.72,
      from = 12;
    if (open === null || !p) {
      isles.forEach(({ at, id }) => {
        for (const s of [-1, 1])
          points.push(new Vector3(at.x + s * 4.7, 0, at.z + 4.2), new Vector3(at.x + s * 2.6, id === 'maze' ? 3 : 7, at.z));
      });
      from = 25;
      if (tall()) lean = 0.86;
    } else {
      const c = board.root.position,
        w = (p.w * CELL) / 2 + 0.15,
        h = (p.h * CELL) / 2 + 0.15;
      for (const x of [-w, w]) {
        points.push(new Vector3(c.x + x, DRY, c.z + h), new Vector3(c.x + x, DRY + 1.9, c.z - h + 0.6));
      }
      lean = open === isles.length - 1 ? 1.05 : 0.92;
      if (open < isles.length - 1) {
        const { at } = isles[open];
        for (const s of [-1, 1])
          points.push(
            new Vector3(at.x + s * 3 * small(), small() * 7, at.z),
            new Vector3(at.x + s * 4 * small(), 0, at.z + 4 * small()),
          );
      }
      mid.copy(c);
    }
    view = fitView({ points, mid, way: 0, lean, aspect: width / height, free, from, to: 150 });
  }

  // ---- a battery on its way to the machine ---------------------------------------------------------------------
  const flying = Array.from({ length: 2 }, () => {
    const g = new Group();
    g.add(buildBattery(k));
    bake(g, solid, glow);
    g.visible = false;
    scene.add(g);
    return { g, t: 1, from: new Vector3(), to: new Vector3() };
  });
  let arrived = null;
  const spare = new Vector3();

  function tick(dt, clock) {
    aim();
    waves.forEach((m, i) => {
      m.position.x += dt * 0.35;
      if (m.position.x > 48) m.position.x = -48;
      m.scale.x = 1.4 + Math.sin(clock * 0.8 + i) * 0.5;
    });
    isles.forEach((one, i) => {
      const goal = open === null || open === i ? 1 : 0;
      one.shown = goal > one.shown ? Math.min(1, one.shown + dt * 2.2) : Math.max(0, one.shown - dt * 3);
      one.root.visible = one.shown > 0.01 && !(open === i && one.id === 'maze');
      if (!one.root.visible) return;
      one.size += ((open === i ? small() : 1) - one.size) * Math.min(1, dt * 4);
      one.root.scale.setScalar(smooth(one.shown) * one.size);
      if (!one.machine) return;
      const shut = closed[i];
      one.cloud.visible = Boolean(shut);
      one.machine.root.visible = !shut;
      if (shut) one.cloud.position.y = Math.sin(clock * 0.9 + i) * 0.16;
      else one.machine.tick(dt, clock, open === i);
      one.cells.forEach((cell, j) => {
        cell.g.visible = j < one.lit;
        cell.pop = Math.min(1, cell.pop + dt * 2);
        cell.g.scale.setScalar(1 + Math.sin(cell.pop * Math.PI) * 0.6);
        cell.g.position.y = LAND + 0.36 + (one.machine.running() ? Math.abs(Math.sin(clock * 3 + j)) * 0.12 : 0);
      });
    });
    buoys.forEach((g, i) => {
      g.visible = open === null && g.there === true;
      g.position.y = Math.sin(clock * 1.6 + i) * 0.07;
    });
    board.root.visible = true;
    board.tick(dt, clock);
    flying.forEach((one) => {
      if (one.t >= 1) return;
      one.t = Math.min(1, one.t + dt / (reduced ? 0.4 : 1));
      const e = smooth(one.t);
      one.g.position.lerpVectors(one.from, one.to, e);
      one.g.position.y += Math.sin(e * Math.PI) * 3.4;
      one.g.rotation.y += dt * 9;
      one.g.visible = one.t < 1;
      if (one.t < 1 || !arrived) return;
      const go = arrived;
      arrived = null;
      go();
    });
    stands.t = Math.min(1, stands.t + dt * 1.6);
    stands.joy = Math.max(0, stands.joy - dt);
    guests.forEach((one) => {
      const here = one === guest && open !== null && open < ISLES.length;
      const body = one.body ?? one.g;
      if (here) {
        const { at } = isles[open],
          side = tall() ? [3.5, 1.2] : [4 * small(), 2.6 * small()],
          hop = stands.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8)) * 0.8 : 0;
        spare.set(at.x + side[0], LAND * small() + hop, at.z + side[1]);
        const turn = tall() ? -2 : -1;
        if (one.rex) {
          Object.assign(one, { x: spare.x, y: spare.y, z: spare.z, face: turn, turn });
          one.tick(dt, clock);
          body.scale.setScalar(one.big * 0.8 * smooth(stands.t));
        } else {
          body.position.copy(spare);
          body.rotation.y = turn;
          body.scale.setScalar(Math.max(0.001, smooth(stands.t)) * 0.85 * (1 + Math.sin(clock * 2.2) * 0.015));
        }
      }
      body.visible = here;
    });
    if (view) {
      stage.look(`${open ?? 'all'}-${tall()}`, view.p, view.l, dt, { seconds: 1.2, lift: 1.5 });
      spare.copy(open === null ? spare.set(0, 0, 0) : board.root.position);
      stage.shine(spare);
    }
  }
  const ray = new Raycaster(),
    pen = new Vector2(),
    rayAt = (x, y) => {
      pen.set((x / stage.size.width) * 2 - 1, 1 - (y / stage.size.height) * 2);
      ray.setFromCamera(pen, camera);
      return ray.ray;
    };

  return {
    board,
    stage,
    // Everything in the sea again. `lit` is how many batteries each island has, `shut` which are closed.
    all({ lit, shut, wait }) {
      open = null;
      arrived = null;
      flying.forEach((one) => {
        one.t = 1;
        one.g.visible = false;
      });
      closed = shut;
      next = wait;
      shape = '';
      light('day');
      isles.forEach((one, i) => {
        one.lit = Math.min(EACH, lit[i] ?? 0);
        one.machine?.run(one.lit >= EACH, true);
      });
      // Pip waits on the island where he is needed.
      const to = next ?? isles.length - 1;
      board.lay({ w: 1, h: 1, cells: '.', start: 0, dir: 1, goal: 0, battery: 0, twin: 0 }, isles[to].look, { quick: true });
      board.alone(true);
    },
    go(isle, { round = 0, n = 0 } = {}) {
      open = isle;
      shape = '';
      const look = isles[isle].look;
      light(round ? SKY[(SKY.indexOf(look.sky) + round) % 3] : look.sky);
      visit(isle * 3 + n + round * 5);
      board.alone(false);
    },
    lay(p, more) {
      board.lay(p, isles[open].look, more);
      shape = '';
    },
    // The batteries that the robots carry fly to the machine.
    deliver(done) {
      const one = isles[open],
        slot = Math.min(EACH - 1, one.lit % EACH),
        to = one.cells[slot].g.position.clone().multiplyScalar(small()).add(one.root.position);
      board.holding().forEach((p, i) => {
        const f = flying[i];
        f.from.copy(p);
        f.to.copy(to);
        f.t = 0;
      });
      board.empty();
      arrived = () => {
        one.cells[slot].pop = 0;
        one.lit = slot + 1;
        stage.burst(spare.copy(to).setY(to.y + 0.6), 18, { speed: 4 });
        done();
      };
    },
    lit(isle, n) {
      isles[isle].lit = n;
    },
    start(isle, quick) {
      isles[isle].machine.run(true, quick);
      isles[isle].machine.party();
    },
    party(isle) {
      isles[isle].machine?.party();
    },
    cheer(seconds) {
      board.cheer(seconds);
      stands.joy = seconds ?? 1.6;
    },
    wear: (n) => board.wear(HATS[n % HATS.length]),
    under(now) {
      Object.assign(free, now);
      shape = '';
    },
    settled: () => stage.settled(),
    touch: (x, y) => {
      const hit = board.touch(rayAt(x, y));
      if (!hit || open === null || open >= ISLES.length) return hit;
      // Close to the machine itself.
      const p = stage.project(spare.copy(isles[open].at).setY(3.6)),
        edge = stage.project(spare.copy(isles[open].at).add(new Vector3(3, 3.6, 0)));
      return { ...hit, machine: hit.cell === null && Math.hypot(p.x - x, p.y - y) < Math.abs(edge.x - p.x) };
    },
    find: (c) => stage.project(board.spot(c)),
    bot: () => stage.project(board.bot().setY(1.6)),
    where(i) {
      const { at } = isles[i],
        list = [
          [-4.8, 0, 4.4],
          [4.8, 0, 4.4],
          [-3, 6, 0],
          [3, 6, 0],
        ].map(([x, y, z]) => stage.project(new Vector3(at.x + x, y, at.z + z))),
        xs = list.map((p) => p.x),
        ys = list.map((p) => p.y);
      return {
        x: Math.min(...xs),
        y: Math.min(...ys),
        w: Math.max(...xs) - Math.min(...xs),
        h: Math.max(...ys) - Math.min(...ys),
      };
    },
    // Little pictures for the buttons of the maze.
    picture(kind) {
      const url = snapThing(stage.renderer, k, `pip-${kind}`, {
        ratio: stage.ratio(),
        px: 180,
        build: () => {
          const g = new Group();
          if (kind === 'tree') BLOCKS.tree(k, g);
          else if (kind === 'battery') g.add(buildBattery(k));
          else if (kind === 'pip') g.add(buildBot(k, 'pip'));
          else if (kind === 'amari' || kind === 'askia') g.add(buildKid(k, kind));
          else if (kind === 'plug') g.add(buildPlug(k)).rotation.x = 0.9;
          else {
            k.box(g, 1.92, 0.7, 1.92, kind === 'sea' ? '#37b6e6' : MAZE_LAND.edge, 0, 0, 0, 0.16);
            k.box(g, 1.94, 0.3, 1.94, kind === 'sea' ? '#8fdcf6' : MAZE_LAND.tiles[0], 0, 0.36, 0, 0.14);
            g.rotation.x = 0.5;
          }
          return new Group().add(g);
        },
      });
      stage.renderer.setClearColor('#000000', 1);
      return url;
    },
    state: () => ({ open, ...board.state(), busy: board.busy(), ratio: stage.ratio(), lit: isles.map((one) => one.lit) }),
    dispose() {
      guests.forEach((one) => one.leave?.());
      stage.dispose();
    },
  };
}
