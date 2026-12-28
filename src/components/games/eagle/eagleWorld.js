import {
  Box3,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PerspectiveCamera,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { clamp, createStage, fitView, lerp, odd, smooth } from '../dinos/stage.js';
import { snapThing } from '../worldquest/questModels.js';
import { FACING, createActor } from './eagleActors.js';
import { AIR, buildLand, stopX } from './eagleLand.js';
import { HIDERS, buildAnimalFor, buildBasket, buildEagle } from './eagleModels.js';

const HIDING = new Set(['hide', 'peek']),
  BANDS = ['#e5484d', '#2f7df0', '#ffc52e', '#8a5cff', '#2f9e44'],
  HALF = 1.15, // half of a bush
  PEEP = 0.85; // at least this much of everybody can be seen

// Where everybody stands: one row, or two or three with the ones behind in the gaps.
// `narrow` is a phone that is held upright.
export function standing(n, tall, wide, most = 4, narrow = false, deep = 4.6) {
  const cols = narrow ? (n < 9 ? Math.min(n, 2) : 3) : tall ? (n <= 2 ? n : n <= 4 ? 2 : 3) : n <= most ? n : Math.ceil(n / 2),
    rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols),
      here = row === rows - 1 ? n - row * cols : cols,
      // Everybody in a row behind looks out between two in front.
      off = row % 2 ? 0.25 : -0.25,
      first = rows > 1 ? Math.round(-(here - 1) / 2 - off) + off : -(here - 1) / 2;
    return [((i % cols) + first) * wide, 1.5 - row * deep + (odd(i + n) - 0.5) * 0.5];
  });
}

