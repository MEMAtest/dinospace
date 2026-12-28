import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { buildCritter } from '../critters/critters.js';
import { LANE } from './racePlan.js';
import { FINISH, clamp, lerp } from './raceRoad.js';
import { signFace } from './raceModels.js';
import { ROWS, rowAt } from './runPlan.js';
import { arrow, block, buildGood, buildTrailer, log } from './runModels.js';

const SEE = 90, // how far away the first row is put on the road
  STOP = 3.4, // how far before a block he stops
  LEAP = 7, // how far before a log he jumps
  IDLE = 9, // seconds without a touch
  KNOCKS = 6; // so many, and a block falls over
const FRIENDS = ['cat', 'panda', 'bunny', 'pig', 'dog', 'frog'];

// Everything the other drives need on the road: rows of things, the trailer, and the friends at the end.
export function createRunRoad({ R, k, solid, glow, scene, burst, on, reduced, job }) {
  const { spot, at, way, road } = R,
    rows = [],
    piled = [],
    crowd = [],
    plane = road.hold(new PlaneGeometry(3.2, 3.2)),
    faces = new Map();
  let next = 0,
    asked = -1,
    trailer = null,
    leap = false,
    push = 0,
    quiet = 0,
    over = false,
    clock = 0,
    mine = 1; // the lane he is in
  const v = new Vector3(),
    up1 = new Vector3();
  const total = job.kind === 'course' ? job.rows.length : ROWS;

  const model = (make, parent) => {
    const g = new Group();
    make(k, g);
    bake(g, solid, glow);
    parent.add(g);
    return g;
  };
  const face = (id) => {
    if (!faces.has(id)) {
      const map = road.hold(new CanvasTexture(signFace(job.show, id)));
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      faces.set(id, road.hold(new MeshBasicMaterial({ map, transparent: true, fog: false })));
    }
    return faces.get(id);
  };
  // One thing to fetch: an apple, or a number or a letter on a board.
  function thing(id, parent) {
    const g = new Group();
    if (job.show === 'good') model((_, box) => box.add(buildGood(k, id)), g).scale.setScalar(1.8);
    else {
      const board = new Mesh(plane, face(id));
      board.position.y = 1.85;
      g.add(board);
    }
    parent.add(g);
    return g;
  }
  function put(i, cells) {
    const s = rowAt(i),
      f = at(s),
      group = new Group(),
      row = { i, s, cells: [], group, clean: true, pop: 0, log: cells.some((one) => one?.log) };
    spot(s, 0, 0, group.position);
    group.rotation.order = 'YXZ';
    group.rotation.set(f.tilt, -f.turn, 0);
    const blocked = cells.some((one) => one?.block);
    if (row.log) {
      model(log, group);
      row.sign = model(arrow(true), group);
      row.sign.position.y = 3;
    }
    cells.forEach((cell, lane) => {
      const x = (lane - 1) * LANE;
      if (cell?.block) {
        const g = model(block, group);
        g.position.x = x;
        row.cells[lane] = { block: true, lane, g };
      } else if (cell?.id) {
        const g = thing(cell.id, group);
        g.position.x = x;
        row.cells[lane] = { ...cell, g, lane };
        if (cell.glow) {
          row.sign = model(arrow(false), group);
          row.sign.rotation.z = Math.PI;
          row.sign.position.set(x, 6.3, 0);
        }
      } else if (blocked && !row.log && job.kind === 'course' && !row.sign) {
        row.sign = model(arrow(false), group);
        row.sign.position.set(x, 0.6, 0);
      }
    });
    road.group.add(group);
    rows.push(row);
  }
  // It flies into the trailer. Numbers and letters stand there side by side, so the word can be read.
  function load(cell) {
    const n = piled.length,
      boards = job.show !== 'good',
      wide = Math.min(6, job.need.length),
      size = boards ? Math.min(0.46, 1.95 / wide / 3.2) : 0.36,
      to = boards
        ? new Vector3(-0.98, 1 - 1.85 * size, (n - (wide - 1) / 2) * size * 3.32)
        : new Vector3(0.55 - (Math.floor(n / 3) % 2) * 0.95, 0.6 + Math.floor(n / 6) * 0.55, ((n % 3) - 1) * 0.6),
      from = cell.g.getWorldPosition(new Vector3());
    const g = thing(cell.id, trailer.load);
    cell.g.visible = false;
    trailer.load.worldToLocal(from);
    piled.push({ g, from, to, size, t: 0 });
  }
  function bump(cell) {
    cell.v = new Vector3((Math.random() - 0.5) * 4, 10, -14);
  }
  function hop() {
    leap = true;
    quiet = 0;
  }
  // At the finish the word or the numbers float over the car, big enough to read.
  function finale(dt, me, camera) {
    const n = piled.length,
      tall = camera.aspect < 0.95,
      far = camera.position.distanceTo(spot(me.s, me.side, 1)) * 0.8,
      high = 2 * far * Math.tan((camera.fov * Math.PI) / 360), // as much as can be seen there
      size = Math.min((high * camera.aspect * (tall ? 0.86 : 0.33)) / n / 3.35, (high * 0.22) / 3.2),
      right = v.set(1, 0, 0).applyQuaternion(camera.quaternion).clone(),
      mid = new Vector3(tall ? 0 : high * camera.aspect * 0.055, high * (tall ? 0.19 : 0.29), -far)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
    piled.forEach(({ g }, i) => {
      if (g.parent !== scene) scene.attach(g);
      const to = mid.clone().addScaledVector(right, (i - (n - 1) / 2) * size * 3.35);
      to.addScaledVector(up1.set(0, 1, 0).applyQuaternion(camera.quaternion), -1.85 * size); // the board hangs over its foot
      to.y += reduced ? 0 : Math.sin(clock * 4 - i * 0.6) * 0.12;
      const s = Math.min(1, dt * 5);
      g.position.lerp(to, s);
      g.quaternion.slerp(camera.quaternion, s);
      g.scale.setScalar(lerp(g.scale.x, size, s));
    });
  }
  // How fast he may go now. A block or a log can not be driven through.
  function drive(dt, me, run) {
    clock += dt;
    mine = run.lane;
    quiet = run.going && !over ? quiet + dt : 0;
    // The next row comes when this one is behind him: what it holds depends on what he has got, and where he is.
    if (asked < total - 1 && !over && next > asked && rowAt(asked + 1) < me.s + SEE) {
      asked += 1;
      on('row', { i: asked, lane: run.lane });
    }
    let limit = 99;
    const row = rows[next];
    push = Math.max(0, push - dt);
    if (row) {
      const ahead = row.s - me.s;
      if (row.log && me.up < 0.6 && ahead > -0.6) {
        limit = Math.max(0, (ahead - STOP) * 1.7);
        if (leap && ahead < LEAP && me.up === 0) limit = 99;
      }
      for (const cell of row.cells)
        if (cell?.block && ahead > -0.8 && Math.abs((cell.lane - 1) * LANE - me.side) < 2.35)
          limit = Math.min(limit, Math.max(0, (ahead - STOP) * 1.7));
      if (limit < 0.5 && me.speed < 0.7 && ahead < STOP + 1.5 && !row.stuck) {
        row.stuck = true;
        row.clean = false;
        on('stuck', { i: row.i, log: row.log });
      }
      if (ahead < 42 && !row.told) {
        row.told = true;
        on('near', { i: row.i, lane: run.lane, log: row.log });
      }
      for (const cell of row.cells)
        if (cell?.id && !cell.gone && Math.abs(ahead) < 1.7 && Math.abs((cell.lane - 1) * LANE - me.side) < 1.7 && me.up < 2) {
          cell.gone = true;
          if (cell.right) row.got = true;
          on('take', { i: row.i, id: cell.id });
          burst(spot(cell.right ? row.s : row.s + 1, (cell.lane - 1) * LANE, 1.6), cell.right ? 22 : 8, {
            speed: 5,
            colours: cell.right ? undefined : ['#ffffff', '#d5dbe8'],
            carry: { way: way(me.s), speed: me.speed * 0.8 },
          });
          if (cell.right) load(cell);
          else bump(cell);
        }
      if (ahead < -2.5) {
        next += 1;
        if (!row.got) on('past', { i: row.i, clean: row.clean });
        if (next >= total) on('last');
      }
    }
    // The jump: at once when nothing is near, or just in time for the log he is coming to.
    let up = false;
    if (leap && me.up === 0) {
      const near = row?.log && row.s - me.s > 0 && row.s - me.s < 34;
      if (!near || row.s - me.s < LEAP) {
        leap = false;
        up = true;
        if (near) push = 0.9;
      }
    }
    // Nobody is driving: the car waits.
    if (quiet > IDLE) {
      limit = Math.min(limit, Math.max(0, (IDLE + 1.5 - quiet) * 8));
      if (quiet > IDLE + 1.5 && me.speed < 0.7 && !run.idle) {
        run.idle = true;
        on('idle');
      }
    } else run.idle = false;
    return { limit, up, least: push > 0 ? 13 : 0 };
  }
  function tick(dt, me, camera) {
    rows.forEach((row) => {
      row.group.visible = row.s > me.s - 5 && row.s < me.s + SEE + 6;
      if (!row.group.visible) return;
      row.pop = Math.min(1, row.pop + dt * (reduced ? 20 : 3.4));
      row.group.scale.setScalar(1 - (1 - row.pop) ** 3);
      row.shake = Math.max(0, (row.shake ?? 0) - dt * 4);
      row.cells.forEach((cell) => {
        if (!cell?.g) return;
        if (cell.block) {
          cell.g.rotation.z = reduced ? 0 : Math.sin(clock * 34) * 0.12 * row.shake;
          return;
        }
        // It rolls over to where he is.
        if (cell.to !== undefined) cell.g.position.x = lerp(cell.g.position.x, cell.to, Math.min(1, dt * 6));
        if (cell.v) {
          cell.v.y -= 22 * dt;
          cell.g.position.addScaledVector(cell.v, dt);
          cell.g.rotation.x += dt * 7;
          if (cell.g.position.y < -4) cell.g.visible = false;
          return;
        }
        if (reduced) return;
        cell.g.position.y = 0.25 + Math.sin(clock * 3 + row.i) * 0.14;
        if (job.show === 'good') cell.g.rotation.y = Math.sin(clock * 1.7 + row.i) * 0.5;
        if (cell.glow) cell.g.scale.setScalar(1.12 + Math.sin(clock * 6) * 0.08);
      });
      if (row.sign) {
        const s = 1.1 + (reduced ? 0 : Math.sin(clock * 6) * 0.12);
        row.sign.scale.set(s, s, s);
      }
    });
    const float = camera && job.show !== 'good';
    if (float) finale(dt, me, camera);
    if (trailer) {
      const t = trailer;
      t.side = lerp(t.side, me.side, Math.min(1, dt * 7));
      t.up = lerp(t.up, me.up, Math.min(1, dt * 9));
      const s = me.s - 2.9,
        f = at(s);
      spot(s, t.side, t.up, t.group.position);
      t.group.rotation.set(f.tilt, -f.turn + (t.side - me.side) * 0.16, 0);
      t.body.userData.wheels.forEach((part) => (part.rotation.z -= (me.speed * dt) / part.userData.roll));
      if (!float)
        piled.forEach((one, i) => {
          one.t = Math.min(1, one.t + dt * 2.4);
          one.g.position.lerpVectors(one.from, one.to, one.t);
          one.g.position.y += Math.sin(one.t * Math.PI) * 1.6;
          if (one.t === 1 && !reduced) one.g.position.y += Math.abs(Math.sin(clock * 9 + i)) * 0.03 * Math.min(1, me.speed / 8);
          one.g.scale.setScalar(lerp(1, one.size, one.t));
          one.g.rotation.y = Math.PI * 1.5;
        });
    }
    crowd.forEach(({ g, n }) => {
      g.visible = me.s > FINISH - 110;
      g.position.y = g.userData.y + (reduced ? 0 : Math.abs(Math.sin(clock * 5 + n)) * 0.5);
    });
  }
  // All done: what is left on the road goes away, and there are jumps and stars to the finish.
  function sprint(me) {
    if (over) return;
    over = true;
    rows.forEach((row) => {
      if (row.s <= me.s) return;
      burst(spot(row.s, 0, 1.5, v), 14, { speed: 5 });
      row.group.removeFromParent();
      unbake(row.group);
    });
    rows.length = next = 0;
    for (let s = me.s + 40, i = 0; s < FINISH - 30; s += 34, i += 1) {
      if (i % 3 === 1 && s < FINISH - 60) R.addThing({ kind: 'ramp', s, lane: 1 });
      else {
        R.addThing({ kind: 'boost', s, lane: i % 3 });
        for (let j = 0; j < 4; j += 1) R.addThing({ kind: 'star', s: s + 6 + j * 3.2, lane: i % 3 });
      }
    }
  }
  function start() {
    road.gates.forEach((gate) => (gate.done = true));
    if (job.trailer) {
      const group = new Group(),
        body = bake(buildTrailer(k), solid, glow),
        inner = new Group();
      body.rotation.y = Math.PI / 2;
      inner.rotation.y = Math.PI / 2;
      group.add(body, inner);
      group.rotation.order = 'YXZ';
      scene.add(group);
      trailer = { group, body, load: inner, side: 0, up: 0 };
    }
    FRIENDS.forEach((id, n) => {
      const g = new Group();
      model((_, box) => box.add(buildCritter(k, id)), g).scale.setScalar(1.5);
      // Beside the road and behind the car at the end, so nobody stands before the camera.
      const side = n < 4 ? -5.2 - (n % 2) * 1.5 : 5.4,
        s = n < 4 ? FINISH + 23 + n * 3.6 : FINISH + 15 + (n - 4) * 4;
      spot(s, side, 0, g.position);
      g.userData.y = g.position.y;
      // They look at the road and at who is coming.
      g.rotation.y = -at(s).turn + (side < 0 ? -0.7 : Math.PI + 0.7);
      g.visible = false;
      road.group.add(g);
      crowd.push({ g, n });
    });
  }
  start();
  return {
    put,
    hop,
    drive,
    tick,
    sprint,
    // Says whether there was a block to knock on.
    touched() {
      quiet = 0;
      const row = rows[next];
      if (!row?.stuck || row.log) return false;
      row.knocks = (row.knocks ?? 0) + 1;
      row.shake = 1;
      if (row.knocks < KNOCKS) return true;
      row.stuck = false;
      row.cells.forEach((cell, lane) => {
        if (!cell?.block) return;
        burst(spot(row.s, (lane - 1) * LANE, 1), 20, { speed: 6 });
        unbake(cell.g);
        cell.g.removeFromParent();
        row.cells[lane] = null;
      });
      // What he needs rolls over to him, so that it is never lost.
      const want = row.cells.find((cell) => cell?.right && !cell.gone);
      if (want) {
        row.cells[want.lane] = null;
        row.cells[mine] = want;
        want.lane = mine;
        want.to = (mine - 1) * LANE;
      }
      if (row.sign) row.sign.visible = false;
      on('knocked');
      return true;
    },
    // The next row, for the hand that points and for the tests.
    ahead: () => {
      const row = rows[next];
      return row
        ? {
            i: row.i,
            s: row.s,
            log: row.log,
            cells: [0, 1, 2].map(
              (n) => row.cells[n] && { id: row.cells[n].id, right: row.cells[n].right, block: row.cells[n].block },
            ),
          }
        : null;
    },
    state: () => ({ next, total, over, piled: piled.length }),
    clear() {
      piled.forEach(({ g }) => g.parent === scene && g.removeFromParent());
      if (!trailer) return;
      unbake(trailer.group);
      trailer.group.removeFromParent();
      trailer = null;
    },
  };
}
export const holdBack = (speed, { limit, least }) => clamp(Math.max(speed, least), 0, Math.max(limit, least));
