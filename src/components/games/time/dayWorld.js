import { Group, PerspectiveCamera, Vector3 } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { clamp, createStage, fitView, lerp, odd, smooth } from '../dinos/stage.js';
import { createKid } from './dayKids.js';
import { DAYS, EVENTS, roadAt } from './dayPlan.js';
import { SCENES } from './dayScenes.js';
import { buildSet } from './daySets.js';
import { GAP, buildStreet, createHeaven } from './dayStreet.js';

const FLY = 0.75; // seconds that something is in the air
const elastic = (t) => 1 + Math.sin(t * Math.PI * 2.4) * 0.18 * (1 - t);

// The street of one day. `time` moves the sun, the sky and the boys; `begin` lets things be done.
export function createDayWorld(canvas, { reduced = false, onLost } = {}) {
  let street = null,
    day = null,
    times = [],
    places = [], // one for each moment: { id, scene, group, bits, ride, extra, prize }
    t = 480, // the time that is shown, and the time that it is going to
    goal = 480,
    road = 0,
    mode = 'clock', // clock, do, free
    at = 0,
    done = 0,
    kids = [],
    me = null,
    who = 'amari',
    glide = 0,
    free = {},
    view = null,
    viewFor = '',
    joy = 0;
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 17 }),
    { k, solid, glow, scene, camera, size } = stage,
    heaven = createHeaven(stage),
    p = new Vector3(),
    q = new Vector3(),
    wantP = new Vector3(),
    wantL = new Vector3();
  camera.fov = 34;
  camera.updateProjectionMatrix();
  const tall = () => size.width < size.height;
  const built = (build) => {
    const g = new Group();
    build(k, g);
    heaven.light(g);
    return bake(g, solid, glow);
  };

  // ---- one moment of the day ----------------------------------------------------------------------------------------
  function place(id, i) {
    const plan = SCENES[id],
      group = new Group(),
      one = { id, i, plan, group, bits: [], ride: null, extra: null, prize: null, gone: 0, rode: null };
    group.position.x = i * GAP;
    const set = heaven.light(buildSet(k, EVENTS[id].set)),
      { shell } = set.userData;
    group.add(bake(set, solid, glow));
    if (shell) {
      group.add(bake(shell, solid, glow));
      shell.traverse((m) => (m.castShadow = false));
    }
    if (plan.extra) group.add((one.extra = built(plan.extra)));
    if (plan.ride) {
      one.ride = built(plan.ride.build);
      one.ride.position.set(...plan.ride.at);
      group.add(one.ride);
    }
    if (plan.prize) {
      one.prize = built(plan.prize.build);
      one.prize.position.set(...plan.prize.at);
      one.prize.visible = false;
      group.add(one.prize);
    }
    plan.bits.forEach((what, n) => {
      const body = new Group(),
        first = built(what.build),
        after = what.after ? built(what.after) : null;
      body.add(first);
      if (after) {
        after.visible = false;
        body.add(after);
      }
      group.add(body);
      one.bits.push({ what, n, body, first, after, state: 'wait', t: 0, shake: 0, shown: 1 });
    });
    scene.add(group);
    return one;
  }
  const finished = (one) => {
    one.bits.forEach((b) => ((b.state = 'done'), (b.t = 1)));
    one.gone = one.ride ? 99 : 0;
    if (one.prize) one.prize.visible = true;
    if (one.extra && one.plan.prize?.over) one.extra.visible = false;
  };
  function clear() {
    street?.leave();
    street = null;
    places.forEach(({ group }) => {
      unbake(group);
      group.removeFromParent();
    });
    kids.forEach((kid) => kid.leave());
    places = [];
    kids = [];
  }

  // ---- things to do ---------------------------------------------------------------------------------------------------
  const turnOf = (one, b) => !one.plan.chain || one.bits.every((other) => other.n >= b.n || other.state === 'done');
  const waiting = () => {
    const one = places[at];
    return mode === 'do' && one ? one.bits.filter((b) => b.state === 'wait' && turnOf(one, b)) : [];
  };
  const middle = (one, b, out = new Vector3()) => {
    const [x, y, z] = b.state === 'wait' ? b.what.at : b.what.to;
    return out.set(one.i * GAP + x, y + (b.high ??= b.what.at[1] > 2.4 ? 0 : 0.4), z);
  };
  function press(n) {
    const one = places[at],
      b = one?.bits[n];
    if (!b || !waiting().includes(b)) return null;
    b.state = 'fly';
    b.t = 0;
    const { to, after } = b.what;
    if (after) stage.burst(middle(one, b, p), 14, { speed: 4, colours: b.what.wool ? ['#ffffff', '#fff4e0'] : undefined });
    me.joy = Math.max(me.joy, 0.45);
    q.set(one.i * GAP + to[0], to[1], to[2]);
    return { left: one.bits.filter((x) => x.state === 'wait').length };
  }
  function moveBit(one, b, dt, clock) {
    const { what, body } = b,
      ready = one.i === at && mode === 'do' && b.state === 'wait' && turnOf(one, b);
    if (b.state === 'fly') {
      b.t = Math.min(1, b.t + dt / FLY);
      if (b.t >= 1) {
        b.state = 'done';
        b.pop = 1;
        const [x, y, z] = what.to;
        if (!what.after) stage.burst(p.set(one.i * GAP + x, y + 0.2, z), what.s1 ? 7 : 5, { speed: 2.6, size: 0.7, life: 0.6 });
      }
    }
    const e = b.state === 'wait' ? 0 : smooth(b.t),
      arc = Math.sin(e * Math.PI) * (what.after || what.wide ? 0 : 1.1),
      calm = reduced ? 0 : 1,
      bob = ready ? Math.abs(Math.sin(clock * 3.2 + b.n * 1.1)) * 0.16 * calm : 0;
    b.shown = lerp(b.shown, b.state !== 'wait' || turnOf(one, b) ? 1 : 0, Math.min(1, dt * 8));
    b.shake = Math.max(0, b.shake - dt);
    b.pop = Math.max(0, (b.pop ?? 0) - dt * 1.6);
    const float = what.fly && b.state === 'done' ? Math.sin(clock * 1.3 + b.n * 2) * 0.22 * calm : 0,
      aboard = what.aboard && one.gone ? one.ride.position.x - one.plan.ride.at[0] : 0;
    body.position.set(
      lerp(what.at[0], what.to[0], e) + aboard + (b.shake > 0 ? Math.sin(clock * 34) * 0.12 : 0),
      lerp(what.at[1], what.to[1], e) + arc + bob + float,
      lerp(what.at[2], what.to[2], e),
    );
    const s =
      lerp(what.s0, what.s1, e) *
      b.shown *
      (b.pop > 0 ? elastic(1 - b.pop) : 1) *
      (ready ? 1 + Math.sin(clock * 4 + b.n) * 0.035 * calm : 1);
    body.visible = s > 0.02 && !(what.aboard && one.gone > 16);
    body.scale.set(s * (what.wide ? lerp(1, what.wide, e) : 1), s, s);
    // The alarm clock rings until somebody stops it.
    body.rotation.z =
      what.ring && b.state === 'wait' && one.i === at && road < 0.5 && mode === 'do'
        ? Math.sin(clock * 38) * 0.13 * calm
        : float * 0.25;
    if (b.after) {
      b.first.visible = e < 0.5;
      b.after.visible = e >= 0.5;
    }
  }
  // Away they go: on the bus, the sledge, the tractor.
  const seat = (one, i) => {
    const s = one.plan.ride.seats?.[i] ?? [0, 0.6, 0];
    return q.set(one.i * GAP + one.ride.position.x + s[0], one.ride.position.y + s[1], one.ride.position.z + s[2]);
  };
  function moveRide(one, dt, clock) {
    if (!one.ride) return;
    const { at: from, snow } = one.plan.ride;
    if (one.gone > 0 && one.gone < 90) {
      one.gone += dt * clamp(one.gone * 2.2, 0.35, 11);
      if (!reduced && Math.random() < 0.3 && one.gone < 14)
        stage.burst(p.set(one.i * GAP + from[0] + one.gone - 1.6, 0.35, from[2]), 1, {
          speed: 1.6,
          colours: snow ? ['#ffffff'] : ['#e9edf5', '#ffffff'],
          fall: 1,
          size: 1.6,
        });
      if (one.gone > 17) one.gone = 99;
    }
    one.ride.visible = one.gone < 90;
    one.ride.position.x = from[0] + Math.min(one.gone, 20);
    one.ride.position.y = from[1] + (one.gone > 0 ? Math.abs(Math.sin(clock * 13)) * 0.05 : 0);
  }

  // ---- the boys -------------------------------------------------------------------------------------------------------
  function moveKids() {
    const x = road * GAP,
      near = clamp(Math.round(road), 0, places.length - 1),
      one = places[near],
      close = Math.abs(road - near) * GAP < 2.6;
    if (!one) return;
    const past = near < done || (near === at && mode === 'do' && one.bits.every((b) => b.state === 'done')),
      riding = one.ride && one.gone > 0 && mode !== 'free';
    kids.forEach((kid, i) => {
      kid.wear = EVENTS[one.id].wear;
      kid.here = true;
      if (!close) {
        // On his way, along the road.
        const way = Math.sign(goal - t) || 1;
        kid.pose = 'stand';
        kid.asleep = false;
        kid.speed = 60;
        kid.to.set(x - way * i * 1.5, 0, 3.1 - i * 0.25);
        return;
      }
      if (riding) {
        kid.to.copy(seat(one, i));
        kid.pose = 'sit';
        kid.face = 0;
        kid.asleep = false;
        kid.speed = 60;
        const far = kid.at.distanceTo(kid.to);
        kid.here = !(one.plan.ride.inside ? one.gone > 0.5 : one.gone > 15);
        if (one.gone > 0.4) kid.at.copy(kid.to);
        else if (far > 0.1) kid.speed = 9;
        return;
      }
      const spots = past && one.plan.then ? one.plan.then : one.plan,
        [sx, sy, sz, face, pose = 'stand'] = spots[kid === me ? 'me' : 'bro'];
      kid.speed = 9;
      kid.to.set(near * GAP + sx, sy, sz);
      kid.face = face;
      kid.pose = pose;
      kid.asleep = pose === 'lie' && (past ? Boolean(one.plan.then?.asleep) : Boolean(one.plan.asleep));
    });
  }

  // ---- the camera -----------------------------------------------------------------------------------------------------
  function see() {
    const id = `${size.width}-${size.height}-${JSON.stringify(free)}`;
    if (id === viewFor && view) return;
    viewFor = id;
    const points = [];
    for (const x of [-4.5, 4.5]) for (const y of [0, 4.7]) points.push(new Vector3(x, y, y ? -2.5 : 1.6));
    view = fitView({
      points,
      mid: new Vector3(0, 2, -1),
      way: 0,
      lean: tall() ? 0.2 : 0.14,
      fov: 34,
      aspect: size.width / size.height,
      free,
      from: 9,
    });
  }
  function tick(dt, clock) {
    if (!street) return;
    see();
    // The day flows to the time on the clock. The boys follow it along the road.
    const by = goal - t;
    t = Math.abs(by) < 0.4 ? goal : t + by * Math.min(1, dt * (reduced ? 60 : 5));
    const want = mode === 'do' ? at : roadAt(times, t);
    road = reduced ? want : lerp(road, want, Math.min(1, dt * 7));
    if (Math.abs(road - want) < 0.002) road = want;
    glide = lerp(glide, 1, Math.min(1, dt * 3.2));
    places.forEach((one) => {
      const seen = Math.abs(one.i - road) < 1.4;
      one.group.visible = seen;
      if (!seen) return;
      one.bits.forEach((b) => moveBit(one, b, dt, clock));
      moveRide(one, dt, clock);
      if (one.prize?.visible)
        one.prize.scale.setScalar((one.grown = Math.min(1, (one.grown ?? 1) + dt * 2)) * elastic(one.grown));
    });
    moveKids();
    kids.forEach((kid) => kid.tick(dt, clock));
    joy = Math.max(0, joy - dt);
    const x = road * GAP;
    wantP.copy(view.p).setX(view.p.x + x);
    wantL.copy(view.l).setX(view.l.x + x);
    // The first picture is there at once; after that the camera glides.
    camera.position.lerpVectors(from.p.setX(from.p.x + (x - from.x)), wantP, smooth(glide));
    p.lerpVectors(from.l.setX(from.l.x + (x - from.x)), wantL, smooth(glide));
    from.x = x;
    camera.lookAt(p);
    camera.updateMatrixWorld();
    heaven.at(t);
    stage.shine(q.set(x, 0, 0));
  }
  const from = { p: new Vector3(), l: new Vector3(), x: 0 };
  const settle = () => {
    from.p.copy(camera.position);
    p.set(0, 0, -1).applyQuaternion(camera.quaternion);
    from.l.copy(camera.position).addScaledVector(p, view ? view.p.distanceTo(view.l) : 14);
    from.x = road * GAP;
    glide = 0;
  };

  // ---- photos ----------------------------------------------------------------------------------------------------------
  const lens = new PerspectiveCamera(32, 4 / 3, 0.3, 460);
  function photo() {
    const { renderer } = stage,
      ratio = stage.ratio(),
      w = Math.floor(Math.min(320, renderer.domElement.width)),
      h = Math.floor(Math.min(w * 0.75, renderer.domElement.height)),
      picture = document.createElement('canvas'),
      x = road * GAP;
    picture.width = w;
    picture.height = h;
    lens.aspect = w / h;
    lens.updateProjectionMatrix();
    lens.position.set(x + 0.2, 3, 12.6);
    lens.lookAt(x, 1.9, -1);
    renderer.setViewport(0, 0, w / ratio, h / ratio);
    renderer.setScissor(0, 0, w / ratio, h / ratio);
    renderer.setScissorTest(true);
    renderer.render(scene, lens);
    picture.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.width, size.height);
    renderer.render(scene, camera);
    return picture.toDataURL('image/webp', 0.86);
  }
  const find = (n) => {
    const one = places[at],
      b = one?.bits[n];
    if (!b) return null;
    return stage.project(middle(one, b, p));
  };

  return {
    // A day begins, or goes on: the first `lived` moments are over.
    live(name, hours, lived, child, now) {
      if (name !== day || child !== who || lived < done) {
        clear();
        [day, who] = [name, child];
        street = buildStreet(stage, day);
        heaven.light(street.posts);
        places = DAYS[day].map(place);
        const wardrobe = DAYS[day].map((id) => EVENTS[id].wear);
        kids = [who, who === 'amari' ? 'askia' : 'amari'].map((id) => createKid(stage, id, wardrobe));
        me = kids[0];
        kids.forEach((kid) => scene.add(kid.root));
        done = 0;
      }
      times = hours;
      places.slice(done, lived).forEach(finished);
      done = lived;
      at = Math.min(lived, places.length - 1);
      mode = 'clock';
      t = goal = now;
      road = roadAt(times, now);
      see();
      moveKids();
      kids.forEach((kid) => kid.put(kid.to.x, kid.to.y, kid.to.z));
      glide = 1;
      viewFor = '';
    },
    // The hands have been turned.
    time(next) {
      goal = next;
    },
    clock(i) {
      at = i;
      mode = 'clock';
      settle();
    },
    begin(i) {
      at = i;
      goal = times[i];
      mode = 'do';
      settle();
    },
    press,
    no(n) {
      const b = places[at]?.bits[n];
      if (b) b.shake = 0.4;
    },
    waiting: () => waiting().map((b) => b.n),
    end() {
      const one = places[at];
      done = at + 1;
      joy = 1;
      if (one.prize) {
        one.prize.visible = true;
        one.grown = 0.05;
        if (one.plan.prize.over) one.extra.visible = false;
      }
      kids.forEach((kid) => (kid.joy = one.plan.then?.asleep ? 0 : 1.6));
      if (!one.plan.then?.asleep) stage.burst(p.set(one.i * GAP, 3, 0), 26, { speed: 6 });
    },
    ride() {
      const one = places[at];
      if (one?.ride) one.gone = 0.02;
      return Boolean(one?.ride);
    },
    // The whole day again: the hands take him to any moment of it.
    again() {
      mode = 'free';
      done = places.length;
      settle();
    },
    confetti() {
      for (const x of [-3, 0, 3]) stage.burst(p.set(road * GAP + x, 3.4 + odd(x), 0), 22, { speed: 6 });
    },
    photo,
    find,
    // Which thing is under the finger.
    touch(x, y) {
      let best = null,
        least = Math.max(64, Math.min(size.width, size.height) * 0.13);
      waiting().forEach((b) => {
        const s = find(b.n),
          far = Math.hypot(s.x - x, s.y - y);
        if (far < least) [least, best] = [far, b.n];
      });
      return best;
    },
    under(part) {
      if (JSON.stringify(part) === JSON.stringify(free)) return;
      free = part;
      if (view) settle();
    },
    settled: () => glide > 0.99 && road === (mode === 'do' ? at : roadAt(times, t)) && t === goal,
    state: () => ({
      day,
      t,
      goal,
      road,
      mode,
      at,
      done,
      kids: kids.map((kid) => ({ x: kid.at.x, y: kid.at.y, z: kid.at.z, pose: kid.pose, here: kid.here })),
    }),
    dispose() {
      clear();
      stage.dispose();
    },
  };
}
