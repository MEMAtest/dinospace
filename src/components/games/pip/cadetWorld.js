// The robot's world: a board on its own little ground, seen a bit from above, with up at the back.
// It only shows what it is told to; what happens is worked out in cadetRun.js.
import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Quaternion,
  Raycaster,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { createStage, fitView, smooth } from '../dinos/stage.js';
import { buildBattery, buildPlug } from './pipModels.js';
import { buildCreation, buildMachine, buildPip } from './cadetActor.js';
import {
  BAR,
  buildArch,
  buildBloom,
  buildCable,
  buildCrater,
  buildFriend,
  buildGate,
  buildKnob,
  buildPool,
  buildRocks,
  buildStar,
  buildTuft,
  buildTunnel,
} from './cadetModels.js';
import { nextTo, xOf, yOf } from './cadetRun.js';

export const CELL = 2;
const TOP = 0.5; // how high the tiles are
const yawOf = (dir) => [Math.PI / 2, 0, -Math.PI / 2, Math.PI][dir];
const near = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
const odd = (n) => {
  const x = Math.sin(n * 91.7 + 3.1) * 24634.6345;
  return x - Math.floor(x);
};

export function createCadetWorld(canvas, { reduced = false, onLost } = {}) {
  const stage = createStage(canvas, { reduced, onLost, reach: 13, calm: true, tick: (dt, clock) => tick(dt, clock) }),
    { scene, camera, k, solid, glow, own } = stage;
  camera.fov = 28;
  camera.updateProjectionMatrix();

  let board = null,
    place = null,
    turning = false, // he is told to turn, so where he looks matters
    blocks = null,
    hat = 0,
    actor = null,
    set = new Group(),
    friend = null,
    gem = null,
    works = null, // the machine on the board, with its gate: { model, bar, knobs, cables, open, want }
    star = null,
    anim = null,
    joy = 0,
    shape = '',
    view = null,
    plugged = false; // Pip's own battery and plug, in place of the star
  const state = { x: 0, z: 0, y: TOP, yaw: 0, want: 0, idle: 0, lean: 0, found: false };

  // ---- dots and arrows on the ground ------------------------------------------------------------------------------
  const MANY = 90,
    dots = new InstancedMesh(own(new SphereGeometry(0.105, 10, 8)), own(new MeshBasicMaterial()), MANY),
    heads = new InstancedMesh(own(new ConeGeometry(0.28, 0.42, 3)), own(new MeshBasicMaterial()), 24),
    matrix = new Matrix4(),
    quat = new Quaternion(),
    flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2),
    one = new Vector3(1, 1, 1),
    at = new Vector3(),
    tint = new Color();
  let marks = { dots: 0, heads: 0 };
  for (const mesh of [dots, heads]) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }
  const dot = (p, colour) => {
    if (marks.dots >= MANY) return;
    dots.setMatrixAt(marks.dots, matrix.compose(p, quat.identity(), one));
    dots.setColorAt(marks.dots, tint.set(colour));
    marks.dots += 1;
  };
  const head = (p, dir, colour) => {
    if (marks.heads >= 24) return;
    // A flat triangle that points the way.
    quat.setFromAxisAngle(new Vector3(0, 1, 0), yawOf(dir) - Math.PI / 2).multiply(flat);
    heads.setMatrixAt(marks.heads, matrix.compose(p, quat, at.set(1, 1, 0.3)));
    heads.setColorAt(marks.heads, tint.set(colour));
    marks.heads += 1;
  };
  function drawn() {
    for (const [mesh, n] of [
      [dots, marks.dots],
      [heads, marks.heads],
    ]) {
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  const spot = (cell, up = 0, into = new Vector3()) =>
    into.set((xOf(board, cell) - (board.w - 1) / 2) * CELL, TOP + up, (yOf(board, cell) - (board.h - 1) / 2) * CELL);
  // Dots from one square to the next.
  function line(from, to, colour, end = true) {
    for (let i = 1; i <= 5; i += 1) dot(at.lerpVectors(from, to, i / 6).clone(), colour);
    if (!end) dot(to.clone(), colour);
  }

  // The heading, shown on the ground when he has to turn.
  const pointer = new Mesh(own(new ConeGeometry(0.34, 0.5, 3)), own(new MeshBasicMaterial({ color: '#ffb21f' })));
  pointer.scale.z = 0.3;
  scene.add(pointer);
  // Light from his lamps.
  const beam = new Mesh(
    own(new CircleGeometry(0.85, 30)),
    own(
      new MeshBasicMaterial({ color: '#ffe58a', transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false }),
    ),
  );
  beam.rotation.x = -Math.PI / 2;
  beam.visible = false;
  scene.add(beam);
  const ripple = [0, 1, 2].map(() => {
    const ring = new Mesh(
      k.shape('cadet-ripple', () => new CircleGeometry(1, 40)).clone(),
      own(new MeshBasicMaterial({ color: '#8ff0ff', transparent: true, depthWrite: false })),
    );
    own(ring.geometry);
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    scene.add(ring);
    return ring;
  });

  // ---- the board and what stands on it ---------------------------------------------------------------------------
  const thrown = (group) => {
    group.removeFromParent();
    group.traverse((node) => node.userData.baked && node.geometry.dispose());
  };
  const add = (model, p, scale = 1, turn = 0) => {
    const group = new Group();
    group.add(model);
    bake(group, solid, glow);
    group.position.copy(p);
    group.scale.setScalar(scale);
    group.rotation.y = turn;
    set.add(group);
    return group;
  };
  function ground() {
    const g = new Group(),
      w = board.w * CELL,
      h = board.h * CELL;
    k.box(g, 260, 0.4, 260, place.ground, 0, -0.5, 0, 0.1);
    k.box(g, w + 0.75, 0.78, h + 0.75, place.slab, 0, -0.04, 0, 0.34);
    k.box(g, w + 0.5, 0.2, h + 0.5, place.tiles[1], 0, 0.34, 0, 0.1);
    for (let c = 0; c < board.w * board.h; c += 1) {
      const p = spot(c);
      k.box(g, CELL - 0.12, 0.2, CELL - 0.12, place.tiles[(xOf(board, c) + yOf(board, c)) % 2], p.x, TOP - 0.09, p.z, 0.09);
    }
    bake(g, solid, glow);
    set.add(g);
  }
  function around() {
    const w = (board.w * CELL) / 2,
      h = (board.h * CELL) / 2,
      y = -0.3;
    add(buildArch(k, place), at.set(-w * 0.45, y, -h - 4.2), 0.95, 0.25);
    const far = [
      [-w - 2.2, -h + 1.2],
      [w + 2.5, -h + 0.4],
      [w + 2.2, h * 0.4],
      [-w - 2.8, h * 0.5],
      [w * 0.5, -h - 3],
      [-w - 1.5, -h - 2.4],
      [w + 3.8, h + 0.6],
      [-w - 4.6, -h],
      [w + 5.4, -h - 2],
      [-w * 0.4, h + 2.4],
      [w * 0.7, h + 2.6],
    ];
    far.forEach(([x, z], i) => {
      const p = new Vector3(x, y, z),
        n = i + board.goal * 3;
      if (i % 2 === 0) add(buildRocks(k, place, n), p, 0.75 + odd(n) * 0.6, odd(n) * 6);
      else if (place.deco === 'crater') add(buildCrater(k, place, 0.8 + odd(n) * 0.7), p);
      else add(place.deco === 'flower' ? buildBloom(k, n) : buildTuft(k, n), p, 1.1 + odd(n) * 0.5);
    });
    // Leaves close by, in the corner.
    add(buildTuft(k, 5, '#7da06f'), at.set(-w - 1.4, y, h + 0.4), 2.1);
  }
  function things() {
    const cells = board.cells;
    for (let c = 0; c < cells.length; c += 1) {
      const n = c * 7 + board.goal;
      if (cells[c] === '#') {
        add(buildRocks(k, place, n), spot(c), 0.95);
        if (place.deco !== 'crater' && odd(n) > 0.6) add(buildTuft(k, n), spot(c).add(at.set(-0.55, 0, 0.55)), 0.75);
      } else if (cells[c] === '~') add(buildPool(k), spot(c));
    }
    star = add(plugged ? buildPlug(k) : buildStar(k), spot(board.goal), plugged ? 0.9 : 1);
    star.userData.still = plugged;
    if (board.tunnel !== null) add(buildTunnel(k), spot(board.tunnel));
    friend = board.friend === null ? null : add(buildFriend(k), spot(board.friend), 0.92);
    gem = board.gem === null ? null : add(buildBattery(k), spot(board.gem), 0.9);
  }
  // The machine on its square, a button beside it, and a cable from there to the gate.
  function power(machineBlocks) {
    works?.model.dispose();
    works = null;
    if (board.gate === null || board.gate === undefined) return;
    const from = spot(board.machine),
      to = spot(board.gate),
      turn = board.across ? 0 : Math.PI / 2,
      // At the back there is room for a big one, on a platform of its own.
      back = yOf(board, board.machine) === 0,
      model = buildMachine(machineBlocks, back ? { wide: 3.1, high: 3.3 } : { wide: 2.1, high: 2.6 }),
      made = buildGate(k),
      frame = new Group(),
      bar = add(made.bar, at.set(0, BAR.y, BAR.z));
    model.group.position.copy(from);
    if (back) {
      const stand = new Group();
      k.box(stand, 3.4, 0.6, 3, place.slab, 0, -0.3, 0, 0.3);
      k.box(stand, 3.2, 0.16, 2.8, place.tiles[1], 0, 0.02, 0, 0.08);
      model.group.position.z -= 0.85;
      add(stand, model.group.position);
      model.group.position.y += 0.08;
    }
    set.add(model.group);
    add(made.posts, to, 1, turn);
    frame.position.copy(to);
    frame.rotation.y = turn;
    frame.add(bar);
    set.add(frame);
    const foot = [from.x + 0.78, from.z + 0.8],
      // It runs between the squares, so that nobody drives on it.
      side = to.x + (board.across && from.x > to.x ? 1 : -1),
      end = board.across
        ? [
            [side, to.z - 1],
            [to.x, to.z - 1],
          ]
        : [
            [side, to.z],
            [to.x - 0.86, to.z],
          ],
      points = [foot, [foot[0], from.z + 1], [side, from.z + 1], ...end],
      both = (build) => [false, true].map(build);
    works = {
      model,
      bar,
      knobs: both((on) => add(buildKnob(k, on), at.set(foot[0], TOP, foot[1]))),
      cables: both((on) => add(buildCable(k, points, on), at.set(0, TOP, 0))),
      up: 0,
      back,
    };
    started(false);
  }
  function started(on) {
    if (!works) return;
    works.on = on;
    if (!on) works.up = 0;
    works.model.start(on);
    for (const pair of [works.knobs, works.cables]) pair.forEach((one, i) => (one.visible = Boolean(i) === on));
  }

  // ---- him --------------------------------------------------------------------------------------------------------
  const rest = () => (turning ? yawOf(board.dir) : blocks ? -0.62 : -Math.PI / 2 + 0.45);
  function wear() {
    actor?.group.removeFromParent();
    actor?.dispose();
    actor = blocks ? buildCreation(stage, blocks) : buildPip(stage, hat);
    scene.add(actor.group);
  }
  function home() {
    anim = null;
    joy = 0;
    marks = { dots: 0, heads: 0 };
    drawn();
    if (!board) return;
    spot(board.start, 0, at);
    Object.assign(state, {
      x: at.x,
      z: at.z,
      y: TOP,
      yaw: rest(),
      want: rest(),
      heading: board.dir,
      lean: 0,
      idle: 9,
      found: false,
    });
    actor?.lights(false);
    actor?.start(false);
    started(false);
    beam.visible = false;
    ripple.forEach((ring) => (ring.visible = false));
    if (friend) {
      friend.position.copy(spot(board.friend));
      friend.visible = true;
    }
    if (gem) gem.visible = true;
    if (star) star.visible = true;
  }

  function lay(mission, more = {}) {
    const look = [more.blocks, more.hat ?? 0],
      changed = !actor || look[0] !== blocks || look[1] !== hat;
    board = mission.board;
    place = more.place;
    turning = mission.commands.includes('fwd');
    plugged = mission.mode === 'maze' || mission.mode === 'edit' || mission.board.gem !== null;
    [blocks, hat] = look;
    thrown(set);
    set = new Group();
    scene.add(set);
    stage.sky(place.id, {
      top: place.sky[0],
      low: place.sky[1],
      fog: place.sky[1],
      air: ['#ffffff', '#9d93b0', 1.3],
      sun: ['#fff0d4', 2],
    });
    ground();
    around();
    things();
    power(more.machine);
    if (changed) wear();
    shape = '';
    home();
  }

  function aim() {
    const { width, height } = stage.size,
      now = [width, height, board.w, board.h, works?.back, works?.model.high, actor?.high].join();
    if (now === shape) return;
    shape = now;
    const w = (board.w * CELL) / 2 + 0.4,
      h = (board.h * CELL) / 2 + 0.4,
      points = [];
    for (const x of [-w, w]) points.push(new Vector3(x, -0.4, h), new Vector3(x, TOP, h), new Vector3(x, TOP + 0.6, -h));
    for (const x of [-w + 1, w - 1])
      points.push(
        new Vector3(x, TOP + (works?.back ? Math.max(3, works.model.high + 0.6) : 2.3), works?.back ? -h - 0.2 : -h + 1),
      );
    // Something tall of his own, on any square of the back row.
    if (actor?.high) for (const x of [-w + 1, w - 1]) points.push(new Vector3(x, TOP + actor.high + 0.3, -h + 1.4));
    view = fitView({
      points,
      mid: new Vector3(0, TOP, 0),
      way: 0,
      lean: 0.9,
      fov: camera.fov,
      aspect: width / height,
      free: { bottom: 0.01, top: 0.01, left: 0.01, right: 0.01 },
      from: 8,
      to: 140,
    });
    stage.shine(new Vector3(0, 0, 0));
  }

  // ---- moving -------------------------------------------------------------------------------------------------------
  function move(dt) {
    const a = anim;
    a.t = Math.min(1, a.t + dt / a.seconds);
    const { event, from, t } = a,
      e = smooth(t);
    if (event.how === 'drive') {
      const x = from.x + (a.to.x - from.x) * e,
        z = from.z + (a.to.z - from.z) * e;
      actor.roll(Math.hypot(x - state.x, z - state.z));
      state.x = x;
      state.z = z;
      state.y = TOP + Math.sin(t * Math.PI * 2) ** 2 * 0.07;
      // A trail where he has been.
      while (a.laid < Math.floor(t * 4)) {
        a.laid += 1;
        dot(
          at.set(from.x + (a.to.x - from.x) * (a.laid / 4), TOP + 0.08, from.z + (a.to.z - from.z) * (a.laid / 4)).clone(),
          '#8f6fe0',
        );
        drawn();
      }
      if (gem && event.got === 'gem' && t > 0.6 && gem.visible) {
        gem.visible = false;
        stage.burst(at.copy(gem.position).setY(TOP + 1), 18, { colours: ['#7be08a', '#ffffff'], speed: 4 });
      }
    } else if (a.to) {
      // Up to the thing in the way, and a bounce back: or in he goes, into a pool.
      const reach = event.how === 'pool' ? 0.85 : 0.3,
        go = event.how === 'pool' ? smooth(Math.min(1, t * 1.7)) : Math.sin(Math.min(1, t * 1.8) * Math.PI);
      state.x = from.x + (a.to.x - from.x) * reach * go;
      state.z = from.z + (a.to.z - from.z) * reach * go;
      if (event.how === 'pool') {
        state.y = TOP + Math.sin(Math.min(1, t * 1.7) * Math.PI) * 0.7 - smooth(Math.max(0, t - 0.45) * 1.8) * 0.55;
        if (!a.hit && t > 0.45) {
          a.hit = true;
          stage.burst(at.set(state.x, TOP + 0.2, state.z), 30, { colours: ['#cdeaff', '#5aa7e6', '#ffffff'], speed: 4 });
        }
      } else {
        state.lean = t > 0.25 ? Math.sin(t * 30) * 0.16 * (1 - t) : 0;
        if (!a.hit && t > 0.25) {
          a.hit = true;
          stage.burst(at.set((from.x + a.to.x) / 2, TOP + 1.3, (from.z + a.to.z) / 2), 9, {
            colours: ['#ffd23c', '#ffffff'],
            speed: 2.5,
            life: 0.5,
          });
        }
      }
    } else if (event.how === 'light') {
      actor.lights(true);
      beam.visible = true;
    } else if (event.how === 'work') {
      // Down goes the button; then it all begins.
      state.lean = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.1;
      if (!a.hit && t > 0.2) {
        a.hit = true;
        // Anywhere else, nothing at all happens.
        if (event.got && works) {
          actor.start(true);
          started(true);
          stage.burst(works.knobs[1].getWorldPosition(at).setY(TOP + 0.7), 22, {
            colours: ['#ffd23c', '#ffffff', '#8ff0ff'],
            speed: 3,
          });
        }
      }
    } else if (event.how === 'scan') {
      ripple.forEach((ring, i) => {
        const u = Math.max(0, Math.min(1, t * 1.6 - i * 0.28));
        ring.visible = u > 0 && u < 1;
        ring.position.set(state.x, TOP + 0.06 + i * 0.01, state.z);
        ring.scale.setScalar(0.2 + u * 3);
        ring.material.opacity = (1 - u) * 0.45;
      });
      if (event.got && friend && t > 0.4) {
        if (!a.hit) {
          a.hit = true;
          state.found = true;
          stage.burst(at.copy(friend.position).setY(TOP + 1.8), 16, { colours: ['#ff7ab0', '#ffd23c', '#8ff0ff'], speed: 3 });
        }
        friend.position.y = TOP + Math.abs(Math.sin(t * 14)) * 0.4;
      }
    }
    if (t >= 1) {
      state.lean = 0;
      state.idle = 0;
      anim = null;
    }
  }

  function tick(dt, clock) {
    if (!board || !actor) return;
    aim();
    actor.step(dt);
    if (works) {
      works.model.step(dt);
      works.up += ((works.on ? 1 : 0) - works.up) * Math.min(1, dt * (reduced ? 40 : 5));
      works.bar.rotation.x = -works.up * 1.35;
    }
    if (anim) move(dt);
    else {
      state.idle += dt;
      // A moment after he stops, he looks at the child again. A robot that turns keeps its heading.
      if (state.idle > 0.7 && joy <= 0) state.want = near(state.yaw, turning ? yawOf(state.heading) : rest());
    }
    state.yaw += (state.want - state.yaw) * Math.min(1, dt * (reduced ? 40 : 11));
    joy = Math.max(0, joy - dt);
    const hop = joy > 0 && !reduced ? Math.abs(Math.sin(joy * 7)) * 0.9 : 0,
      breathe = reduced ? 0 : Math.sin(clock * 2.2) * 0.012;
    actor.group.position.set(state.x, state.y + hop, state.z);
    actor.group.rotation.set(0, state.yaw + (joy > 0 && !reduced ? (2.4 - joy) * Math.PI * 2.5 : 0), state.lean, 'YXZ');
    actor.group.scale.y = (blocks ? 1 : 1.22) * (1 + breathe);
    pointer.visible = turning;
    if (pointer.visible) {
      const yaw = yawOf(state.heading);
      pointer.position.set(state.x + Math.cos(yaw) * 0.88, TOP + 0.12, state.z - Math.sin(yaw) * 0.88);
      pointer.quaternion.setFromAxisAngle(one.clone().set(0, 1, 0), yaw - Math.PI / 2).multiply(flat);
    }
    if (beam.visible) beam.position.set(state.x + Math.cos(state.yaw) * 1.1, TOP + 0.05, state.z - Math.sin(state.yaw) * 1.1);
    if (star) {
      if (!star.userData.still) {
        star.position.y = TOP + 0.85 + (reduced ? 0 : Math.sin(clock * 2.4) * 0.09);
        star.rotation.y = reduced ? 0 : Math.sin(clock * 1.1) * 0.35;
        star.rotation.x = -0.35;
      } else star.position.y = TOP;
    }
    if (friend?.visible && !anim && !state.found) friend.position.y = TOP + (reduced ? 0 : Math.abs(Math.sin(clock * 2)) * 0.06);
    if (view) stage.look(`${board.w}x${board.h}`, view.p, view.l, dt, { seconds: 0.8, lift: 0 });
  }

  const ray = new Raycaster(),
    pen = new Vector2(),
    level = new Plane(new Vector3(0, 1, 0), -TOP);

  return {
    lay,
    home,
    // One thing that he does, over `ms`.
    play(event, ms) {
      if (!board) return;
      const from = { x: state.x, z: state.z },
        dir = event.state.dir;
      let to = null;
      if (event.to !== undefined && event.to !== null) to = { ...spot(event.to, 0, at) };
      else if (event.how === 'edge') {
        const yaw = yawOf(dir);
        to = { x: from.x + Math.cos(yaw) * CELL, z: from.z - Math.sin(yaw) * CELL };
      }
      // He looks at the machine that he starts.
      if (event.got === 'machine' && !turning) {
        const m = spot(board.machine, 0, at);
        state.want = near(state.yaw, Math.atan2(from.z - m.z, m.x - from.x));
      }
      if (event.how === 'drive' || event.how === 'turn' || to) state.want = near(state.yaw, yawOf(dir));
      state.heading = dir;
      marks.heads = 0;
      drawn();
      anim = { event, from, to, t: 0, laid: 0, seconds: Math.max(0.2, (ms / 1000) * 0.92) };
    },
    // Where he tried to go.
    stopped(bubble) {
      if (!bubble || !board || bubble.cell === bubble.from) return;
      if (bubble.off) return;
      line(spot(bubble.from, 0.12), spot(bubble.cell, 0.12), '#ffb21f', false);
      drawn();
    },
    // White arrows over the next squares. It only shows the way.
    ghost(from, commands) {
      if (!board) return;
      let { at: cell, dir } = from;
      for (const c of commands) {
        const way = ['up', 'right', 'down', 'left'].indexOf(c);
        if (way >= 0) dir = way;
        else if (c === 'tl') dir = (dir + 3) % 4;
        else if (c === 'tr') dir = (dir + 1) % 4;
        if (way < 0 && c !== 'fwd') continue;
        const next = nextTo(board, cell, dir);
        if (next < 0) break;
        line(spot(cell, 0.14), spot(next, 0.14), '#ffffff');
        head(spot(next, 0.18), dir, '#ffffff');
        cell = next;
      }
      drawn();
    },
    cheer() {
      joy = 2.4;
      if (star && !star.userData.still) star.visible = false;
      stage.burst(spot(board.goal, 1.4), 60, { speed: 6, life: 1.4 });
      stage.burst(spot(board.goal, 2.2), 30, { speed: 3, life: 1.8, colours: ['#ffd23c', '#fff3b0'] });
    },
    project: (cell, up = 0) => (board ? { ...stage.project(spot(cell, up)) } : null),
    // Which square is under a finger: for making a maze.
    cellAt(x, y) {
      pen.set((x / stage.size.width) * 2 - 1, 1 - (y / stage.size.height) * 2);
      ray.setFromCamera(pen, camera);
      const hit = ray.ray.intersectPlane(level, new Vector3());
      if (!hit || !board) return null;
      const cx = Math.round(hit.x / CELL + (board.w - 1) / 2),
        cy = Math.round(hit.z / CELL + (board.h - 1) / 2);
      return cx >= 0 && cx < board.w && cy >= 0 && cy < board.h ? cy * board.w + cx : null;
    },
    settled: () => stage.settled(),
    state: () => ({
      busy: Boolean(anim),
      x: state.x,
      z: state.z,
      info: stage.renderer.info.render,
      memory: stage.renderer.info.memory,
    }),
    dispose() {
      thrown(set);
      works?.model.dispose();
      actor?.dispose();
      dots.dispose();
      heads.dispose();
      stage.dispose();
    },
  };
}