export function createEagleWorld(canvas, { reduced = false, onLost } = {}) {
  let land = null,
    place = null,
    here = 0, // which stop of the trip
    kind = null,
    slots = [], // { x, z, hider, basket, actor, bx, bz }
    changed = null,
    pops = new Map(),
    out = null,
    moving = null,
    group = [],
    view = null,
    viewFor = '',
    free = {},
    trip = 0,
    perch = [0.14, 0.2],
    glee = 0,
    air = null,
    step = 3.7, // how far apart they stand
    gap = 5, // and how far behind each other
    laid = ''; // for which shape of screen
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 24 }),
    { k, solid, glow, scene, camera, own, size } = stage,
    mid = new Vector3(),
    p = new Vector3(),
    q = new Vector3(),
    box = new Box3();
  const tall = () => size.width < size.height,
    narrow = () => size.width < size.height * 0.62,
    most = () => (size.width > size.height * 1.8 ? 5 : 4),
    layout = () => [tall(), most(), narrow()];

  // ---- the eagle flies in front of the camera, wherever the camera goes --------------------------------------
  const eagle = bake(buildEagle(k), solid, glow);
  eagle.traverse((m) => (m.castShadow = m.receiveShadow = false));
  scene.add(eagle);
  const fly = { x: 0.14, y: 0.2, turn: -0.5 };
  function eagleTick(dt, clock) {
    const going = !stage.settled(),
      want = going ? [0.5, 0.36] : perch,
      calm = reduced ? 0 : 1,
      f = Math.min(1, dt * (going ? 2.2 : 3));
    fly.x = lerp(fly.x, want[0], f);
    fly.y = lerp(fly.y, want[1], f);
    fly.turn = lerp(fly.turn, going ? 0.05 : -0.55, Math.min(1, dt * 4));
    glee = Math.max(0, glee - dt);
    const far = 9,
      high = Math.tan((camera.fov * Math.PI) / 360) * far,
      s = tall() ? 0.4 : 0.44;
    p.set((fly.x * 2 - 1) * high * camera.aspect, (1 - fly.y * 2) * high + Math.sin(clock * 2.2) * 0.1 * calm, -far);
    eagle.position.copy(p.applyMatrix4(camera.matrixWorld));
    eagle.quaternion.copy(camera.quaternion);
    eagle.rotateY(fly.turn);
    if (glee > 0 && calm) eagle.rotateX(smooth(1 - glee) * Math.PI * 2);
    eagle.scale.setScalar(s * (tall() ? clamp(size.width / 430, 0.75, 1.3) : 1));
    eagle.userData.wheels.forEach((part) => {
      const [axis, by] = part.userData.swing;
      part.rotation[axis] = Math.sin(clock * (going ? 13 : 7)) * by * (calm || 0.2) - by * 0.25;
    });
  }

  // ---- bubbles, snow, petals and little lights ----------------------------------------------------------------
  const m4 = new Matrix4(),
    still = new Quaternion(),
    ball = own(new SphereGeometry(0.11, 7, 5));
  function newAir(name) {
    if (air) {
      air.mesh.removeFromParent();
      air.mesh.dispose();
      air.paint.dispose();
      air = null;
    }
    const how = AIR[name];
    if (!how) return;
    const paint = new MeshBasicMaterial({ color: new Color(how.colour) }),
      mesh = new InstancedMesh(ball, paint, how.n);
    mesh.frustumCulled = false;
    scene.add(mesh);
    air = { ...how, mesh, paint };
  }
  function airTick(clock) {
    if (!air) return;
    const t = reduced ? 0 : clock;
    for (let i = 0; i < air.n; i += 1) {
      const y = (((odd(i) * 14 + t * air.up * (0.6 + odd(i + 5) * 0.8)) % 14) + 14) % 14;
      p.set(
        mid.x + (odd(i * 3) - 0.5) * 44 + Math.sin(t * 0.8 + i) * air.sway,
        y + 0.1,
        mid.z + 5 - odd(i * 7) * 26 + Math.cos(t * 0.6 + i) * air.sway * 0.5,
      );
      m4.compose(p, still, q.setScalar(air.size * (0.6 + odd(i + 2) * 0.8)));
      air.mesh.setMatrixAt(i, m4);
    }
    air.mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- what stands at a stop -----------------------------------------------------------------------------------
  const add = (body, x, z) => {
    body.position.set(x, 0, z);
    scene.add(body);
    return body;
  };
  function clear() {
    slots.forEach(({ hider, basket, actor }) => {
      actor?.leave();
      [hider, basket].filter(Boolean).forEach((one) => {
        unbake(one);
        one.removeFromParent();
      });
    });
    changed?.leave();
    pops.forEach((one) => one.leave());
    group.forEach((one) => one.leave());
    slots = [];
    changed = out = moving = null;
    pops = new Map();
    group = [];
  }
  const someone = (what, seed) => {
    const one = createActor(stage, what, seed);
    scene.add(one.body);
    return one;
  };
  // Behind the bush, with only a part of him to be seen.
  function tuck(slot, { side }, part) {
    const { actor } = slot;
    slot.side = side;
    slot.more = 0;
    actor.face = actor.turn = side > 0 ? -0.12 : Math.PI + 0.12;
    const seen = Math.max(PEEP, part * actor.long);
    actor.put(slot.x + side * (slot.half + seen - actor.long / 2), 0, slot.z - 0.95);
    slot.part = [actor.at.x + side * actor.long * 0.25, actor.high * 0.55, actor.at.z];
  }
  function lay(stop, at) {
    clear();
    ({ kind } = stop);
    here = at;
    trip += 1;
    const bushes = HIDING.has(kind),
      x0 = stopX(at),
      wide = bushes ? 4.7 : kind === 'shuffle' ? 3.5 : 3.7;
    step = wide;
    laid = layout().join();
    // Room behind each row for the balloons and the swimmers of the row in front.
    gap = bushes || kind === 'shuffle' ? 4.8 : 6;
    slots = standing(stop.n, tall(), wide, most(), narrow(), gap).map(([x, z]) => ({ x: x0 + x, z }));
    if (bushes)
      slots.forEach((slot, i) => {
        const seed = trip * 7 + i,
          g = new Group();
        HIDERS[land.land.hiders[(trip + i) % land.land.hiders.length]](k, g, seed);
        // Some things are wider than others: he always looks out beside it.
        box.setFromObject(g);
        slot.half = Math.max(HALF, Math.min(-box.min.x, box.max.x));
        slot.hider = add(bake(g, solid, glow), slot.x, slot.z);
        slot.jolt = 0;
      });
    if (kind === 'peek')
      stop.cast.forEach((one, i) => {
        const actor = someone(one, i);
        actor.show = actor.shown = 0;
        actor.speed = 9;
        pops.set(one.id, actor);
      });
    else
      stop.cast.forEach((one, i) => {
        const slot = slots[one.slot];
        slot.actor = someone(one, i + trip);
        if (bushes) tuck(slot, one, stop.out);
        else slot.actor.put(slot.x, 0, slot.z);
      });
    if (kind === 'changed') {
      const slot = slots[stop.change.slot];
      changed = someone(stop.change, 3).put(slot.x, 0, slot.z);
      changed.show = changed.shown = 0;
    }
    if (kind === 'shuffle')
      slots.forEach((slot, i) => {
        slot.basket = add(bake(buildBasket(k, BANDS[i % BANDS.length]), solid, glow), slot.x, slot.z);
        Object.assign(slot, { bx: slot.x, bz: slot.z, up: slot.actor ? 1 : 0, lift: slot.actor ? 1 : 0 });
      });
    viewFor = '';
  }
  // The one who looks different stands in the place of the one from before.
  const changedAt = (slot) => (changed && Math.hypot(changed.at.x - slot.x, changed.at.z - slot.z) < 0.5 ? changed : null);
  // The screen was turned: everybody walks to the places which fit it.
  function relay() {
    const now = layout().join();
    if (now === laid || !slots.length || moving) return;
    laid = now;
    const x0 = stopX(here);
    standing(slots.length, tall(), step, most(), narrow(), gap).forEach(([x, z], i) => {
      const slot = slots[i],
        dx = x0 + x - slot.x,
        dz = z - slot.z,
        shift = (at) => {
          at.x += dx;
          at.z += dz;
        };
      for (const one of [slot.actor, group[i], changedAt(slot), out?.slot === i ? pops.get(out.id) : null])
        if (one) [one.at, one.to].forEach(shift);
      if (slot.hider) shift(slot.hider.position);
      if (slot.part) slot.part = [slot.part[0] + dx, slot.part[1], slot.part[2] + dz];
      Object.assign(slot, { x: slot.x + dx, z: slot.z + dz, bx: slot.x + dx, bz: slot.z + dz });
    });
  }
  // Seen from the middle, a bush at the side covers more of whoever looks out on its far side.
  function leanOut() {
    slots.forEach((slot) => {
      if (!slot.part) return;
      const { actor, side } = slot,
        more = Math.max(0, (side * (slot.x - view.p.x)) / (view.p.z - slot.z)) * 1.1 * side,
        by = more - (slot.more ?? 0);
      slot.more = more;
      actor.at.x += by;
      actor.to.x += by;
      slot.part[0] += by;
    });
  }
  // Everybody is turned towards him by the same amount, also far to the side,
  // so that only the odd one looks odd.
  function faceHim() {
    if (!['clue', 'odd', 'changed', 'gone'].includes(kind)) return;
    slots.forEach((slot) => {
      const by = Math.atan2(slot.x - view.p.x, view.p.z - slot.z);
      for (const one of [slot.actor, changedAt(slot)]) if (one) one.turn = one.face = one.front - by;
    });
  }
  // Before and after the eagle's blink.
  function alter(on, slot) {
    const { actor } = slots[slot];
    actor.show = actor.shown = on ? 0 : 1;
    if (changed) changed.show = changed.shown = on ? 1 : 0;
  }
  const actorAt = (slot) =>
    pops.size ? pops.get(out?.id) : changed?.show && slots[slot]?.actor?.show === 0 ? changed : slots[slot]?.actor;

  // ---- baskets --------------------------------------------------------------------------------------------------
  const cover = () => slots.forEach((slot) => (slot.up = 0));
  // Two baskets change places. Whoever is under one of them goes with it.
  function swap(a, b, seconds) {
    moving = { a, b, t: 0, seconds: reduced ? seconds * 1.3 : seconds };
  }
  function basketTick(dt) {
    if (moving) {
      moving.t = Math.min(1, moving.t + dt / moving.seconds);
      const e = smooth(moving.t),
        [a, b] = [slots[moving.a], slots[moving.b]],
        round = Math.sin(e * Math.PI) * 1.9;
      [a.bx, a.bz] = [lerp(a.x, b.x, e), lerp(a.z, b.z, e) + round];
      [b.bx, b.bz] = [lerp(b.x, a.x, e), lerp(b.z, a.z, e) - round];
      if (moving.t >= 1) {
        for (const name of ['basket', 'actor', 'up', 'lift']) [a[name], b[name]] = [b[name], a[name]];
        for (const one of [a, b]) [one.bx, one.bz] = [one.x, one.z];
        moving = null;
      }
    }
    slots.forEach((slot) => {
      if (!slot.basket) return;
      if (slot.peep > 0) {
        slot.peep -= dt;
        if (slot.peep <= 0 && slot.up < 1) slot.up = 0;
      }
      slot.lift = lerp(slot.lift, slot.up, Math.min(1, dt * 8));
      slot.basket.position.set(slot.bx, slot.lift * 2.9, slot.bz - slot.lift * 1.3);
      slot.basket.rotation.x = -slot.lift * 0.7;
      if (!slot.actor || slot.free) return;
      slot.actor.put(slot.bx, 0, slot.bz);
      // Small enough for the basket while it is covered.
      slot.actor.show = 0.62 + slot.lift * 0.38;
      slot.actor.float = Math.min(1, slot.lift);
    });
  }
  const raise = (slot) => (slots[slot].up = 1);

  // ---- popping up ------------------------------------------------------------------------------------------------
  function pop(next) {
    if (out) {
      const last = pops.get(out.id);
      last.to.y = -1.6;
      last.show = 0;
    }
    out = next;
    if (!next) return;
    const actor = pops.get(next.id),
      slot = slots[next.slot];
    actor.put(slot.x, -1.2, slot.z - 0.75);
    actor.to.y = 1.25;
    actor.shown = 0.3;
    actor.show = 1;
    actor.turn = actor.face = next.side > 0 ? FACING : Math.PI - FACING;
    slot.jolt = 0.5;
  }

  // ---- found, or not ------------------------------------------------------------------------------------------------
  const spot = (slot, up = 1.3) => q.set(slots[slot].x, up, slots[slot].z).clone();
  function joy(slot, seconds = 1.8) {
    const one = actorAt(slot);
    if (!one) return;
    one.joy = seconds;
    if (kind === 'hide') {
      // Out he comes!
      one.speed = 8;
      one.to.set(slots[slot].x, 0, slots[slot].z + 1.9);
      one.face = FACING;
      slots[slot].part = null;
    }
    if (kind === 'shuffle') {
      slots[slot].free = true;
      one.show = 1;
    }
    stage.burst(spot(slot, kind === 'peek' ? 3 : 2.2), 26, { speed: 5 });
    glee = 1;
  }
  function no(slot) {
    const { hider, actor } = slots[slot];
    if (hider) {
      slots[slot].jolt = 0.6;
      stage.burst(spot(slot, 1.7), 9, { speed: 3, colours: ['#ffffff', '#cfe8b0', '#ffe9a8'], size: 0.7 });
    } else if (actor) (changed?.show && !actor.show ? changed : actor).shake = 0.5;
  }
  function wiggle(slot) {
    const one = actorAt(slot);
    if (one) one.wiggle = 0.9;
  }

  // A small sign, if he has been looking for a long time.
  function hint(slot) {
    if (kind !== 'shuffle') {
      wiggle(slot);
      return;
    }
    slots[slot].up = 0.4;
    slots[slot].peep = 0.8;
  }

  // ---- photos ---------------------------------------------------------------------------------------------------------
  const lens = new PerspectiveCamera(30, 4 / 3, 0.3, 400);
  // A real photo of what is there now, without the eagle and without anything on the screen.
  function shoot(look, back) {
    const { renderer } = stage,
      ratio = stage.ratio(),
      w = Math.floor(Math.min(320, renderer.domElement.width)),
      h = Math.floor(Math.min(w * 0.75, renderer.domElement.height)),
      picture = document.createElement('canvas');
    picture.width = w;
    picture.height = h;
    lens.aspect = w / h;
    lens.updateProjectionMatrix();
    lens.position.set(look.x - back * 0.12, look.y + back * 0.16, look.z + back);
    lens.lookAt(look);
    eagle.visible = false;
    // Nobody stands in front of him in his own photo.
    const inWay = slots
      .map(({ actor }) => actor)
      .filter((one) => one?.body.visible && one.at.z > look.z + 1.5 && Math.abs(one.at.x - look.x) < 3.4);
    inWay.forEach((one) => (one.body.visible = false));
    renderer.setViewport(0, 0, w / ratio, h / ratio);
    renderer.setScissor(0, 0, w / ratio, h / ratio);
    renderer.setScissorTest(true);
    renderer.render(scene, lens);
    picture.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.width, size.height);
    eagle.visible = true;
    inWay.forEach((one) => (one.body.visible = true));
    // Back to what he was looking at, so that nothing jumps.
    renderer.render(scene, camera);
    return picture.toDataURL('image/webp', 0.86);
  }
  function photo(slot) {
    const one = actorAt(slot);
    if (!one) return null;
    q.copy(one.at);
    q.y += one.high * 0.52 + one.lift;
    return shoot(q.clone(), Math.max(3.6, Math.max(one.high, one.long) * 2.5));
  }
  // Everybody who was found on this trip stands together.
  function together(list) {
    clear();
    kind = 'party';
    trip += 1;
    step = 3.5;
    gap = 5;
    laid = layout().join();
    const x0 = stopX(here),
      set = standing(list.length, tall(), step, most(), narrow(), gap);
    slots = set.map(([x, z]) => ({ x: x0 + x, z }));
    group = list.map((id, i) => {
      const one = someone({ id }, i);
      one.put(slots[i].x + (i % 2 ? 14 : -14), 0, slots[i].z);
      one.to.set(slots[i].x, 0, slots[i].z);
      one.speed = 11;
      one.joy = 3 + i * 0.2;
      return one;
    });
    viewFor = '';
    glee = 1;
  }
  function confetti() {
    slots.forEach((_, i) => stage.burst(spot(i, 3), 22, { speed: 6 }));
  }

  // ---- the camera ---------------------------------------------------------------------------------------------------
  function see() {
    const id = `${trip}-${size.width}-${size.height}-${JSON.stringify(free)}`;
    if (id === viewFor && view) return;
    viewFor = id;
    relay();
    const points = [],
      rows = new Set(slots.map(({ z }) => Math.round(z / 3))).size,
      side = HIDING.has(kind) ? 2.5 : 1.7,
      high = kind === 'peek' ? 3.6 : kind === 'shuffle' ? 3.1 : 3.3;
    for (const { x, z } of slots)
      for (const s of [-1, 1]) for (const y of [0, high]) points.push(new Vector3(x + s * side, y, z + (y ? 0 : 1.4)));
    mid.set(stopX(here), 1.2, slots.length ? slots.reduce((sum, { z }) => sum + z, 0) / slots.length : 0);
    if (!points.length) for (const s of [-9, 9]) for (const y of [0, 5]) points.push(new Vector3(mid.x + s, y, 0));
    view = fitView({
      points,
      mid,
      way: 0,
      lean: tall() ? 0.55 : rows > 1 ? 0.5 : 0.16,
      aspect: size.width / size.height,
      free,
      from: 11,
    });
    faceHim();
    leanOut();
  }
  function tick(dt, clock) {
    if (!land) return;
    see();
    stage.look(`${place}-${here}`, view.p, view.l, dt, { seconds: 2.2, lift: 4 });
    stage.shine(mid);
    basketTick(dt);
    slots.forEach((slot) => {
      slot.actor?.tick(dt, clock);
      if (!slot.hider || !slot.jolt) return;
      slot.jolt = Math.max(0, slot.jolt - dt);
      slot.hider.rotation.z = Math.sin(slot.jolt * 40) * slot.jolt * 0.14;
    });
    changed?.tick(dt, clock);
    pops.forEach((one) => one.tick(dt, clock));
    group.forEach((one) => one.tick(dt, clock));
    airTick(clock);
    eagleTick(dt, clock);
  }

  // Where a slot is on the screen, and how wide it is there.
  function find(slot) {
    const one = slots[slot],
      at = one.part ? p.set(...one.part) : p.set(one.bx ?? one.x, kind === 'peek' ? 2.2 : 1.1, one.bz ?? one.z),
      { x, y } = stage.project(at),
      edge = stage.project(q.set(one.x + 2, 1.1, one.z)),
      middle = stage.project(q.set(one.x, 1.1, one.z));
    return { x, y, r: Math.abs(edge.x - middle.x) };
  }
  // Which one did he touch? The nearest, if it is near enough.
  function touch(x, y) {
    let best = null,
      least = 1;
    slots.forEach((one, i) => {
      const { r } = find(i),
        spots = [[one.x, 1.1, one.z], [one.x, 2.3, one.z], one.part, pops.size ? [one.x, 3, one.z] : null].filter(Boolean);
      for (const at of spots) {
        const s = stage.project(p.set(...at)),
          far = Math.hypot(s.x - x, s.y - y) / Math.max(38, r * 1.05);
        if (far < least) [least, best] = [far, i];
      }
    });
    return best;
  }

  return {
    go(id) {
      if (place !== id) {
        clear();
        land?.leave();
        land = buildLand(stage, id, { tall: tall() });
        newAir(land.land.air);
        place = id;
        here = 0;
        viewFor = '';
      }
    },
    rest() {
      clear();
      here = 0;
      trip += 1;
      kind = null;
      viewFor = '';
    },
    lay,
    alter,
    cover,
    swap,
    raise,
    pop,
    joy,
    no,
    hint,
    photo,
    together,
    confetti,
    find,
    touch,
    glad: () => (glee = 1),
    settled: () => stage.settled(),
    under(next, at) {
      free = next;
      if (at) perch = at;
    },
    picture: (id, px = 200) => snapThing(stage.renderer, k, id, { ratio: stage.ratio(), px, build: buildAnimalFor }),
    state: () => ({ place, here, kind, n: slots.length, out: out ? { ...out } : null, moving: Boolean(moving) }),
    dispose() {
      clear();
      newAir(null);
      stage.dispose();
    },
  };
}
