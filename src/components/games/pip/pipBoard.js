// The board in the sea: blocks that come up, what stands on them, and the two robots that drive over it.
// Everything is measured in squares from the middle of the board; one square is CELL wide.
import { CircleGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { smooth } from '../dinos/stage.js';
import { BLOCKS, HATS, HAT_BUILD, buildBattery, buildBot, buildPlug, buildRing, buildSign } from './pipModels.js';

const rowOf = (p, c) => Math.floor(c / p.w),
  colOf = (p, c) => c % p.w,
  isGround = (p, c) => p.cells[c] === '.';

export const CELL = 2,
  DRY = 0.55; // how high the blocks stand out of the sea
const MOST_CELLS = 35,
  BOT = 1.32;
export const angleOf = (dir) => [Math.PI / 2, 0, -Math.PI / 2, Math.PI][dir];
const WAY = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const near = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createBoard(stage) {
  const { k, solid, glow, reduced } = stage,
    root = new Group(),
    shapes = new Map(),
    spot = new Vector3(),
    say = { step: null, end: null };
  stage.scene.add(root);
  let p = null,
    land = null,
    age = 9,
    quickly = false,
    alone = false, // only Pip, on his island
    facing = false; // he shows which way he will go
  const made = (id, build) => {
    if (!shapes.has(id)) {
      const g = new Group();
      build(g);
      shapes.set(id, bake(g, solid, glow));
    }
    return shapes.get(id);
  };
  const middle = (c) => [(colOf(p, c) - (p.w - 1) / 2) * CELL, (rowOf(p, c) - (p.h - 1) / 2) * CELL];

  // ---- blocks and trees ---------------------------------------------------------------------------------
  const tiles = Array.from({ length: MOST_CELLS }, () => {
      const g = new Group();
      g.visible = false;
      root.add(g);
      return { g, floor: null, block: null, up: 0, wait: 0, shake: 0, press: 0, id: '' };
    }),
    tileShape = (colour, edge) =>
      made(`tile${colour}${edge}`, (g) => {
        k.box(g, 1.92, 1.2, 1.92, edge, 0, -0.72, 0, 0.16);
        k.box(g, 1.94, 0.3, 1.94, colour, 0, -0.15, 0, 0.14);
      });
  function dress(tile, c) {
    const dark = (colOf(p, c) + rowOf(p, c)) % 2,
      block = p.cells[c] === '#',
      id = `${land.tiles[dark]}${land.edge}${block ? land.block : ''}`;
    if (tile.id === id) return;
    tile.id = id;
    tile.g.clear();
    tile.g.add(tileShape(land.tiles[dark], land.edge).clone());
    tile.block = null;
    if (block) {
      tile.block = made(`block-${land.block}`, (g) => BLOCKS[land.block](k, g)).clone();
      tile.g.add(tile.block);
    }
  }

  // ---- things ----------------------------------------------------------------------------------------------
  const plugs = ['#ffc928', '#ff9d2e'].map((colour) => {
      const g = new Group();
      g.add(made(`plug${colour}`, (one) => one.add(buildPlug(k, colour))).clone());
      root.add(g);
      return g;
    }),
    halo = stage.own(new MeshBasicMaterial({ color: '#fff6a8', transparent: true, opacity: 0.6, depthWrite: false })),
    round = stage.own(new CircleGeometry(1, 40)),
    halos = plugs.map((g) => {
      const m = new Mesh(round, halo);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.03;
      g.add(m);
      return m;
    }),
    cell = made('battery', (g) => g.add(buildBattery(k))).clone(),
    signs = [],
    dot = stage.own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })),
    dots = Array.from({ length: 30 }, () => {
      const m = new Mesh(round, dot);
      m.rotation.x = -Math.PI / 2;
      m.scale.setScalar(0.2);
      m.visible = false;
      root.add(m);
      return m;
    });
  root.add(cell);
  let lying = null, // the square where the battery lies
    trail = 0;
  function signAt(i) {
    if (!signs[i]) {
      const g = new Group(),
        plate = made('sign', (one) => one.add(buildSign(k))).clone();
      g.add(plate);
      root.add(g);
      signs[i] = { g, c: 0, dir: 0, turn: 0, hop: 0 };
    }
    return signs[i];
  }

  // ---- Pip and Pop --------------------------------------------------------------------------------------------
  const bots = ['pip', 'pop'].map((who) => {
    const body = new Group(),
      model = buildBot(k, who),
      hats = new Map(),
      head = new Group(),
      load = made('battery', () => {}).clone(),
      ring = made('ring', (g) => g.add(buildRing(k))).clone(),
      // Which way he will go: an arrow on the ground in front of him.
      way = made('way', (g) => {
        for (const [colour, r, y] of [
          ['#24305c', 0.15, 0.06],
          ['#ffe14d', 0.1, 0.14],
        ])
          for (const s of [-1, 1]) k.limb(g, colour, [0.55, y, s * 0.72], [1.22, y, 0], r);
      }).clone();
    bake(model, solid, glow);
    head.position.y = 1.44;
    load.scale.setScalar(0.62);
    ring.position.y = 0.45;
    body.add(model, head, load, ring, way);
    body.scale.setScalar(BOT);
    root.add(body);
    return {
      who,
      body,
      model,
      head,
      hats,
      load,
      ring,
      way,
      x: 0,
      y: 0,
      z: 0,
      turn: 0,
      want: 0,
      lean: 0,
      joy: 0,
      swim: 0,
      has: false,
      used: false,
      squash: 0,
    };
  });
  function wear(id) {
    bots.forEach((bot) => {
      const hat = bot.who === 'pip' ? id : 'aerial';
      if (!bot.hats.has(hat)) {
        const g = new Group();
        HAT_BUILD[hat](k, g, bot.who);
        bot.hats.set(hat, bake(g, solid, glow));
        bot.head.add(g);
      }
      bot.hats.forEach((g, name) => (g.visible = name === hat));
      bot.tall = hat === 'aerial' ? 0.3 : hat === 'bow' ? 0.2 : 0.62;
    });
  }
  wear(HATS[0]);
  const stand = (c) => [c, c + (p?.twin ?? 0)];
  function rest(bot) {
    bot.y = DRY;
    bot.lean = bot.swim = 0;
    // Where it does not matter which way he looks, he looks at the child.
    bot.want = facing ? angleOf(p.dir) : -Math.PI / 2;
  }
  function start(quick) {
    stand(p.start).forEach((c, i) => {
      const bot = bots[i];
      bot.used = i === 0 || p.twin > 0;
      const [x, z] = middle(c);
      bot.has = p.battery === null;
      if (quick || !bot.used) Object.assign(bot, { x, z });
      else if (Math.hypot(bot.x - x, bot.z - z) > 0.1) bot.fly = { t: 0, x: bot.x, y: bot.y, z: bot.z, to: [x, z] };
      rest(bot);
      if (quick) bot.turn = bot.want;
    });
    lying = p.battery;
    cell.scale.setScalar(1.12);
  }

  // ---- what happens, one thing after another -------------------------------------------------------------------
  const LONG = { go: 0.44, turn: 0.34, jump: 0.66, bonk: 0.85, splash: 1.25 };
  let list = [],
    now = null;
  function begin() {
    const ev = list.shift();
    now = ev ? { ev, t: 0, hit: false, from: bots.map(({ x, z, turn }) => ({ x, z, turn })) } : null;
    if (!ev) {
      const { end } = say;
      say.end = null;
      end?.();
      return;
    }
    say.step?.(ev);
    bots.forEach((bot) => (bot.want = near(bot.turn, angleOf(ev.dir))));
  }
  function mark(x, z) {
    const m = dots[trail % dots.length];
    m.visible = true;
    m.position.set(x, DRY + 0.04 + (trail % 5) * 0.004, z);
    trail += 1;
  }
  function act(dt) {
    const { ev, from } = now;
    now.t += dt / LONG[ev.how];
    const t = Math.min(1, now.t),
      [dx, dz] = WAY[ev.dir],
      far = ev.how === 'jump' ? 2 : 1;
    bots.forEach((bot, i) => {
      if (!bot.used) return;
      const how = ev.how === 'turn' ? 'turn' : (ev.all?.[i]?.how ?? ev.how);
      bot.turn = from[i].turn + (bot.want - from[i].turn) * smooth(Math.min(1, t * 2.4));
      if (how === 'go') {
        const e = far === 2 ? t : smooth(t);
        bot.x = from[i].x + dx * CELL * far * e;
        bot.z = from[i].z + dz * CELL * far * e;
        bot.y = DRY + (far === 2 ? Math.sin(t * Math.PI) * 2 : Math.sin(t * Math.PI) * 0.1);
        bot.roll = (dt / LONG[ev.how]) * far * 7;
        bot.squash = far === 2 ? Math.sin(t * Math.PI * 2) * -0.12 : 0;
      } else if (how === 'bonk') {
        // Against the tree and back again, a bit dizzy.
        const e = t < 0.3 ? t / 0.3 : Math.max(0, 1 - (t - 0.3) / 0.3);
        bot.x = from[i].x + dx * 0.72 * e;
        bot.z = from[i].z + dz * 0.72 * e;
        bot.lean = t > 0.3 ? Math.sin(t * 26) * 0.28 * (1 - t) : 0;
        if (t >= 0.3 && !now.hit) {
          now.hit = true;
          const c = ev.from + i * p.twin,
            to = c + dx + dz * p.w,
            tile = tiles[to];
          if (tile) tile.shake = 1;
          stage.burst(spot.set(bot.x + dx * 0.7, DRY + 1.6, bot.z + dz * 0.7).add(root.position), 9, {
            speed: 3.4,
            colours: ['#ffd23c', '#ffffff'],
            size: 0.9,
          });
          say.hit?.('bonk');
        }
      } else if (how === 'splash') {
        // A little hop off the edge, under the water, and up again in a swimming ring.
        const e = Math.min(1, t / 0.42);
        bot.x = from[i].x + dx * CELL * far * e;
        bot.z = from[i].z + dz * CELL * far * e;
        bot.y = t < 0.42 ? DRY + Math.sin(e * Math.PI) * 0.7 * far - e * 1.6 : -1.05 + Math.min(1, (t - 0.42) / 0.3) * 0.62;
        if (t >= 0.42 && !now.hit) {
          now.hit = true;
          bot.swim = 1;
          stage.burst(spot.set(bot.x, 0.2, bot.z).add(root.position), 24, {
            speed: 5,
            colours: ['#ffffff', '#9fe4ff', '#5cc9f5'],
            size: 1.2,
            up: 1.5,
          });
          say.hit?.('splash');
        }
      }
    });
    if (now.t < 1) return;
    bots.forEach((bot, i) => {
      if (!bot.used) return;
      bot.squash = 0;
      if (ev.how === 'go' || ev.how === 'jump') {
        const [x, z] = middle(ev.at + i * p.twin);
        Object.assign(bot, { x, z, y: DRY });
        mark(x, z);
      }
    });
    if (ev.took) {
      lying = null;
      bots.forEach((bot) => (bot.has = true));
      stage.burst(spot.set(bots[0].x, DRY + 1.8, bots[0].z).add(root.position), 16, { speed: 4 });
    }
    begin();
  }

  return {
    root,
    middle,
    puzzle: () => p,
    busy: () => Boolean(now) || bots.some((bot) => bot.fly),
    spot: (c, up = 0) => {
      const [x, z] = middle(c);
      return new Vector3(x, DRY + up, z).add(root.position);
    },
    bot: () => new Vector3(bots[0].x, bots[0].y, bots[0].z).add(root.position),
    // Puts a new puzzle in the sea. `show` when it matters which way he looks.
    lay(puzzle, look, { signs: list0 = [], show = false, quick = false } = {}) {
      p = puzzle;
      land = look;
      facing = show;
      quickly = quick || reduced;
      list = [];
      now = null;
      say.step = say.end = null;
      dots.forEach((m) => (m.visible = false));
      trail = 0;
      tiles.forEach((tile, c) => {
        const there = c < p.w * p.h && p.cells[c] !== '~';
        tile.on = there;
        if (!there) {
          if (!quick) tile.up = 0;
          return;
        }
        dress(tile, c);
        const [x, z] = middle(c);
        tile.g.position.set(x, 0, z);
        tile.wait = quick ? 0 : 0.04 * (Math.abs(colOf(p, c) - colOf(p, p.start)) + Math.abs(rowOf(p, c) - rowOf(p, p.start)));
        if (!quick) tile.up = 0;
      });
      if (!quick) age = 0;
      stand(p.goal).forEach((c, i) => {
        plugs[i].visible = i === 0 || p.twin > 0;
        if (!plugs[i].visible) return;
        const [x, z] = middle(c);
        plugs[i].position.set(x, DRY, z);
      });
      signs.forEach(({ g }) => (g.visible = false));
      list0.forEach(({ c, dir }, i) => {
        const one = signAt(i),
          [x, z] = middle(c);
        Object.assign(one, { c, dir, turn: angleOf(dir) });
        one.g.visible = true;
        one.g.position.set(x, DRY, z);
      });
      start(true);
    },
    turnSign(i, dir) {
      const one = signs[i];
      one.dir = dir;
      one.hop = 1;
      // Always on round the clock, so that he sees it go.
      const to = angleOf(dir);
      while (one.turn <= to + 0.01) one.turn += Math.PI * 2;
      one.to = to;
    },
    // Plays a list from the rules. `step` is told as each thing begins, `end` when it is all over.
    run(events, { step, end, hit }) {
      dots.forEach((m) => (m.visible = false));
      trail = 0;
      bots.forEach((bot) => (bot.fly = null));
      start(true);
      Object.assign(say, { step, end, hit });
      list = [...events];
      begin();
    },
    // Everybody back to where they began.
    home() {
      list = [];
      now = null;
      say.step = say.end = null;
      start(false);
    },
    // The battery has gone to the machine.
    empty: () => bots.forEach((bot) => (bot.has = false)),
    holding: () => bots.filter((bot) => bot.used).map((bot) => new Vector3(bot.x, bot.y + 2.6, bot.z).add(root.position)),
    cheer: (seconds = 1.6) => bots.forEach((bot) => (bot.joy = seconds)),
    wear,
    alone(yes) {
      alone = yes;
    },
    // The square under a touch, and the sign if one is close by.
    touch(ray) {
      if (!p || Math.abs(ray.direction.y) < 0.01) return null;
      const t = (root.position.y + DRY - ray.origin.y) / ray.direction.y,
        x = (ray.origin.x + ray.direction.x * t - root.position.x) / CELL + (p.w - 1) / 2,
        z = (ray.origin.z + ray.direction.z * t - root.position.z) / CELL + (p.h - 1) / 2,
        col = Math.round(x),
        row = Math.round(z),
        cellAt = col >= 0 && row >= 0 && col < p.w && row < p.h ? row * p.w + col : null;
      let sign = null,
        best = 1.25;
      signs.forEach((one, i) => {
        if (!one.g.visible) return;
        const far = Math.hypot(colOf(p, one.c) - x, rowOf(p, one.c) - z);
        if (far < best) {
          best = far;
          sign = i;
        }
      });
      const pip = Math.hypot(bots[0].x / CELL + (p.w - 1) / 2 - x, bots[0].z / CELL + (p.h - 1) / 2 - (z + 0.35)) < 0.7;
      return { cell: cellAt, sign, pip };
    },
    state: () => ({
      bots: bots.map(({ x, z, has, used, swim }) => ({ x, z, has, used, swim })),
      lying,
      signs: signs.map(({ c, dir, g }) => ({ c, dir, on: g.visible })),
    }),
    tick(dt, clock) {
      if (!p) return;
      age += dt;
      tiles.forEach((tile, c) => {
        const go = tile.on ? (age > tile.wait || quickly ? 1 : 0) : 0;
        tile.up =
          go > tile.up ? Math.min(1, tile.up + dt * (quickly ? 9 : 2.6)) : go < tile.up ? Math.max(0, tile.up - dt * 5) : tile.up;
        tile.g.visible = tile.up > 0.01 && !alone;
        if (!tile.g.visible) return;
        const e = tile.up;
        tile.g.position.y = DRY - (1 - e) * 2.4 + Math.sin(e * Math.PI) * 0.45 + Math.sin(clock * 1.3 + c * 0.7) * 0.025;
        tile.shake = Math.max(0, tile.shake - dt * 1.6);
        if (tile.block) tile.block.rotation.z = Math.sin(clock * 30) * 0.16 * tile.shake;
      });
      const shown = age > 0.35 || quickly;
      plugs.forEach((g, i) => {
        g.scale.setScalar(shown && !alone ? 1 : 0.001);
        halos[i].scale.setScalar(1.02 + Math.sin(clock * 4) * 0.1);
      });
      halo.opacity = 0.45 + Math.sin(clock * 4) * 0.2;
      cell.visible = lying !== null && shown && !alone;
      if (cell.visible) {
        const [x, z] = middle(lying);
        cell.position.set(x, DRY + 0.3 + Math.sin(clock * 2.6) * 0.14, z);
        cell.rotation.y = Math.sin(clock * 1.6) * 0.5;
      }
      signs.forEach((one) => {
        if (!one.g.visible) return;
        if (one.to !== undefined) {
          one.turn += (one.to - one.turn) * Math.min(1, dt * 12);
          if (Math.abs(one.turn - one.to) < 0.004) {
            one.turn = one.to;
            one.to = undefined;
          }
        }
        one.hop = Math.max(0, one.hop - dt * 3);
        one.g.rotation.y = one.turn;
        one.g.position.y = DRY + Math.sin(one.hop * Math.PI) * 0.3;
        one.g.scale.setScalar(shown ? 1 + Math.sin(clock * 3.4) * 0.025 : 0.001);
      });
      if (now) act(dt);
      bots.forEach((bot, i) => {
        const { body, model } = bot;
        body.visible = bot.used && shown;
        if (!body.visible) return;
        if (bot.fly) {
          const f = bot.fly;
          f.t = Math.min(1, f.t + dt * 1.7);
          const e = smooth(f.t);
          bot.x = f.x + (f.to[0] - f.x) * e;
          bot.z = f.z + (f.to[1] - f.z) * e;
          bot.y = f.y + (DRY - f.y) * e + Math.sin(f.t * Math.PI) * 2.2;
          if (f.t >= 1) {
            bot.fly = null;
            bot.y = DRY;
          }
        }
        if (!now) bot.turn += (near(bot.turn, bot.want) - bot.turn) * Math.min(1, dt * 9);
        bot.joy = Math.max(0, bot.joy - dt);
        const glad = bot.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 7 + i)) : 0,
          bob = bot.swim ? Math.sin(clock * 3) * 0.08 : 0;
        body.position.set(bot.x, bot.y + glad * 0.55 + bob, bot.z);
        body.rotation.set(0, bot.turn + (bot.joy > 0 && !reduced ? Math.sin(clock * 7) * 0.5 : 0), 0);
        model.rotation.set(bot.lean, 0, 0);
        model.scale.set(1 + bot.squash * 0.4, 1 - bot.squash, 1 + bot.squash * 0.4);
        bot.ring.visible = bot.swim > 0;
        bot.load.visible = bot.has;
        bot.way.visible = facing && !bot.swim;
        bot.load.position.y = 1.5 + bot.tall + Math.sin(clock * 3 + i) * 0.04;
        bot.load.rotation.y = -bot.turn;
        model.userData.wheels.forEach((part) => {
          if (part.userData.roll) part.rotation.z -= bot.roll ?? 0;
          else
            part.rotation.x =
              part.userData.arm *
              (0.35 + (bot.has ? 1.9 : 0) + Math.sin(clock * (bot.joy > 0 ? 12 : 2.4)) * (bot.joy > 0 ? 0.6 : 0.12));
        });
        bot.roll = 0;
      });
    },
    ground: (c) => isGround(p, c),
  };
}
